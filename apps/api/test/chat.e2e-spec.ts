import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import OpenAI from "openai";
import sharp from "sharp";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/bootstrap.js";
import { MlClientService } from "../src/modules/ml-client/ml-client.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

const CHUNKS = ["Daun ini terlihat ", "sehat menurut model."];

let app: INestApplication;
let prisma: PrismaService;
let storageDir: string;
let image: Buffer;
let predictMock: ReturnType<typeof vi.fn>;
let createMock: ReturnType<typeof vi.fn>;
const createdEmails: string[] = [];

function cookiesFrom(response: request.Response): string {
  const raw = response.headers["set-cookie"];
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list.map((cookie) => cookie.split(";")[0]).join("; ");
}

async function register(): Promise<{ cookie: string; email: string; id: string }> {
  const email = `uji-chat-${randomUUID()}@daunsehat.test`;
  createdEmails.push(email);
  const response = await request(app.getHttpServer())
    .post("/api/v1/auth/register")
    .send({ name: "Pengguna Chat", email, password: "rahasia123" })
    .expect(201);
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  return { cookie: cookiesFrom(response), email, id: user.id };
}

async function makeAnalysis(userId: string, explanation: string | null = null): Promise<string> {
  const model = await prisma.modelVersion.findFirstOrThrow({ where: { isActive: true } });
  const disease = await prisma.disease.findFirstOrThrow({ where: { className: "Corn___healthy" } });
  const analysis = await prisma.analysis.create({
    data: {
      userId,
      imagePath: "uploads/2000/01/tidak-ada.jpg",
      modelVersionId: model.id,
      diseaseId: disease.id,
      predictedClassIndex: disease.classIndex,
      top3Json: [{ classIndex: disease.classIndex, className: disease.className, probability: 0.96 }],
      probability: 0.96,
      latencyMs: 100,
      aiExplanation: explanation,
    },
  });
  return analysis.id;
}

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "daunsehat-chat-e2e-"));
  process.env.STORAGE_DIR = storageDir;

  image = await sharp({
    create: { width: 64, height: 48, channels: 3, background: { r: 30, g: 130, b: 50 } },
  })
    .png()
    .toBuffer();

  predictMock = vi.fn(async () => ({
    top3: [
      { classIndex: 10, className: "Corn___healthy", probability: 0.96 },
      { classIndex: 3, className: "Apple___healthy", probability: 0.02 },
    ],
    abstained: false,
    threshold: 0.7,
    temperature: 1.22,
    modelVersion: "resnet50-plantvillage-v1",
    gradcamPng: (
      await sharp({
        create: { width: 16, height: 16, channels: 3, background: { r: 200, g: 20, b: 20 } },
      })
        .png()
        .toBuffer()
    ).toString("base64"),
    latencyMs: 180,
  }));
  createMock = vi.fn();

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MlClientService)
    .useValue({ predict: predictMock, health: vi.fn(), reload: vi.fn() })
    .overrideProvider(OpenAI)
    .useValue({ chat: { completions: { create: createMock } } })
    .compile();

  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);
});

beforeEach(() => {
  createMock.mockReset();
  createMock.mockImplementation(async () => {
    async function* chunks() {
      for (const chunk of CHUNKS) {
        yield { choices: [{ delta: { content: chunk } }] };
      }
    }
    return chunks();
  });
  predictMock.mockClear();
});

afterAll(async () => {
  if (createdEmails.length > 0) {
    const users = await prisma.user.findMany({
      where: { email: { in: createdEmails } },
      select: { id: true },
    });
    const ids = users.map((user) => user.id);
    await prisma.auditLog.deleteMany({ where: { actorId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }
  await app.close();
  await rm(storageDir, { recursive: true, force: true });
});

describe("Percakapan dan chat", () => {
  it("CRUD percakapan, hanya milik sendiri, dan delete tidak menghapus analisis", async () => {
    const owner = await register();
    const stranger = await register();
    const originId = await makeAnalysis(owner.id);

    const created = await request(app.getHttpServer())
      .post("/api/v1/conversations")
      .set("Cookie", owner.cookie)
      .send({ title: "Konsultasi jagung", analysisId: originId })
      .expect(201);
    const id = created.body.data.id;
    expect(created.body.data.analysisId).toBe(originId);

    const listed = await request(app.getHttpServer())
      .get("/api/v1/conversations")
      .set("Cookie", owner.cookie)
      .expect(200);
    expect(listed.body.data.some((item: { id: string }) => item.id === id)).toBe(true);

    await request(app.getHttpServer())
      .get(`/api/v1/conversations/${id}`)
      .set("Cookie", stranger.cookie)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/api/v1/conversations/${id}`)
      .set("Cookie", stranger.cookie)
      .send({ title: "Curian" })
      .expect(404);

    const renamed = await request(app.getHttpServer())
      .patch(`/api/v1/conversations/${id}`)
      .set("Cookie", owner.cookie)
      .send({ title: "Judul baru" })
      .expect(200);
    expect(renamed.body.data.title).toBe("Judul baru");

    await prisma.message.create({
      data: { conversationId: id, role: "USER", content: "Halo", analysisId: originId },
    });

    await request(app.getHttpServer())
      .delete(`/api/v1/conversations/${id}`)
      .set("Cookie", owner.cookie)
      .expect(204);

    expect(await prisma.message.count({ where: { conversationId: id } })).toBe(0);
    expect(await prisma.analysis.findUnique({ where: { id: originId } })).not.toBeNull();
  });

  it("menganalisis foto tepat sekali dan mengirim konteks model ke LLM", async () => {
    const owner = await register();
    const conversation = await request(app.getHttpServer())
      .post("/api/v1/conversations")
      .set("Cookie", owner.cookie)
      .send({})
      .expect(201);
    const id = conversation.body.data.id;

    const response = await request(app.getHttpServer())
      .post(`/api/v1/conversations/${id}/messages`)
      .set("Cookie", owner.cookie)
      .field("content", "Apakah daun saya sehat?")
      .attach("image", image, "daun.png")
      .expect(200)
      .expect("Content-Type", /text\/event-stream/);

    expect(predictMock).toHaveBeenCalledTimes(1);
    expect(response.text).toContain("event: meta");
    expect(response.text).toContain("Corn___healthy");
    expect(response.text).toContain("event: delta");
    expect(response.text).toContain("event: done");

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" },
    });
    expect(messages.map((message) => message.role)).toEqual(["USER", "ASSISTANT"]);
    expect(messages[0].analysisId).toBeTruthy();
    expect(messages[1].content).toBe(CHUNKS.join(""));

    const sent = createMock.mock.calls[0][0];
    expect(sent.messages[0].content).toMatch(/satu-satunya sumber kebenaran/i);
    expect(JSON.stringify(sent.messages)).toContain("Corn___healthy");
    expect(JSON.stringify(sent.messages)).not.toContain("gradcamPng");
  });

  it("memuat konteks analisis asal dan aiExplanation", async () => {
    const owner = await register();
    const originId = await makeAnalysis(owner.id, "Penjelasan lama dari analisis asal.");
    const conversation = await request(app.getHttpServer())
      .post("/api/v1/conversations")
      .set("Cookie", owner.cookie)
      .send({ analysisId: originId })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/conversations/${conversation.body.data.id}/messages`)
      .set("Cookie", owner.cookie)
      .field("content", "Lanjutkan penjelasannya")
      .expect(200);

    const sent = JSON.stringify(createMock.mock.calls[0][0].messages);
    expect(sent).toContain("Penjelasan lama dari analisis asal.");
    expect(sent).toContain("Corn___healthy");
    expect(sent).toMatch(/satu-satunya sumber kebenaran/i);
  });

  it("menyimpan pesan parsial dan audit saat AI gagal, lalu tetap HTTP 200", async () => {
    const owner = await register();
    const conversation = await request(app.getHttpServer())
      .post("/api/v1/conversations")
      .set("Cookie", owner.cookie)
      .send({})
      .expect(201);
    const id = conversation.body.data.id;

    createMock.mockImplementationOnce(async () => {
      async function* chunks() {
        yield { choices: [{ delta: { content: "Sebelum gagal. " } }] };
        throw Object.assign(new TypeError("fetch failed"), { code: "ECONNRESET" });
      }
      return chunks();
    });
    // Retry koneksi juga harus gagal agar tidak ada stream valid.
    createMock.mockImplementationOnce(async () => {
      throw Object.assign(new TypeError("fetch failed"), { code: "ECONNRESET" });
    });

    const response = await request(app.getHttpServer())
      .post(`/api/v1/conversations/${id}/messages`)
      .set("Cookie", owner.cookie)
      .field("content", "Jelaskan")
      .expect(200);

    expect(response.text).toContain("event: error");
    expect(response.text).toContain("AI_UNAVAILABLE");

    const assistant = await prisma.message.findFirstOrThrow({
      where: { conversationId: id, role: "ASSISTANT" },
    });
    const audit = await prisma.auditLog.findFirst({
      where: { entity: "Message", entityId: assistant.id },
    });
    expect(audit?.metaJson).toMatchObject({ error: true, code: "AI_UNAVAILABLE" });
  });

  it("menolak pesan kosong dan gambar bukan gambar", async () => {
    const owner = await register();
    const conversation = await request(app.getHttpServer())
      .post("/api/v1/conversations")
      .set("Cookie", owner.cookie)
      .send({})
      .expect(201);
    const id = conversation.body.data.id;

    const empty = await request(app.getHttpServer())
      .post(`/api/v1/conversations/${id}/messages`)
      .set("Cookie", owner.cookie)
      .expect(400);
    expect(empty.body.error.code).toBe("VALIDATION_ERROR");

    const invalid = await request(app.getHttpServer())
      .post(`/api/v1/conversations/${id}/messages`)
      .set("Cookie", owner.cookie)
      .attach("image", Buffer.from("%PDF-1.7 dokumen palsu"), "daun.pdf")
      .expect(415);
    expect(invalid.body.error.code).toBe("UNSUPPORTED_IMAGE");
  });
});
