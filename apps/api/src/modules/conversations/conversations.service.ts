import { Injectable, Logger } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception.js";
import type { AuthUser } from "../../common/types.js";
import { Prisma } from "../../generated/prisma/client.js";
import { formatAnalysisContext, type AnalysisForContext } from "../ai/analysis-context.js";
import { AiService, type ChatMessage } from "../ai/ai.service.js";
import type { SseEvent } from "../ai/sse.util.js";
import {
  ANALYSIS_INCLUDE,
  AnalysesService,
  type AnalysisDto,
  type StoredAnalysis,
  type UploadInput,
} from "../analyses/analyses.service.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { CreateConversationDto } from "./dto/create-conversation.dto.js";
import type { UpdateConversationDto } from "./dto/update-conversation.dto.js";

export type ConversationDto = {
  id: string;
  title: string;
  analysisId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ConversationDetailDto = ConversationDto & { messages: MessageDto[] };

export type MessageDto = {
  id: string;
  conversationId: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  analysis: AnalysisDto | null;
  createdAt: string;
};

export type SendMessageInput = {
  content?: string;
  image?: UploadInput;
};

const CONTEXT_DISEASE_SELECT = {
  id: true,
  classIndex: true,
  className: true,
  nameId: true,
  isHealthy: true,
  severity: true,
  description: true,
  symptoms: true,
  causes: true,
  prevention: true,
  treatment: true,
  plant: { select: { id: true, slug: true, nameId: true, nameEn: true } },
} as const;

const CONTEXT_ANALYSIS_INCLUDE = {
  disease: { select: CONTEXT_DISEASE_SELECT },
  modelVersion: { select: { version: true } },
} as const;

const MESSAGE_INCLUDE = { analysis: { include: ANALYSIS_INCLUDE } } as const;
type StoredMessage = Prisma.MessageGetPayload<{ include: typeof MESSAGE_INCLUDE }>;
type MessageLike = {
  id: string;
  conversationId: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  createdAt: Date;
  analysis: StoredAnalysis | null;
};

const CHAT_LIMIT = 15;
const CHAT_WINDOW_MS = 60_000;
const AI_UNAVAILABLE = {
  code: "AI_UNAVAILABLE",
  message:
    "Layanan AI sedang tidak tersedia. Pesan Anda dan hasil analisis tetap tersimpan; silakan coba lagi.",
} as const;

@Injectable()
export class ConversationsService {
  private readonly logger = new Logger(ConversationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly analyses: AnalysesService,
    private readonly ai: AiService,
  ) {}

  async create(user: AuthUser, dto: CreateConversationDto): Promise<ConversationDto> {
    if (dto.analysisId) {
      const origin = await this.prisma.analysis.findFirst({
        where: { id: dto.analysisId, userId: user.id },
        select: { id: true },
      });
      if (!origin) {
        throw new AppException(404, "NOT_FOUND", "Analisis asal tidak ditemukan.");
      }
    }

    const conversation = await this.prisma.conversation.create({
      data: {
        userId: user.id,
        title: dto.title?.trim() || (dto.analysisId ? "Analisis daun" : "Percakapan baru"),
        analysisId: dto.analysisId ?? null,
      },
    });

    return this.toConversationDto(conversation);
  }

  async list(user: AuthUser): Promise<ConversationDto[]> {
    const conversations = await this.prisma.conversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
    });
    return conversations.map((conversation) => this.toConversationDto(conversation));
  }

  async getById(id: string, user: AuthUser): Promise<ConversationDetailDto> {
    const conversation = await this.findAccessible(id, user);
    return {
      ...this.toConversationDto(conversation),
      messages: conversation.messages.map((message) => this.toMessageDto(message)),
    };
  }

  async update(id: string, user: AuthUser, dto: UpdateConversationDto): Promise<ConversationDto> {
    await this.findAccessible(id, user);

    const title = dto.title?.trim();
    if (title !== undefined && title.length === 0) {
      throw new AppException(400, "VALIDATION_ERROR", "Judul percakapan tidak boleh kosong.");
    }

    const conversation = await this.prisma.conversation.update({
      where: { id },
      data: title === undefined ? {} : { title },
    });
    return this.toConversationDto(conversation);
  }

  async remove(id: string, user: AuthUser): Promise<void> {
    await this.findAccessible(id, user);
    await this.prisma.conversation.delete({ where: { id } });
  }

  async sendMessage(
    id: string,
    user: AuthUser,
    input: SendMessageInput,
    onEvent: (event: SseEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    await this.assertQuota(user.id);
    const conversation = await this.findAccessible(id, user);

    const hasImage = Boolean(input.image?.buffer?.length);
    const text = input.content?.trim() ?? "";
    if (!hasImage && text.length === 0) {
      throw new AppException(
        400,
        "VALIDATION_ERROR",
        "Kirim pesan teks atau unggah gambar daun terlebih dahulu.",
      );
    }

    let currentAnalysis: StoredAnalysis | null = null;
    if (input.image) {
      const dto = await this.analyses.create(user.id, input.image);
      currentAnalysis = await this.prisma.analysis.findUniqueOrThrow({
        where: { id: dto.id },
        include: CONTEXT_ANALYSIS_INCLUDE,
      }) as unknown as StoredAnalysis;
    }

    const originAnalysis =
      conversation.analysisId && conversation.analysisId !== currentAnalysis?.id
        ? (await this.prisma.analysis.findUnique({
            where: { id: conversation.analysisId },
            include: CONTEXT_ANALYSIS_INCLUDE,
          })) as unknown as StoredAnalysis | null
        : null;

    const userMessage = await this.prisma.message.create({
      data: {
        conversationId: id,
        role: "USER",
        content: text || "Tolong analisis gambar daun ini.",
        analysisId: currentAnalysis?.id ?? null,
      },
    });

    onEvent({
      event: "meta",
      data: {
        conversationId: id,
        analysisId: currentAnalysis?.id,
        analysis: currentAnalysis ? this.analyses.toDto(currentAnalysis) : undefined,
        model: currentAnalysis?.modelVersion.version,
        userMessage: this.toMessageDto({
          ...userMessage,
          analysis: currentAnalysis,
        }),
      },
    });

    const history = await this.prisma.message.findMany({
      where: { conversationId: id, role: { in: ["USER", "ASSISTANT"] } },
      orderBy: { createdAt: "desc" },
      take: 19,
    });
    const messages: ChatMessage[] = [
      ...history
        .filter((message) => message.id !== userMessage.id)
        .reverse()
        .map((message) => ({
          role: message.role === "ASSISTANT" ? ("assistant" as const) : ("user" as const),
          content: message.content,
        })),
      { role: "user", content: text || "Jelaskan hasil analisis gambar daun saya." },
    ];

    const context = [originAnalysis, currentAnalysis]
      .filter((analysis): analysis is StoredAnalysis => Boolean(analysis))
      .map((analysis) => formatAnalysisContext(analysis as AnalysisForContext))
      .join("\n\n");

    let fullText = "";
    try {
      for await (const chunk of this.ai.streamChat(messages, {
        analysisId: currentAnalysis?.id ?? conversation.analysisId ?? undefined,
        context,
        signal,
      })) {
        if (signal?.aborted) {
          break;
        }
        fullText += chunk;
        onEvent({ event: "delta", data: { text: chunk } });
      }

      const assistant = await this.prisma.message.create({
        data: { conversationId: id, role: "ASSISTANT", content: fullText },
      });
      onEvent({
        event: "done",
        data: {
          text: fullText,
          message: this.toMessageDto({ ...assistant, analysis: null }),
        },
      });
    } catch (error) {
      const appError =
        error instanceof AppException
          ? error
          : new AppException(503, AI_UNAVAILABLE.code, AI_UNAVAILABLE.message);

      if (signal?.aborted) {
        return;
      }

      const assistant = await this.prisma.message.create({
        data: { conversationId: id, role: "ASSISTANT", content: fullText },
      });
      await this.prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: "CHAT_AI_FAILED",
          entity: "Message",
          entityId: assistant.id,
          metaJson: {
            error: true,
            code: appError.code,
            message: appError.message,
            conversationId: id,
          } as Prisma.InputJsonValue,
        },
      });
      onEvent({
        event: "error",
        data: { code: appError.code, message: appError.message },
      });
      this.logger.warn(`Chat AI gagal pada percakapan ${id}: ${appError.code}`);
    }
  }

  private async findAccessible(id: string, user: AuthUser) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id, userId: user.id },
      include: { messages: { include: MESSAGE_INCLUDE, orderBy: { createdAt: "asc" } } },
    });

    if (!conversation) {
      throw new AppException(404, "NOT_FOUND", "Percakapan tidak ditemukan.");
    }

    return conversation;
  }

  private async assertQuota(userId: string): Promise<void> {
    const start = new Date(Date.now() - CHAT_WINDOW_MS);
    const used = await this.prisma.message.count({
      where: {
        role: "USER",
        createdAt: { gte: start },
        conversation: { userId },
      },
    });

    if (used >= CHAT_LIMIT) {
      throw new AppException(
        429,
        "CHAT_QUOTA_EXCEEDED",
        "Terlalu banyak pesan. Tunggu sebentar sebelum mengirim lagi.",
      );
    }
  }

  private toConversationDto(conversation: {
    id: string;
    title: string;
    analysisId: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): ConversationDto {
    return {
      id: conversation.id,
      title: conversation.title,
      analysisId: conversation.analysisId,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    };
  }

  private toMessageDto(message: MessageLike): MessageDto {
    return {
      id: message.id,
      conversationId: message.conversationId,
      role: message.role,
      content: message.content,
      analysis: message.analysis ? this.analyses.toDto(message.analysis) : null,
      createdAt: message.createdAt.toISOString(),
    };
  }
}
