import { stat } from "node:fs/promises";
import { Injectable, Logger } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception.js";
import type { AuthUser, PaginationMeta } from "../../common/types.js";
import { Prisma, type Severity } from "../../generated/prisma/client.js";
import { MlClientService, type MlPredictResponse } from "../ml-client/ml-client.service.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { StorageService } from "../../storage/storage.service.js";
import type { FeedbackDto, FeedbackValue } from "./dto/feedback.dto.js";
import type { ListAnalysesQueryDto } from "./dto/list-analyses-query.dto.js";

export type UploadInput = {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
};

export type PlantRef = {
  id: string;
  slug: string;
  nameId: string;
  nameEn: string;
};

export type DiseaseSummary = {
  id: string;
  classIndex: number;
  className: string;
  nameId: string;
  isHealthy: boolean;
  severity: Severity;
  plant: PlantRef;
};

export type AnalysisDto = {
  id: string;
  imageUrl: string;
  heatmapUrl: string | null;
  predictedClassIndex: number | null;
  probability: number;
  abstained: boolean;
  top3: MlPredictResponse["top3"];
  modelVersion: string;
  latencyMs: number;
  aiExplanation: string | null;
  feedback: FeedbackValue | null;
  feedbackClassIndex: number | null;
  createdAt: string;
  disease: DiseaseSummary | null;
};

export type Paginated<T> = { items: T[]; meta: PaginationMeta };

const DISEASE_SELECT = {
  id: true,
  classIndex: true,
  className: true,
  nameId: true,
  isHealthy: true,
  severity: true,
  plant: { select: { id: true, slug: true, nameId: true, nameEn: true } },
} as const;

export const ANALYSIS_INCLUDE = {
  disease: { select: DISEASE_SELECT },
  modelVersion: { select: { version: true } },
} as const;

export type StoredAnalysis = Prisma.AnalysisGetPayload<{ include: typeof ANALYSIS_INCLUDE }>;

@Injectable()
export class AnalysesService {
  private readonly logger = new Logger(AnalysesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly ml: MlClientService,
  ) {}

  async create(userId: string, file: UploadInput): Promise<AnalysisDto> {
    await this.assertQuota(userId);

    const savedImage = await this.storage.saveAnalysisImage(file.buffer, file.originalname);

    let prediction: MlPredictResponse;
    try {
      prediction = await this.ml.predict(file.buffer, file.originalname);
    } catch (error) {
      await this.safeDeleteFile(savedImage.relativePath);
      throw error;
    }

    const top1 = prediction.top3[0];
    if (!top1) {
      await this.safeDeleteFile(savedImage.relativePath);
      throw new AppException(
        502,
        "ML_REJECTED",
        "Layanan ML tidak mengembalikan hasil prediksi.",
      );
    }

    const model =
      (await this.prisma.modelVersion.findUnique({
        where: { version: prediction.modelVersion },
      })) ?? (await this.prisma.modelVersion.findFirst({ where: { isActive: true } }));

    if (!model) {
      await this.safeDeleteFile(savedImage.relativePath);
      throw new AppException(
        503,
        "MODEL_UNAVAILABLE",
        "Model analisis belum tersedia. Hubungi admin DaunSehat.",
      );
    }

    const disease = await this.prisma.disease.findUnique({
      where: { classIndex: top1.classIndex },
      select: { id: true },
    });

    let heatmapPath: string | null = null;
    try {
      heatmapPath = await this.storage.saveHeatmap(Buffer.from(prediction.gradcamPng, "base64"));
    } catch (error) {
      // Analisis tetap tersimpan walaupun visualisasi Grad-CAM gagal dibuat.
      this.logger.warn(`Gagal menyimpan heatmap: ${String(error)}`);
    }

    const analysis = await this.prisma.analysis.create({
      data: {
        userId,
        imagePath: savedImage.relativePath,
        heatmapPath,
        modelVersionId: model.id,
        diseaseId: disease?.id ?? null,
        top3Json: prediction.top3 as unknown as Prisma.InputJsonValue,
        predictedClassIndex: top1.classIndex,
        probability: top1.probability,
        abstained: prediction.abstained,
        latencyMs: prediction.latencyMs,
      },
      include: ANALYSIS_INCLUDE,
    });

    return this.toDto(analysis);
  }

  async list(userId: string, query: ListAnalysesQueryDto): Promise<Paginated<AnalysisDto>> {
    const where: Prisma.AnalysisWhereInput = { userId };
    if (query.abstained !== undefined) {
      where.abstained = query.abstained;
    }
    if (query.className) {
      where.disease = { className: query.className };
    }

    const [total, analyses] = await this.prisma.$transaction([
      this.prisma.analysis.count({ where }),
      this.prisma.analysis.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: ANALYSIS_INCLUDE,
      }),
    ]);

    return {
      items: analyses.map((analysis) => this.toDto(analysis)),
      meta: this.meta(query.page, query.limit, total),
    };
  }

  async getById(id: string, user: AuthUser): Promise<AnalysisDto> {
    return this.toDto(await this.findAccessible(id, user));
  }

  async remove(id: string, user: AuthUser): Promise<void> {
    const analysis = await this.findAccessible(id, user);

    await this.prisma.analysis.delete({ where: { id: analysis.id } });
    await this.safeDeleteFile(analysis.imagePath);
    if (analysis.heatmapPath) {
      await this.safeDeleteFile(analysis.heatmapPath);
    }
  }

  async setFeedback(id: string, user: AuthUser, dto: FeedbackDto): Promise<AnalysisDto> {
    if (
      dto.feedbackClassIndex !== undefined &&
      (!Number.isInteger(dto.feedbackClassIndex) ||
        dto.feedbackClassIndex < 0 ||
        dto.feedbackClassIndex > 37)
    ) {
      throw new AppException(
        400,
        "VALIDATION_ERROR",
        "feedbackClassIndex harus antara 0 sampai 37.",
      );
    }

    await this.findAccessible(id, user);

    const analysis = await this.prisma.analysis.update({
      where: { id },
      data: {
        feedback: dto.feedback,
        feedbackClassIndex:
          dto.feedback === "WRONG" ? (dto.feedbackClassIndex ?? null) : null,
        needsReview: dto.feedback === "WRONG",
      },
      include: ANALYSIS_INCLUDE,
    });

    return this.toDto(analysis);
  }

  async getImage(
    id: string,
    user: AuthUser,
    kind: "image" | "heatmap",
  ): Promise<{ absolutePath: string; contentType: string }> {
    const analysis = await this.findAccessible(id, user);
    const relativePath = kind === "image" ? analysis.imagePath : analysis.heatmapPath;

    if (!relativePath) {
      throw new AppException(404, "NOT_FOUND", "Heatmap untuk analisis ini tidak tersedia.");
    }

    const absolutePath = this.storage.resolveSafe(relativePath);
    try {
      await stat(absolutePath);
    } catch {
      throw new AppException(404, "NOT_FOUND", "Berkas gambar tidak ditemukan.");
    }

    return {
      absolutePath,
      contentType: kind === "image" ? "image/jpeg" : "image/png",
    };
  }

  private async findAccessible(id: string, user: AuthUser): Promise<StoredAnalysis> {
    const analysis = await this.prisma.analysis.findFirst({
      where: user.role === "ADMIN" ? { id } : { id, userId: user.id },
      include: ANALYSIS_INCLUDE,
    });

    if (!analysis) {
      throw new AppException(404, "NOT_FOUND", "Analisis tidak ditemukan.");
    }

    return analysis;
  }

  private async assertQuota(userId: string): Promise<void> {
    const setting = await this.prisma.aiSetting.findUnique({ where: { key: "default" } });
    const quota = setting?.analysisDailyQuota ?? 20;

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const used = await this.prisma.analysis.count({
      where: { userId, createdAt: { gte: start, lt: end } },
    });

    if (used >= quota) {
      throw new AppException(
        429,
        "ANALYSIS_QUOTA_EXCEEDED",
        `Kuota analisis harian (${quota}) sudah habis. Coba lagi besok.`,
      );
    }
  }

  private async safeDeleteFile(relativePath: string): Promise<void> {
    try {
      await this.storage.deleteFile(relativePath);
    } catch (error) {
      this.logger.warn(`Gagal menghapus berkas ${relativePath}: ${String(error)}`);
    }
  }

  toDto(analysis: StoredAnalysis): AnalysisDto {
    const disease = analysis.disease;
    const top3 = analysis.top3Json as unknown as MlPredictResponse["top3"];

    return {
      id: analysis.id,
      imageUrl: `/api/v1/analyses/${analysis.id}/image`,
      heatmapUrl: analysis.heatmapPath
        ? `/api/v1/analyses/${analysis.id}/heatmap`
        : null,
      predictedClassIndex: analysis.predictedClassIndex,
      probability: analysis.probability,
      abstained: analysis.abstained,
      top3: Array.isArray(top3) ? top3 : [],
      modelVersion: analysis.modelVersion.version,
      latencyMs: analysis.latencyMs,
      aiExplanation: analysis.aiExplanation,
      feedback: analysis.feedback,
      feedbackClassIndex: analysis.feedbackClassIndex,
      createdAt: analysis.createdAt.toISOString(),
      disease: disease
        ? {
            id: disease.id,
            classIndex: disease.classIndex,
            className: disease.className,
            nameId: disease.nameId,
            isHealthy: disease.isHealthy,
            severity: disease.severity,
            plant: disease.plant,
          }
        : null,
    };
  }

  private meta(page: number, limit: number, total: number): PaginationMeta {
    return {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }
}
