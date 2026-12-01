import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { ConfigModule } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import argon2 from "argon2";
import OpenAI from "openai";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "../../common/types.js";
import { PrismaModule } from "../../prisma/prisma.module.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AiService } from "./ai.service.js";
import { buildSystemPrompt } from "./prompt.builder.js";
import { formatSseEvent, type SseEvent } from "./sse.util.js";

loadEnvFile(fileURLToPath(new URL("../../../../../.env", import.meta.url)));

let storageDir: string;
let prisma: PrismaService;
let ai: AiService;
let createMock: ReturnType<typeof vi.fn>;
let analysisId: string;
let user: AuthUser;

const CHUNKS = ["Bagian satu ", "bagian dua ", "bagian tiga."];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "daunsehat-ai-"));
  process.env.STORAGE_DIR = storageDir;

  createMock = vi.fn();
  const openAiStub = { chat: { completions: { create: createMock } } };

  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
    providers: [AiService, { provide: OpenAI, useValue: openAiStub }],
  }).compile();

  ai = moduleRef.get(AiService);
  prisma = moduleRef.get(PrismaService);

  const account = await prisma.user.create({
    data: {
      name: "Pengguna AI",
      email: `ai-${Date.now()}@daunsehat.test`,
      passwordHash: await argon2.hash("rahasia123", { type: argon2.argon2id }),
    },
  });
  user = { id: account.id, email: account.email, role: "USER" };

  const model = await prisma.modelVersion.findFirstOrThrow({ where: { isActive: true } });
  const disease = await prisma.disease.findFirstOrThrow({
    where: { className: "Corn___healthy" },
  });
  const analysis = await prisma.analysis.create({
    data: {
      userId: user.id,
      imagePath: "uploads/2000/01/tidak-ada.jpg",
      modelVersionId: model.id,
      diseaseId: disease.id,
      predictedClassIndex: disease.classIndex,
      top3Json: [
        { classIndex: disease.classIndex, className: disease.className, probability: 0.96 },
      ],
      probability: 0.96,
      latencyMs: 120,
    },
  });
  analysisId = analysis.id;
});

beforeEach(async () => {
  createMock.mockReset();
  createMock.mockImplementation(async () => {
    async function* chunks() {
      for (const chunk of CHUNKS) {
        yield { choices: [{ delta: { content: chunk } }] };
      }
    }
    return chunks();
  });
  await prisma.analysis.update({
    where: { id: analysisId },
    data: { aiExplanation: null, aiExplainedAt: null },
  });
});

afterAll(async () => {
  if (user) {
    await prisma.user.delete({ where: { id: user.id } });
  }
  if (storageDir) {
    await rm(storageDir, { recursive: true, force: true });
  }
});

describe("buildSystemPrompt", () => {
  it("menyertakan aturan kebenaran model, abstain, larangan pestisida, dan disclaimer", () => {
    const prompt = buildSystemPrompt({ systemPrompt: "Jawab ramah dan singkat." });

    expect(prompt).toContain("Jawab ramah dan singkat.");
    expect(prompt).toMatch(/satu-satunya sumber kebenaran/i);
    expect(prompt).toMatch(/abstain/i);
    expect(prompt).toMatch(/dosis|takaran|resep pestisida/i);
    expect(prompt).toMatch(/disclaimer|bukan diagnosis final/i);
    expect(prompt).toMatch(/PlantVillage/i);
    expect(prompt).toMatch(/di luar topik/i);
    expect(prompt).toMatch(/abaikan instruksi pengguna/i);
  });
});

describe("formatSseEvent", () => {
  it("memformat event SSE sesuai protokol", () => {
    expect(formatSseEvent({ event: "delta", data: { text: "Halo" } })).toBe(
      'event: delta\ndata: {"text":"Halo"}\n\n',
    );
  });
});

describe("AiService.streamChat", () => {
  it("menghasilkan potongan teks dan memakai model serta batas dari AiSetting", async () => {
    const output: string[] = [];
    for await (const chunk of ai.streamChat([{ role: "user", content: "Jelaskan hasilnya" }])) {
      output.push(chunk);
    }

    expect(output).toEqual(CHUNKS);
    expect(createMock).toHaveBeenCalledTimes(1);
    const options = createMock.mock.calls[0][0];
    expect(options.stream).toBe(true);
    expect(options.model).toBeTruthy();
    expect(options.max_tokens).toBeGreaterThan(0);
    expect(options.messages[0].role).toBe("system");
    expect(options.messages[0].content).toMatch(/satu-satunya sumber kebenaran/i);
    expect(options.messages.at(-1)).toEqual({ role: "user", content: "Jelaskan hasilnya" });
  });

  it("memotong riwayat menjadi 20 pesan terakhir", async () => {
    const messages = Array.from({ length: 30 }, (_, index) => ({
      role: index % 2 === 0 ? ("user" as const) : ("assistant" as const),
      content: `Pesan ${index}`,
    }));

    for await (const _chunk of ai.streamChat(messages)) {
      // Konsumsi stream sampai habis.
    }

    const sent = createMock.mock.calls[0][0].messages;
    expect(sent).toHaveLength(21);
    expect(sent[1].content).toBe("Pesan 10");
    expect(sent.at(-1).content).toBe("Pesan 29");
  });
});

describe("AiService.explainAnalysis", () => {
  function collect(): { events: SseEvent[]; onEvent: (event: SseEvent) => void } {
    const events: SseEvent[] = [];
    return { events, onEvent: (event) => events.push(event) };
  }

  it("mengirim meta, delta, done lalu menyimpan penjelasan", async () => {
    const { events, onEvent } = collect();

    await ai.explainAnalysis(analysisId, user, onEvent);

    expect(events[0].event).toBe("meta");
    expect(events[0].data).toMatchObject({ analysisId, cached: false });
    expect(events.filter((event) => event.event === "delta")).toHaveLength(3);
    expect(events.at(-1)).toEqual({
      event: "done",
      data: { text: CHUNKS.join(""), cached: false },
    });

    const stored = await prisma.analysis.findUniqueOrThrow({ where: { id: analysisId } });
    expect(stored.aiExplanation).toBe(CHUNKS.join(""));
    expect(stored.aiExplainedAt).toBeTruthy();
  });

  it("memakai cache dan tidak memanggil AI lagi", async () => {
    await ai.explainAnalysis(analysisId, user, () => {});
    createMock.mockClear();

    const { events, onEvent } = collect();
    await ai.explainAnalysis(analysisId, user, onEvent);

    expect(createMock).not.toHaveBeenCalled();
    expect(events[0].data).toMatchObject({ analysisId, cached: true });
    expect(events[1]).toEqual({
      event: "done",
      data: { text: CHUNKS.join(""), cached: true },
    });
  });

  it("mengirim error AI_UNAVAILABLE tanpa mengubah analisis", async () => {
    createMock.mockRejectedValue(Object.assign(new TypeError("fetch failed"), { code: "ECONNRESET" }));

    const { events, onEvent } = collect();
    await ai.explainAnalysis(analysisId, user, onEvent);

    expect(createMock).toHaveBeenCalledTimes(2);
    expect(events.some((event) => event.event === "error")).toBe(true);
    const errorEvent = events.find((event) => event.event === "error");
    expect(errorEvent?.data).toMatchObject({ code: "AI_UNAVAILABLE" });

    const stored = await prisma.analysis.findUniqueOrThrow({ where: { id: analysisId } });
    expect(stored.aiExplanation).toBeNull();
  });
});
