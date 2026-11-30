import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { AppException } from "../../common/exceptions/app.exception.js";
import type { AuthUser } from "../../common/types.js";
import { ACCESS_COOKIE } from "./cookie.util.js";

type AccessTokenPayload = {
  sub: string;
  email: string;
  role: "USER" | "ADMIN";
  type: "access";
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      cookies?: Record<string, string>;
      user?: AuthUser;
    }>();

    const token = request.cookies?.[ACCESS_COOKIE];
    if (!token) {
      throw new AppException(401, "UNAUTHORIZED", "Anda perlu masuk terlebih dahulu.");
    }

    try {
      const payload = this.jwt.verify<AccessTokenPayload>(token, {
        secret: this.config.get<string>("JWT_ACCESS_SECRET"),
      });

      if (payload.type !== "access") {
        throw new Error("Tipe token salah.");
      }

      request.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };

      return true;
    } catch {
      throw new AppException(
        401,
        "UNAUTHORIZED",
        "Sesi Anda tidak valid atau sudah kedaluwarsa. Silakan masuk kembali.",
      );
    }
  }
}
