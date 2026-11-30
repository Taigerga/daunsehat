import { HttpException } from "@nestjs/common";

/**
 * Error domain dengan kode stabil yang dikonsumsi frontend.
 */
export class AppException extends HttpException {
  constructor(
    status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super({ code, message, details }, status);
  }
}
