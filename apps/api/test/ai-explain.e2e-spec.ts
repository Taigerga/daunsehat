import { randomUUID } from "node:crypto";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import OpenAI from "openai";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/bootstrap.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

const CHUNKS = ["Penjelasan pertama. ", "Penjelasan kedua."];

let app: INestApplication;
let prisma: PrismaService;
let createMock: ReturnType<typeof vi.fn>;
const createdEmails: string[] = [];
const analysisIds: string[] = [];

function cookiesFrom(response: request.Response): string {
  const raw = response.headers["set-cookie"];
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list.map((cookie) => cookie.split(";")[0]).join("; ");
}

async function register(email = `uji-explain-${randomUUID()}@daunsehat.test`): Promise<{
  cookie: string;
  email: string;
}> {
  createdEmails.push(email);
  const response = await request(app.getHttpServer())
    .post("/api/v1/auth/register")
    .send({ name: "Pengguna Uji", email, password: "rahasia123" })
    .expect(201);

  return { cookie: cookiesFrom(response), email };
}

async function createAnalysis(email: string, explanation: string | null = null): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  const model = await prisma.modelVersion.findFirstOrThrow({ where: { isActive: true } });
  const analysis = await prisma.analysis.create({
    data: {
      userId: user.id,
      imagePath: "uploads/2000/01/tidak-ada.jpg",
      modelVersionId: model.id,
      predictedClassIndex: 10,
      top3Json: [{ classIndex: 10, className: "Corn___healthy", probability: 0.96 }],
      probability: 0.96,
      latencyMs: 120,
      aiExplanation: explanation,
    },
  });
  analysisIds.push(analysis.id);
  return analysis.id;
}

beforeAll(async () => {
  createMock = vi.fn();

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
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
});

afterAll(async () => {
  if (analysisIds.length > 0) {
    await prisma.analysis.deleteMany({ where: { id: { in: analysisIds } } });
  }
  if (createdEmails.length > 0) {
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
  }
  await app.close();
});

describe("SSE penjelasan analisis", () => {
  it("mengirim meta, delta, dan done serta menyimpan teks ke analisis", async () => {
    const { cookie, email } = await register();
    const id = await createAnalysis(email);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/analyses/${id}/explain`)
      .set("Cookie", cookie)
      .expect(200)
      .expect("Content-Type", /text\/event-stream/);

    expect(response.headers["cache-control"]).toContain("no-cache");
    expect(response.headers["x-accel-buffering"]).toBe("no");
    expect(response.text).toContain("event: meta");
    expect(response.text.match(/event: delta/g)).toHaveLength(2);
    expect(response.text).toContain('"cached":false');
    expect(response.text).toContain("event: done");
    expect(createMock).toHaveBeenCalledTimes(1);

    const stored = await prisma.analysis.findUniqueOrThrow({ where: { id } });
    expect(stored.aiExplanation).toBe(CHUNKS.join(""));
  });

  it("memakai cache tanpa memanggil AI lagi pada permintaan kedua", async () => {
    const { cookie, email } = await register();
    const id = await createAnalysis(email, "Penjelasan tersimpan.");

    const response = await request(app.getHttpServer())
      .post(`/api/v1/analyses/${id}/explain`)
      .set("Cookie", cookie)
      .expect(200);

    expect(createMock).not.toHaveBeenCalled();
    expect(response.text).toContain('"cached":true');
    expect(response.text).toContain("Penjelasan tersimpan.");
  });

  it("mengirim event error AI_UNAVAILABLE dengan HTTP 200 dan tidak mengubah analisis", async () => {
    const { cookie, email } = await register();
    const id = await createAnalysis(email);
    createMock.mockRejectedValue(
      Object.assign(new TypeError("fetch failed"), { code: "ECONNRESET" }),
    );

    const response = await request(app.getHttpServer())
      .post(`/api/v1/analyses/${id}/explain`)
      .set("Cookie", cookie)
      .expect(200);

    expect(response.text).toContain("event: error");
    expect(response.text).toContain("AI_UNAVAILABLE");
    const stored = await prisma.analysis.findUniqueOrThrow({ where: { id } });
    expect(stored.aiExplanation).toBeNull();
  });

  it("menolak analisis pengguna lain sebelum stream dibuka", async () => {
    const owner = await register();
    const id = await createAnalysis(owner.email);
    const stranger = await register();

    const response = await request(app.getHttpServer())
      .post(`/api/v1/analyses/${id}/explain`)
      .set("Cookie", stranger.cookie)
      .expect(404);

    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(response.headers["content-type"]).toContain("application/json");
  });
});
