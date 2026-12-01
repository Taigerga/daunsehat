import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import OpenAI from "openai";
import { AppException } from "../../common/exceptions/app.exception.js";
import type { AuthUser } from "../../common/types.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { buildSystemPrompt } from "./prompt.builder.js";
import type { SseEvent } from "./sse.util.js";

export type ChatMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

export type StreamChatOptions = {
  analysisId?: string;
  model?: string;
  maxTokens?: number;
  signal?: AbortSignal;
};

const AI_UNAVAILABLE = {
  code: "AI_UNAVAILABLE",
  message:
    "Layanan AI sedang tidak tersedia. Hasil prediksi model tetap tersimpan dan Anda dapat mencoba lagi nanti.",
} as const;

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly openai: OpenAI,
  ) {}

  async *streamChat(
    messages: ChatMessage[],
    options: StreamChatOptions = {},
  ): AsyncIterable<string> {
    const setting = await this.getSetting();
    const model = options.model ?? this.config.get<string>("NINEROUTER_MODEL") ?? setting.model;
    const maxTokens = options.maxTokens ?? setting.maxTokens ?? 1200;

    const trimmed = messages.slice(-20);
    const systemPrompt = buildSystemPrompt(setting);

    let stream: AsyncIterable<{ choices?: Array<{ delta?: { content?: string | null } }> }>;
    try {
      stream = await this.createStream(
        {
          model,
          max_tokens: maxTokens,
          stream: true,
          messages: [
            { role: "system", content: systemPrompt },
            ...trimmed.map((message) => ({ role: message.role, content: message.content })),
          ],
        },
        options.signal,
      );
    } catch (error) {
      this.logger.warn(`AI stream gagal dimulai: ${this.errorName(error)}`);
      throw new AppException(503, AI_UNAVAILABLE.code, AI_UNAVAILABLE.message);
    }

    try {
      for await (const chunk of stream) {
        const text = chunk.choices?.[0]?.delta?.content ?? "";
        if (text.length > 0) {
          yield text;
        }
      }
    } catch (error) {
      this.logger.warn(`AI stream terputus: ${this.errorName(error)}`);
      throw new AppException(503, AI_UNAVAILABLE.code, AI_UNAVAILABLE.message);
    }
  }

  async explainAnalysis(
    analysisId: string,
    user: AuthUser,
    onEvent: (event: SseEvent) => void,
  ): Promise<void> {
    const analysis = await this.prisma.analysis.findFirst({
      where: user.role === "ADMIN" ? { id: analysisId } : { id: analysisId, userId: user.id },
      include: {
        disease: {
          include: {
            plant: { select: { nameId: true } },
          },
        },
        modelVersion: { select: { version: true } },
      },
    });

    if (!analysis) {
      throw new AppException(404, "NOT_FOUND", "Analisis tidak ditemukan.");
    }

    const setting = await this.getSetting();
    const model = this.config.get<string>("NINEROUTER_MODEL") ?? setting.model;

    if (analysis.aiExplanation) {
      onEvent({
        event: "meta",
        data: { analysisId, model, cached: true },
      });
      onEvent({ event: "done", data: { text: analysis.aiExplanation, cached: true } });
      return;
    }

    onEvent({ event: "meta", data: { analysisId, model, cached: false } });

    const disease = analysis.disease;
    const top3 = analysis.top3Json as Array<{
      classIndex: number;
      className: string;
      probability: number;
    }>;

    const userPrompt = [
      "Jelaskan hasil analisis daun berikut dalam bahasa Indonesia yang sederhana.",
      `Tanaman: ${disease?.plant.nameId ?? "-"}`,
      `Kondisi: ${disease?.nameId ?? "Tidak yakin (abstain)"}`,
      `Top-3 prediksi: ${top3
        .map((item) => `${item.className} (${Math.round(item.probability * 100)}%)`)
        .join(", ")}`,
      `Status abstain: ${analysis.abstained ? "YA" : "TIDAK"}`,
      `Versi model: ${analysis.modelVersion.version}`,
      "Pengetahuan penyakit dari katalog:",
      `Deskripsi: ${disease?.description ?? "-"}`,
      `Gejala: ${disease?.symptoms ?? "-"}`,
      `Penyebab: ${disease?.causes ?? "-"}`,
      `Pencegahan: ${disease?.prevention ?? "-"}`,
      `Penanganan: ${disease?.treatment ?? "-"}`,
      "Berikan: ringkasan hasil, arti tingkat keyakinan, apa yang bisa dilakukan petani sekarang, kapan harus konsultasi ahli, dan disclaimer singkat.",
    ].join("\n");

    let fullText = "";
    try {
      for await (const chunk of this.streamChat(
        [{ role: "user", content: userPrompt }],
        { analysisId, model, maxTokens: setting.maxTokens },
      )) {
        fullText += chunk;
        onEvent({ event: "delta", data: { text: chunk } });
      }

      await this.prisma.analysis.update({
        where: { id: analysisId },
        data: {
          aiExplanation: fullText,
          aiExplainedAt: new Date(),
        },
      });

      onEvent({ event: "done", data: { text: fullText, cached: false } });
    } catch (error) {
      const appError =
        error instanceof AppException
          ? error
          : new AppException(503, AI_UNAVAILABLE.code, AI_UNAVAILABLE.message);

      onEvent({
        event: "error",
        data: { code: appError.code, message: appError.message },
      });
    }
  }

  private async getSetting() {
    return this.prisma.aiSetting.findUniqueOrThrow({ where: { key: "default" } });
  }

  private async createStream(
    body: OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming,
    signal?: AbortSignal,
  ) {
    try {
      return await this.openai.chat.completions.create(body, { timeout: 30_000, signal });
    } catch (error) {
      if (!this.isConnectionError(error)) {
        throw error;
      }
      this.logger.warn(`AI koneksi gagal, mencoba ulang sekali: ${this.errorName(error)}`);
      return this.openai.chat.completions.create(body, { timeout: 30_000, signal });
    }
  }

  private isConnectionError(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return false;
    }
    const code = (error as { code?: string }).code ?? "";
    return (
      error instanceof OpenAI.APIConnectionError ||
      error instanceof TypeError ||
      ["ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN"].includes(code)
    );
  }

  private errorName(error: unknown): string {
    if (error instanceof Error) {
      return error.name;
    }
    return "UnknownError";
  }
}
