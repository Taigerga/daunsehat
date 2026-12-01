import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { ConfigModule } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import argon2 from "argon2";
import sharp from "sharp";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppException } from "../../common/exceptions/app.exception.js";
import type { AuthUser } from "../../common/types.js";
import { PrismaModule } from "../../prisma/prisma.module.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { StorageModule } from "../../storage/storage.module.js";
import { StorageService } from "../../storage/storage.service.js";
import { AnalysesService } from "./analyses.service.js";
import { MlClientService, type MlPredictResponse } from "../ml-client/ml-client.service.js";

loadEnvFile(fileURLToPath(new URL("../../../../../.env", import.meta.url)));

let storageDir: string;
let prisma: PrismaService;
let storage: StorageService;
let service: AnalysesService;
let predictMock: ReturnType<typeof vi.fn>;

const userIds: string[] = [];
let prediction: MlPredictResponse;
let jpeg: Buffer;
let originalQuota: number;

function userContext(id: string, role: "USER" | "ADMIN" = "USER"): AuthUser {
  return { id, email: `${id}@daunsehat.test`, role };
}

async function createUser(email: string): Promise<string> {
  const user = await prisma.user.create({
    data: {
      name: "Pengguna Analisis",
      email,
      passwordHash: await argon2.hash("rahasia123", { type: argon2.argon2id }),
    },
  });
  userIds.push(user.id);
  return user.id;
}

async function seedAnalysis(userId: string, createdAt = new Date()) {
  const model = await prisma.modelVersion.findFirstOrThrow({ where: { isActive: true } });
  const disease = await prisma.disease.findFirstOrThrow({ where: { className: "Tomato___healthy" } });

  return prisma.analysis.create({
    data: {
      userId,
      imagePath: "uploads/2000/01/tidak-ada.jpg",
      modelVersionId: model.id,
      diseaseId: disease.id,
      predictedClassIndex: disease.classIndex,
      top3Json: [
        { classIndex: disease.classIndex, className: disease.className, probability: 0.8 },
      ],
      probability: 0.8,
      latencyMs: 12,
      createdAt,
    },
  });
}

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "daunsehat-analyses-"));
  process.env.STORAGE_DIR = storageDir;

  const png = await sharp({
    create: { width: 32, height: 32, channels: 3, background: { r: 10, g: 90, b: 30 } },
  })
    .png()
    .toBuffer();

  jpeg = await sharp({
    create: { width: 48, height: 32, channels: 3, background: { r: 20, g: 120, b: 40 } },
  })
    .jpeg()
    .toBuffer();

  prediction = {
    top3: [
      { classIndex: 10, className: "Corn___healthy", probability: 0.96 },
      { classIndex: 3, className: "Apple___healthy", probability: 0.02 },
      { classIndex: 37, className: "Tomato___healthy", probability: 0.01 },
    ],
    abstained: false,
    threshold: 0.7,
    temperature: 1.22,
    modelVersion: "resnet50-plantvillage-v1",
    gradcamPng: png.toString("base64"),
    latencyMs: 321,
  };

  predictMock = vi.fn(async () => prediction);

  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, StorageModule],
    providers: [
      AnalysesService,
      { provide: MlClientService, useValue: { predict: predictMock } },
    ],
  }).compile();

  service = moduleRef.get(AnalysesService);
  prisma = moduleRef.get(PrismaService);
  storage = moduleRef.get(StorageService);

  const setting = await prisma.aiSetting.findUniqueOrThrow({ where: { key: "default" } });
  originalQuota = setting.analysisDailyQuota;
});

beforeEach(async () => {
  predictMock.mockClear();
  await prisma.aiSetting.update({
    where: { key: "default" },
    data: { analysisDailyQuota: originalQuota },
  });
});

afterEach(async () => {
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  userIds.length = 0;
});

afterAll(async () => {
  await prisma.aiSetting.update({
    where: { key: "default" },
    data: { analysisDailyQuota: originalQuota },
  });
  await rm(storageDir, { recursive: true, force: true });
});

describe("AnalysesService.create", () => {
  it("memanggil ML sekali dan menyimpan analisis beserta heatmap", async () => {
    const userId = await createUser("analisis-sukses@daunsehat.test");

    const dto = await service.create(userId, {
      buffer: jpeg,
      originalname: "daun.jpg",
      mimetype: "image/jpeg",
    });

    expect(predictMock).toHaveBeenCalledTimes(1);

    const stored = await prisma.analysis.findUniqueOrThrow({ where: { id: dto.id } });
    expect(stored.top3Json).toEqual(prediction.top3);
    expect(stored.probability).toBeCloseTo(0.96, 5);
    expect(stored.abstained).toBe(false);
    expect(stored.latencyMs).toBe(321);
    expect(stored.predictedClassIndex).toBe(10);
    expect(stored.diseaseId).toBeTruthy();
    expect(stored.heatmapPath).toMatch(/^heatmaps\/.+\.png$/);
    await expect(stat(storage.resolveSafe(stored.heatmapPath!))).resolves.toBeTruthy();
    await expect(stat(storage.resolveSafe(stored.imagePath))).resolves.toBeTruthy();

    expect(dto).toMatchObject({
      abstained: false,
      probability: 0.96,
      modelVersion: "resnet50-plantvillage-v1",
      imageUrl: `/api/v1/analyses/${dto.id}/image`,
      heatmapUrl: `/api/v1/analyses/${dto.id}/heatmap`,
      feedback: null,
    });
    expect(dto.disease).toMatchObject({ className: "Corn___healthy", plant: { slug: "jagung" } });
  });

  it("menghapus gambar yang sudah tersimpan bila ML menolak", async () => {
    const userId = await createUser("analisis-gagal@daunsehat.test");
    predictMock.mockRejectedValueOnce(
      new AppException(503, "ML_UNAVAILABLE", "Layanan mati."),
    );

    await expect(
      service.create(userId, { buffer: jpeg, originalname: "daun.jpg", mimetype: "image/jpeg" }),
    ).rejects.toMatchObject({ code: "ML_UNAVAILABLE" });

    const count = await prisma.analysis.count({ where: { userId } });
    expect(count).toBe(0);
  });
});

describe("AnalysesService kuota harian", () => {
  it("menolak upload saat kuota habis tanpa memanggil ML", async () => {
    const userId = await createUser("kuota@daunsehat.test");
    await prisma.aiSetting.update({
      where: { key: "default" },
      data: { analysisDailyQuota: 1 },
    });
    await seedAnalysis(userId);

    await expect(
      service.create(userId, { buffer: jpeg, originalname: "daun.jpg", mimetype: "image/jpeg" }),
    ).rejects.toMatchObject({ code: "ANALYSIS_QUOTA_EXCEEDED" });

    expect(predictMock).not.toHaveBeenCalled();
  });

  it("mengizinkan lagi setelah analisis kemarin tidak dihitung", async () => {
    const userId = await createUser("kuota-besok@daunsehat.test");
    await prisma.aiSetting.update({
      where: { key: "default" },
      data: { analysisDailyQuota: 1 },
    });
    const yesterday = new Date(Date.now() - 26 * 60 * 60 * 1000);
    await seedAnalysis(userId, yesterday);

    const dto = await service.create(userId, {
      buffer: jpeg,
      originalname: "daun.jpg",
      mimetype: "image/jpeg",
    });

    expect(predictMock).toHaveBeenCalledTimes(1);
    expect(dto.id).toBeTruthy();
  });
});

describe("AnalysesService kepemilikan", () => {
  it("menyembunyikan analisis user lain sebagai 404, tetapi admin boleh", async () => {
    const ownerId = await createUser("pemilik@daunsehat.test");
    const otherId = await createUser("lain@daunsehat.test");
    const adminId = await createUser("admin-analisis@daunsehat.test");
    const analysis = await seedAnalysis(ownerId);

    await expect(service.getById(analysis.id, userContext(otherId))).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    const seen = await service.getById(analysis.id, userContext(adminId, "ADMIN"));
    expect(seen.id).toBe(analysis.id);

    const listOther = await service.list(otherId, { page: 1, limit: 20 });
    expect(listOther.items).toHaveLength(0);
    const listOwner = await service.list(ownerId, { page: 1, limit: 20 });
    expect(listOwner.items).toHaveLength(1);

    await expect(service.remove(analysis.id, userContext(otherId))).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(await prisma.analysis.count({ where: { id: analysis.id } })).toBe(1);
  });

  it("menghapus analisis beserta berkas gambar dan heatmap", async () => {
    const userId = await createUser("hapus-analisis@daunsehat.test");
    const dto = await service.create(userId, {
      buffer: jpeg,
      originalname: "daun.jpg",
      mimetype: "image/jpeg",
    });
    const stored = await prisma.analysis.findUniqueOrThrow({ where: { id: dto.id } });

    await service.remove(dto.id, userContext(userId));

    expect(await prisma.analysis.count({ where: { id: dto.id } })).toBe(0);
    await expect(stat(storage.resolveSafe(stored.imagePath))).rejects.toBeTruthy();
    await expect(stat(storage.resolveSafe(stored.heatmapPath!))).rejects.toBeTruthy();
  });

  it("menyajikan file analisis hanya untuk pemiliknya", async () => {
    const userId = await createUser("gambar@daunsehat.test");
    const otherId = await createUser("gambar-lain@daunsehat.test");
    const dto = await service.create(userId, {
      buffer: jpeg,
      originalname: "daun.jpg",
      mimetype: "image/jpeg",
    });

    const image = await service.getImage(dto.id, userContext(userId), "image");
    expect(image.contentType).toBe("image/jpeg");
    await expect(stat(image.absolutePath)).resolves.toBeTruthy();

    await expect(service.getImage(dto.id, userContext(otherId), "image")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("AnalysesService feedback", () => {
  it("menerima WRONG tanpa index dan menandai perlu review", async () => {
    const userId = await createUser("feedback@daunsehat.test");
    const analysis = await seedAnalysis(userId);

    const dto = await service.setFeedback(analysis.id, userContext(userId), { feedback: "WRONG" });

    expect(dto.feedback).toBe("WRONG");
    expect(dto.feedbackClassIndex).toBeNull();
    const stored = await prisma.analysis.findUniqueOrThrow({ where: { id: analysis.id } });
    expect(stored.feedback).toBe("WRONG");
    expect(stored.needsReview).toBe(true);
  });

  it("menerima koreksi index 0-37 dan menolak di luar itu", async () => {
    const userId = await createUser("feedback-index@daunsehat.test");
    const analysis = await seedAnalysis(userId);

    const accepted = await service.setFeedback(analysis.id, userContext(userId), {
      feedback: "WRONG",
      feedbackClassIndex: 37,
    });
    expect(accepted.feedbackClassIndex).toBe(37);

    await expect(
      service.setFeedback(analysis.id, userContext(userId), {
        feedback: "WRONG",
        feedbackClassIndex: 38,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
