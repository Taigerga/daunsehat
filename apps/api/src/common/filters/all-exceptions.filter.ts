import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Response } from "express";
import { MulterError } from "multer";
import { Prisma } from "../../generated/prisma/client.js";
import { ImageValidationError } from "../../storage/image.util.js";

type ErrorBody = {
  code?: string;
  message?: string | string[];
  details?: unknown;
};

const STATUS_CODES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: "VALIDATION_ERROR",
  [HttpStatus.UNAUTHORIZED]: "UNAUTHORIZED",
  [HttpStatus.FORBIDDEN]: "FORBIDDEN",
  [HttpStatus.NOT_FOUND]: "NOT_FOUND",
  [HttpStatus.CONFLICT]: "CONFLICT",
  [HttpStatus.PAYLOAD_TOO_LARGE]: "FILE_TOO_LARGE",
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: "UNSUPPORTED_IMAGE",
  [HttpStatus.TOO_MANY_REQUESTS]: "RATE_LIMITED",
  [HttpStatus.INTERNAL_SERVER_ERROR]: "INTERNAL_ERROR",
};

const STATUS_MESSAGES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: "Data yang dikirim tidak valid.",
  [HttpStatus.UNAUTHORIZED]: "Anda perlu masuk terlebih dahulu.",
  [HttpStatus.FORBIDDEN]: "Anda tidak memiliki akses ke aksi ini.",
  [HttpStatus.NOT_FOUND]: "Data yang diminta tidak ditemukan.",
  [HttpStatus.CONFLICT]: "Terjadi konflik data. Coba muat ulang lalu ulangi.",
  [HttpStatus.PAYLOAD_TOO_LARGE]: "Berkas yang diunggah terlalu besar.",
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: "Format gambar tidak didukung. Gunakan JPG, PNG, atau WEBP.",
  [HttpStatus.TOO_MANY_REQUESTS]: "Terlalu banyak permintaan. Coba lagi sebentar lagi.",
  [HttpStatus.INTERNAL_SERVER_ERROR]: "Terjadi kesalahan pada server.",
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (response.headersSent) {
      // Stream SSE sudah terkirim; tidak boleh menulis JSON lagi.
      response.end();
      return;
    }

    const { status, code, message, details } = this.describe(exception);

    if (status >= 500) {
      this.logger.error(
        `(${code}) ${message}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      success: false,
      error: {
        code,
        message,
        ...(details === undefined ? {} : { details }),
      },
    });
  }

  private describe(exception: unknown): {
    status: number;
    code: string;
    message: string;
    details?: unknown;
  } {
    if (exception instanceof MulterError && exception.code === "LIMIT_FILE_SIZE") {
      return {
        status: HttpStatus.PAYLOAD_TOO_LARGE,
        code: "FILE_TOO_LARGE",
        message: "Ukuran gambar melebihi 8 MB.",
      };
    }

    if (exception instanceof ImageValidationError) {
      return {
        status:
          exception.code === "IMAGE_TOO_LARGE"
            ? HttpStatus.PAYLOAD_TOO_LARGE
            : HttpStatus.UNSUPPORTED_MEDIA_TYPE,
        code: exception.code,
        message: exception.message,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === "P2002") {
        return {
          status: HttpStatus.CONFLICT,
          code: "CONFLICT",
          message: "Data dengan nilai unik tersebut sudah ada.",
        };
      }
      if (exception.code === "P2025") {
        return {
          status: HttpStatus.NOT_FOUND,
          code: "NOT_FOUND",
          message: STATUS_MESSAGES[HttpStatus.NOT_FOUND] ?? "Data tidak ditemukan.",
        };
      }
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const fallbackCode = STATUS_CODES[status] ?? "INTERNAL_ERROR";
      const fallbackMessage = STATUS_MESSAGES[status] ?? "Terjadi kesalahan pada server.";

      if (typeof body === "string") {
        return { status, code: fallbackCode, message: body };
      }

      const parsed = (body ?? {}) as ErrorBody;

      if (Array.isArray(parsed.message)) {
        return {
          status,
          code: parsed.code ?? fallbackCode,
          message: fallbackMessage,
          details: parsed.message,
        };
      }

      return {
        status,
        code: parsed.code ?? fallbackCode,
        message:
          status === HttpStatus.TOO_MANY_REQUESTS
            ? fallbackMessage
            : (parsed.message ?? fallbackMessage),
        ...(parsed.details === undefined ? {} : { details: parsed.details }),
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: "INTERNAL_ERROR",
      message: STATUS_MESSAGES[HttpStatus.INTERNAL_SERVER_ERROR] ?? "Terjadi kesalahan pada server.",
    };
  }
}
