import type { Response } from "express";
import type { AnalysisDto } from "../analyses/analyses.service.js";
import type { MessageDto } from "../conversations/conversations.service.js";

export type SseEvent =
  | {
      event: "meta";
      data: {
        analysisId?: string;
        model?: string;
        analysis?: AnalysisDto;
        cached?: boolean;
        conversationId?: string;
        userMessage?: MessageDto;
        assistantMessageId?: string;
      };
    }
  | { event: "delta"; data: { text: string } }
  | {
      event: "done";
      data: { text?: string; cached?: boolean; message?: MessageDto };
    }
  | { event: "error"; data: { code: string; message: string } };

export type SseWriter = {
  write: (event: SseEvent) => void;
  close: () => void;
};

/**
 * SSE untuk request POST memakai response Express secara manual.
 * Header hanya dikirim pada event pertama supaya error sebelum stream
 * dimulai masih bisa dijawab sebagai JSON envelope oleh exception filter.
 */
export function createSseWriter(response: Response): SseWriter {
  let started = false;

  const ensureStarted = (): void => {
    if (started) {
      return;
    }
    started = true;
    response.status(200);
    response.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    response.setHeader("Cache-Control", "no-cache, no-transform");
    response.setHeader("Connection", "keep-alive");
    response.setHeader("X-Accel-Buffering", "no");
    response.flushHeaders();
  };

  return {
    write: (event: SseEvent) => {
      ensureStarted();
      response.write(`event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`);
    },
    close: () => {
      if (started) {
        response.end();
      }
    },
  };
}

export function formatSseEvent(event: SseEvent): string {
  return `event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`;
}
