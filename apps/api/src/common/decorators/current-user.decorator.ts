import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { AuthUser } from "../types.js";

/**
 * Mengambil user yang sudah diverifikasi JwtAuthGuard dari request.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => {
    const request = context.switchToHttp().getRequest<{ user: AuthUser }>();
    return request.user;
  },
);
