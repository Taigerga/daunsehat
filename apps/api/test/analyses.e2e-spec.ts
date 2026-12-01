import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import sharp from "sharp";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/bootstrap.js";
import { MlClientService } from "../src/modules/ml-client/ml-client.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

const predict = vi.fn(async () => ({
  top3: [
    { classIndex: 10, className: "Corn___healthy", probability: 0.96 },
    { classIndex: 3, className: "Apple___healthy", probability: 0.02 },
    { classIndex: 37, className: "Tomato___healthy", probability: 0.01 },
  ],
  abstained: false,
  threshold: 0.7,
  temperature: 1.22,
  modelVersion: "resnet50-plantvillage-v1",
  gradcamPng: (
    await sharp({
      create: { width: 32, height: 32, channels: 3, background: { r: 10, g: 90, b: 30 } },
    })
      .png()
      .toBuffer()
  ).toString("base64"),
  latencyMs: 321,
}));

let app: INestApplication;
let prisma: PrismaService;
let storageDir: string;
let image: Buffer;
const createdEmails: string[] = [];

function cookiesFrom(response: request.Response): string {
  const raw = response.headers["set-cookie"];
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

async function register(): Promise<string> {
  const email = `uji-analisis-${randomUUID()}@daunsehat.test`;
  createdEmails.push(email);
  const response = await request(app.getHttpServer())
    .post("/api/v1/auth/register")
    .send({ name: "Pengguna Uji", email, password: "rahasia123" })
    .expect(201);

  return cookiesFrom(response);
}

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "daunsehat-analyses-e2e-"));
  process.env.STORAGE_DIR = storageDir;

  image = await sharp({
    create: { width: 64, height: 48, channels: 3, background: { r: 30, g: 130, b: 50 } },
  })
    .png()
    .toBuffer();

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MlClientService)
    .useValue({ predict, health: vi.fn(), reload: vi.fn() })
    .compile();

  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);
});

afterAll(async () => {
  if (createdEmails.length > 0) {
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
  }
  await app.close();
  await rm(storageDir, { recursive: true, force: true });
});

describe("Analisis endpoint", () => {
  let cookie: string;
  let analysisId: string;

  beforeAll(async () => {
    cookie = await register();
  });

  it("mengunggah gambar dan mengembalikan analisis lengkap", async () => {
    predict.mockClear();
    const response = await request(app.getHttpServer())
      .post("/api/v1/analyses")
      .set("Cookie", cookie)
      .attach("image", image, "daun.png")
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(predict).toHaveBeenCalledTimes(1);
    expect(response.body.data).toMatchObject({
      abstained: false,
      probability: 0.96,
      modelVersion: "resnet50-plantvillage-v1",
      feedback: null,
    });
    expect(response.body.data.top3).toHaveLength(3);
    expect(response.body.data.disease.className).toBe("Corn___healthy");
    expect(response.body.data.imageUrl).toMatch(/^\/api\/v1\/analyses\/.+\/image$/);
    expect(response.body.data.heatmapUrl).toMatch(/^\/api\/v1\/analyses\/.+\/heatmap$/);
    analysisId = response.body.data.id;
  });

  it("menolak berkas yang bukan gambar dengan 415 UNSUPPORTED_IMAGE", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/v1/analyses")
      .set("Cookie", cookie)
      .attach("image", Buffer.from("%PDF-1.7 dokumen palsu"), "daun.pdf")
      .expect(415);

    expect(response.body.error.code).toBe("UNSUPPORTED_IMAGE");
  });

  it("menolak upload tanpa berkas", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/v1/analyses")
      .set("Cookie", cookie)
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("mendaftarkan riwayat dan detail analisis", async () => {
    const list = await request(app.getHttpServer())
      .get("/api/v1/analyses")
      .set("Cookie", cookie)
      .expect(200);

    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta.total).toBe(1);

    const filtered = await request(app.getHttpServer())
      .get("/api/v1/analyses?className=Corn___healthy")
      .set("Cookie", cookie)
      .expect(200);
    expect(filtered.body.data).toHaveLength(1);

    const detail = await request(app.getHttpServer())
      .get(`/api/v1/analyses/${analysisId}`)
      .set("Cookie", cookie)
      .expect(200);
    expect(detail.body.data.id).toBe(analysisId);
  });

  it("menyajikan gambar dan heatmap sebagai file", async () => {
    const imageResponse = await request(app.getHttpServer())
      .get(`/api/v1/analyses/${analysisId}/image`)
      .set("Cookie", cookie)
      .expect(200);
    expect(imageResponse.headers["content-type"]).toContain("image/jpeg");

    const heatmapResponse = await request(app.getHttpServer())
      .get(`/api/v1/analyses/${analysisId}/heatmap`)
      .set("Cookie", cookie)
      .expect(200);
    expect(heatmapResponse.headers["content-type"]).toContain("image/png");
  });

  it("menyimpan feedback dan memvalidasi index kelas", async () => {
    const invalid = await request(app.getHttpServer())
      .post(`/api/v1/analyses/${analysisId}/feedback`)
      .set("Cookie", cookie)
      .send({ feedback: "WRONG", feedbackClassIndex: 38 })
      .expect(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");

    const accepted = await request(app.getHttpServer())
      .post(`/api/v1/analyses/${analysisId}/feedback`)
      .set("Cookie", cookie)
      .send({ feedback: "WRONG" })
      .expect(200);
    expect(accepted.body.data.feedback).toBe("WRONG");
    expect(accepted.body.data.feedbackClassIndex).toBeNull();

    const corrected = await request(app.getHttpServer())
      .post(`/api/v1/analyses/${analysisId}/feedback`)
      .set("Cookie", cookie)
      .send({ feedback: "CORRECT" })
      .expect(200);
    expect(corrected.body.data.feedback).toBe("CORRECT");
  });

  it("menyembunyikan analisis pengguna lain", async () => {
    const otherCookie = await register();

    await request(app.getHttpServer())
      .get(`/api/v1/analyses/${analysisId}`)
      .set("Cookie", otherCookie)
      .expect(404);

    await request(app.getHttpServer())
      .get(`/api/v1/analyses/${analysisId}/image`)
      .set("Cookie", otherCookie)
      .expect(404);

    const removed = await request(app.getHttpServer())
      .delete(`/api/v1/analyses/${analysisId}`)
      .set("Cookie", otherCookie)
      .expect(404);
    expect(removed.body.error.code).toBe("NOT_FOUND");
  });

  it("menghapus analisis milik sendiri", async () => {
    await request(app.getHttpServer())
      .delete(`/api/v1/analyses/${analysisId}`)
      .set("Cookie", cookie)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/api/v1/analyses/${analysisId}/image`)
      .set("Cookie", cookie)
      .expect(404);
  });
});
