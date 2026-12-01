import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AppException } from "../../common/exceptions/app.exception.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { MlClientService } from "../ml-client/ml-client.service.js";

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly ml: MlClientService,
  ) {}

  private getMlModelRoot() {
    return this.config.get<string>("ML_MODEL_ROOT") ?? path.resolve(process.cwd(), "../../ml-service");
  }

  async stats() {
    const [totalUsers, totalAnalyses, abstained, feedbackCorrect, feedbackWrong, diseaseGroups, daily] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.analysis.count(),
      this.prisma.analysis.count({ where: { abstained: true } }),
      this.prisma.analysis.count({ where: { feedback: "CORRECT" } }),
      this.prisma.analysis.count({ where: { feedback: "WRONG" } }),
      this.prisma.analysis.groupBy({ by: ["diseaseId"], _count: { _all: true }, orderBy: { _count: { diseaseId: "desc" } }, take: 10 }),
      this.prisma.$queryRaw<Array<{ date: Date; count: bigint }>>`SELECT DATE(createdAt) as date, COUNT(*) as count FROM Analysis GROUP BY DATE(createdAt) ORDER BY date DESC LIMIT 14`,
    ]);

    const diseaseIds = diseaseGroups.map((g) => g.diseaseId).filter((id): id is string => Boolean(id));
    const diseases = diseaseIds.length ? await this.prisma.disease.findMany({ where: { id: { in: diseaseIds } }, select: { id: true, nameId: true, className: true } }) : [];
    const diseaseMap = new Map(diseases.map((d) => [d.id, d]));

    return {
      totalUsers,
      totalAnalyses,
      abstainRate: totalAnalyses ? abstained / totalAnalyses : 0,
      analysesPerDay: daily.map((d) => ({ date: new Date(d.date).toISOString().slice(0, 10), count: Number(d.count) })).reverse(),
      diseaseDistribution: diseaseGroups
        .filter((g) => g.diseaseId)
        .map((g) => {
          const d = diseaseMap.get(g.diseaseId!);
          return { className: d?.className ?? "unknown", nameId: d?.nameId ?? "Unknown", count: g._count._all };
        }),
      feedback: { correct: feedbackCorrect, wrong: feedbackWrong },
    };
  }

  async listUsers(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({ skip, take: limit, orderBy: { createdAt: "desc" }, select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true } }),
      this.prisma.user.count(),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async patchUser(actorId: string, userId: string, body: { role?: "USER" | "ADMIN"; isActive?: boolean }) {
    if (actorId === userId) {
      throw new AppException(400, "CANNOT_MODIFY_SELF", "Anda tidak dapat mengubah akun sendiri.");
    }
    const user = await this.prisma.user.update({ where: { id: userId }, data: body, select: { id: true, name: true, email: true, role: true, isActive: true } });
    await this.audit(actorId, "USER_UPDATED", "User", userId, body);
    return user;
  }

  async listAnalyses(page = 1, limit = 20, needsReview?: boolean) {
    const where = needsReview === undefined ? {} : { needsReview };
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.analysis.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { id: true, name: true, email: true } }, disease: { include: { plant: true } } },
      }),
      this.prisma.analysis.count({ where }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async reviewAnalysis(actorId: string, id: string, needsReview: boolean) {
    const analysis = await this.prisma.analysis.update({ where: { id }, data: { needsReview } });
    await this.audit(actorId, "ANALYSIS_REVIEWED", "Analysis", id, { needsReview });
    return analysis;
  }

  async exportAnalysesCsv() {
    const rows = await this.prisma.analysis.findMany({ orderBy: { createdAt: "desc" }, include: { user: { select: { email: true } }, disease: { select: { nameId: true, className: true } } }, take: 5000 });
    const header = ["id", "createdAt", "userEmail", "className", "disease", "probability", "abstained", "needsReview"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [header.join(",")];
    for (const r of rows) {
      lines.push([r.id, r.createdAt.toISOString(), r.user.email, r.disease?.className ?? "", r.disease?.nameId ?? "", r.probability, r.abstained, r.needsReview].map(esc).join(","));
    }
    return lines.join("\n");
  }

  async listModels() {
    return this.prisma.modelVersion.findMany({ orderBy: { createdAt: "desc" } });
  }

  async uploadModel(actorId: string, file: Express.Multer.File | undefined, classNamesRaw: string | undefined, note?: string) {
    if (!file) throw new AppException(400, "FILE_REQUIRED", "File model .pt wajib diunggah.");
    if (!classNamesRaw) throw new AppException(400, "CLASS_NAMES_REQUIRED", "class_names.json wajib diunggah.");
    let classNames: string[];
    try {
      const parsed = JSON.parse(classNamesRaw);
      classNames = Array.isArray(parsed) ? parsed : parsed.class_names;
      if (!Array.isArray(classNames)) throw new Error("bad");
    } catch {
      throw new AppException(400, "INVALID_CLASS_NAMES", "class_names.json tidak valid.");
    }

    const root = this.getMlModelRoot();
    const relDir = path.join("model", "versions");
    const absDir = path.join(root, relDir);
    await fs.mkdir(absDir, { recursive: true });
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.pt`;
    const relPath = path.join(relDir, fileName).replace(/\\/g, "/");
    const absPath = path.join(root, relPath);
    await fs.writeFile(absPath, file.buffer);

    const version = `v${new Date().toISOString().replace(/[:.]/g, "-")}`;
    const checksum = createHash("sha256").update(file.buffer).digest("hex");

    const oldActive = await this.prisma.modelVersion.findFirst({ where: { isActive: true } });
    try {
      await this.ml.reload(relPath, version);
    } catch (error) {
      await fs.rm(absPath, { force: true });
      throw new AppException(422, "ML_RELOAD_FAILED", "Gagal memuat model baru ke ML service.", { cause: String(error) });
    }

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.modelVersion.updateMany({ where: { isActive: true }, data: { isActive: false } });
      return tx.modelVersion.create({
        data: {
          version,
          filePath: relPath,
          classNamesJson: classNames,
          temperature: 1,
          threshold: 0.7,
          numClasses: classNames.length,
          isActive: true,
          activatedAt: new Date(),
          uploadedById: actorId,
          note: note ?? checksum,
        },
      });
    });
    await this.audit(actorId, "MODEL_UPLOADED", "ModelVersion", created.id, { version, filePath: relPath, oldActiveId: oldActive?.id });
    return created;
  }

  async activateModel(actorId: string, id: string) {
    const model = await this.prisma.modelVersion.findUnique({ where: { id } });
    if (!model) throw new AppException(404, "NOT_FOUND", "Versi model tidak ditemukan.");
    const oldActive = await this.prisma.modelVersion.findFirst({ where: { isActive: true } });
    try {
      await this.ml.reload(model.filePath, model.version);
    } catch (error) {
      throw new AppException(422, "ML_RELOAD_FAILED", "Gagal mengaktifkan model di ML service.", { cause: String(error) });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.modelVersion.updateMany({ where: { isActive: true }, data: { isActive: false } });
      await tx.modelVersion.update({ where: { id }, data: { isActive: true, activatedAt: new Date() } });
    });
    await this.audit(actorId, "MODEL_ACTIVATED", "ModelVersion", id, { oldActiveId: oldActive?.id });
    return this.prisma.modelVersion.findUnique({ where: { id } });
  }

  async updateDisease(actorId: string, id: string, body: Record<string, unknown>) {
    const disease = await this.prisma.disease.update({
      where: { id },
      data: {
        nameId: typeof body.nameId === "string" ? body.nameId : undefined,
        description: typeof body.description === "string" ? body.description : undefined,
        symptoms: typeof body.symptoms === "string" ? body.symptoms : undefined,
        causes: typeof body.causes === "string" ? body.causes : undefined,
        prevention: typeof body.prevention === "string" ? body.prevention : undefined,
        treatment: typeof body.treatment === "string" ? body.treatment : undefined,
      },
      include: { plant: true },
    });
    await this.audit(actorId, "DISEASE_UPDATED", "Disease", id, { fields: Object.keys(body) });
    return disease;
  }

  async getAiSettings() {
    let setting = await this.prisma.aiSetting.findFirst({ where: { key: "default" } });
    if (!setting) {
      setting = await this.prisma.aiSetting.create({ data: { key: "default", model: "gpt-4o-mini", systemPrompt: "Anda adalah asisten DaunSehat.", maxTokens: 1200, dailyQuota: 50, analysisDailyQuota: 20 } });
    }
    return setting;
  }

  async updateAiSettings(actorId: string, body: { model?: string; systemPrompt?: string; maxTokens?: number; dailyQuota?: number; analysisDailyQuota?: number }) {
    const current = await this.getAiSettings();
    const updated = await this.prisma.aiSetting.update({ where: { id: current.id }, data: body });
    await this.audit(actorId, "AI_SETTINGS_UPDATED", "AiSetting", updated.id, body);
    return updated;
  }

  async listAuditLogs(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({ skip, take: limit, orderBy: { createdAt: "desc" }, include: { actor: { select: { id: true, name: true, email: true } } } }),
      this.prisma.auditLog.count(),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async health() {
    let database: "up" | "down" = "down";
    try { await this.prisma.$queryRaw`SELECT 1`; database = "up"; } catch {}

    let mlService: "up" | "down" = "down";
    let device: "cuda" | "cpu" | "unknown" = "unknown";
    try {
      const h = await this.ml.health();
      mlService = "up";
      device = (h.device as any) ?? "unknown";
    } catch {}

    let ai: "up" | "down" = "down";
    try {
      const base = this.config.get<string>("NINE_ROUTER_BASE_URL");
      const res = await fetch(`${base}/models`, { headers: { Authorization: `Bearer ${this.config.get<string>("NINE_ROUTER_API_KEY") ?? ""}` }, signal: AbortSignal.timeout(3000) });
      ai = res.ok ? "up" : "down";
    } catch {}

    return { database, mlService, ai, device };
  }

  async userActivity(userId: string) {
    const [analyses, conversations] = await Promise.all([
      this.prisma.analysis.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 20, include: { disease: { select: { nameId: true } } } }),
      this.prisma.conversation.findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, take: 20 }),
    ]);
    return { analyses, conversations };
  }

  private async audit(actorId: string | null, action: string, entity: string, entityId: string | null, metaJson?: unknown) {
    await this.prisma.auditLog.create({ data: { actorId, action, entity, entityId, metaJson: metaJson as any } });
  }
}
