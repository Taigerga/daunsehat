import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { ConfigModule } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import argon2 from "argon2";
import sharp from "sharp";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "../../common/types.js";
import { AiService } from "../ai/ai.service.js";
import type { SseEvent } from "../ai/sse.util.js";
import { AnalysesService } from "../analyses/analyses.service.js";
import { MlClientService } from "../ml-client/ml-client.service.js";
import { PrismaModule } from "../../prisma/prisma.module.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { StorageService } from "../../storage/storage.service.js";
import { ConversationsService } from "./conversations.service.js";

loadEnvFile(fileURLToPath(new URL("../../../../../.env", import.meta.url)));

let storageDir: string;
let prisma: PrismaService;
let service: ConversationsService;
let user: AuthUser;
let other: AuthUser;
let modelVersionId: string;
let diseaseId: string;
let streamChatMock: ReturnType<typeof vi.fn>;
let predictMock: ReturnType<typeof vi.fn>;
let deleteFileMock: ReturnType<typeof vi.fn>;
let image: Buffer;

const CHUNKS = ["Hasil analisis: ", "daun jagung sehat."];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "daunsehat-conversations-"));
  process.env.STORAGE_DIR = storageDir;

  image = await sharp({
    create: { width: 32, height: 32, channels: 3, background: { r: 30, g: 130, b: 50 } },
  })
    .png()
    .toBuffer();

  streamChatMock = vi.fn();
  predictMock = vi.fn(async () => ({
    top3: [
      { classIndex: 10, className: "Corn___healthy", probability: 0.96 },
      { classIndex: 3, className: "Apple___healthy", probability: 0.02 },
    ],
    abstained: false,
    threshold: 0.7,
    temperature: 1.22,
    modelVersion: "resnet50-plantvillage-v1",
    gradcamPng: "",
    latencyMs: 200,
  }));
  deleteFileMock = vi.fn(async () => {});

  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
    providers: [
      ConversationsService,
      AnalysesService,
      { provide: AiService, useValue: { streamChat: streamChatMock, explainAnalysis: vi.fn() } },
      { provide: MlClientService, useValue: { predict: predictMock } },
      {
        provide: StorageService,
        useValue: {
          saveAnalysisImage: vi.fn(async () => ({
            relativePath: "uploads/2000/01/dummy.jpg",
            absolutePath: join(storageDir, "dummy.jpg"),
          })),
          saveHeatmap: vi.fn(async () => "heatmaps/dummy.png"),
          deleteFile: deleteFileMock,
          resolveSafe: vi.fn((p: string) => join(storageDir, p)),
        },
      },
    ],
  }).compile();

  service = moduleRef.get(ConversationsService);
  prisma = moduleRef.get(PrismaService);

  const makeUser = async (prefix: string): Promise<AuthUser> => {
    const account = await prisma.user.create({
      data: {
        name: prefix,
        email: `${prefix}-${Date.now()}-${Math.random()}@daunsehat.test`,
        passwordHash: await argon2.hash("rahasia123", { type: argon2.argon2id }),
      },
    });
    return { id: account.id, email: account.email, role: "USER" };
  };

  user = await makeUser("pemilik");
  other = await makeUser("orang-lain");
  modelVersionId = (await prisma.modelVersion.findFirstOrThrow({ where: { isActive: true } })).id;
  diseaseId = (
    await prisma.disease.findFirstOrThrow({ where: { className: "Corn___healthy" } })
  ).id;
});

beforeEach(() => {
  streamChatMock.mockReset();
  streamChatMock.mockImplementation(() => {
    async function* texts() {
      for (const chunk of CHUNKS) {
        yield chunk;
      }
    }
    return texts();
  });
  predictMock.mockClear();
  deleteFileMock.mockClear();
});

afterEach(async () => {
  const userIds = [user.id, other.id];
  await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
  await prisma.message.deleteMany({ where: { conversation: { userId: { in: userIds } } } });
  await prisma.conversation.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.analysis.deleteMany({ where: { userId: { in: userIds } } });
});

afterAll(async () => {
  if (user) {
    await prisma.user.deleteMany({ where: { id: { in: [user.id, other.id] } } });
  }
  await rm(storageDir, { recursive: true, force: true });
});

async function makeAnalysis(userId = user.id, explanation: string | null = null): Promise<string> {
  const analysis = await prisma.analysis.create({
    data: {
      userId,
      imagePath: "uploads/2000/01/dummy.jpg",
      modelVersionId,
      diseaseId,
      predictedClassIndex: 10,
      top3Json: [{ classIndex: 10, className: "Corn___healthy", probability: 0.96 }],
      probability: 0.96,
      latencyMs: 120,
      aiExplanation: explanation,
    },
  });
  return analysis.id;
}

describe("ConversationsService CRUD", () => {
  it("membuat, mencantumkan, mengganti judul, dan menghapus percakapan milik sendiri", async () => {
    const originId = await makeAnalysis();
    const created = await service.create(user, { title: "Konsultasi jagung", analysisId: originId });

    expect(created.title).toBe("Konsultasi jagung");
    expect(created.analysisId).toBe(originId);

    const listed = await service.list(user);
    expect(listed.some((item) => item.id === created.id)).toBe(true);
    expect((await service.list(other)).some((item) => item.id === created.id)).toBe(false);

    await prisma.message.create({
      data: {
        conversationId: created.id,
        role: "USER",
        content: "Pertanyaan uji",
        analysisId: originId,
      },
    });

    const detail = await service.getById(created.id, user);
    expect(detail.messages).toHaveLength(1);
    expect(detail.messages[0].analysis?.id).toBe(originId);

    await expect(service.getById(created.id, other)).rejects.toMatchObject({ code: "NOT_FOUND" });

    const renamed = await service.update(created.id, user, { title: "Judul baru" });
    expect(renamed.title).toBe("Judul baru");

    await service.remove(created.id, user);
    expect(await prisma.conversation.findUnique({ where: { id: created.id } })).toBeNull();
    expect(await prisma.message.count({ where: { conversationId: created.id } })).toBe(0);
    expect(await prisma.analysis.findUnique({ where: { id: originId } })).not.toBeNull();
  });

  it("menolak analysisId milik pengguna lain", async () => {
    const foreignAnalysis = await makeAnalysis(other.id);
    await expect(service.create(user, { analysisId: foreignAnalysis })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("ConversationsService.sendMessage", () => {
  it("menjalankan ML tepat sekali, menautkan analisis, dan menyimpan dua pesan", async () => {
    const conversation = await service.create(user, {});
    const events: SseEvent[] = [];

    await service.sendMessage(
      conversation.id,
      user,
      {
        content: "Apakah daunnya sehat?",
        image: { buffer: image, originalname: "daun.png", mimetype: "image/png" },
      },
      (event) => events.push(event),
    );

    expect(predictMock).toHaveBeenCalledTimes(1);
    const meta = events[0];
    expect(meta.event).toBe("meta");
    if (meta.event !== "meta") {
      throw new Error("Event pertama harus meta");
    }
    expect(meta.data.analysis?.disease?.className).toBe("Corn___healthy");
    expect(meta.data.userMessage?.role).toBe("USER");
    expect(events.filter((event) => event.event === "delta")).toHaveLength(2);
    expect(events.at(-1)?.event).toBe("done");

    const messages = await prisma.message.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: "asc" },
    });
    expect(messages.map((message) => message.role)).toEqual(["USER", "ASSISTANT"]);
    expect(messages[0].analysisId).toBeTruthy();
    expect(messages[1].content).toBe(CHUNKS.join(""));

    const sent = JSON.stringify(streamChatMock.mock.calls[0]);
    expect(sent).toContain("Corn___healthy");
    expect(sent).not.toContain("gradcamPng");
  });

  it("memakai konteks analisis asal beserta aiExplanation", async () => {
    const originId = await makeAnalysis(user.id, "Penjelasan lama dari analisis asal.");
    const conversation = await service.create(user, { analysisId: originId });

    await service.sendMessage(conversation.id, user, { content: "Lanjutkan penjelasannya" }, () => {});

    const sent = JSON.stringify(streamChatMock.mock.calls[0]);
    expect(sent).toContain("Penjelasan lama dari analisis asal.");
    expect(sent).toContain("Corn___healthy");
  });

  it("menyimpan pesan parsial dan audit error saat AI gagal", async () => {
    const conversation = await service.create(user, {});
    streamChatMock.mockImplementation(() => {
      async function* texts() {
        yield "Bagian sebelum gagal. ";
        throw Object.assign(new TypeError("fetch failed"), { code: "ECONNRESET" });
      }
      return texts();
    });
    const events: SseEvent[] = [];

    await service.sendMessage(conversation.id, user, { content: "Jelaskan" }, (event) =>
      events.push(event),
    );

    const error = events.find((event) => event.event === "error");
    expect(error?.data.code).toBe("AI_UNAVAILABLE");

    const messages = await prisma.message.findMany({ where: { conversationId: conversation.id } });
    const assistant = messages.find((message) => message.role === "ASSISTANT");
    expect(assistant?.content).toBe("Bagian sebelum gagal. ");

    const audit = await prisma.auditLog.findFirst({
      where: { entity: "Message", entityId: assistant?.id },
    });
    expect(audit?.metaJson).toMatchObject({ error: true, code: "AI_UNAVAILABLE" });
  });

  it("membatasi 15 pesan pengguna per menit", async () => {
    const conversation = await service.create(user, { title: "Kuota chat" });
    await prisma.message.createMany({
      data: Array.from({ length: 15 }, () => ({
        conversationId: conversation.id,
        role: "USER" as const,
        content: "Pesan lama",
      })),
    });

    await expect(
      service.sendMessage(conversation.id, user, { content: "Pesan ke-16" }, () => {}),
    ).rejects.toMatchObject({ code: "CHAT_QUOTA_EXCEEDED", status: 429 });
    expect(predictMock).not.toHaveBeenCalled();
  });

  it("menolak pesan kosong tanpa gambar", async () => {
    const conversation = await service.create(user, {});
    await expect(service.sendMessage(conversation.id, user, {}, () => {})).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("menghapus gambar yang tersimpan bila ML gagal", async () => {
    const conversation = await service.create(user, {});
    predictMock.mockRejectedValueOnce(new Error("ML mati"));

    await expect(
      service.sendMessage(
        conversation.id,
        user,
        { image: { buffer: image, originalname: "daun.png", mimetype: "image/png" } },
        () => {},
      ),
    ).rejects.toBeDefined();
    expect(deleteFileMock).toHaveBeenCalledWith("uploads/2000/01/dummy.jpg");
  });

  it("menolak percakapan milik pengguna lain sebelum memanggil AI", async () => {
    const conversation = await service.create(user, {});
    await expect(
      service.sendMessage(conversation.id, other, { content: "Halo" }, () => {}),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(streamChatMock).not.toHaveBeenCalled();
  });
});
