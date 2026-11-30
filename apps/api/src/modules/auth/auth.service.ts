import { createHmac, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import argon2 from "argon2";
import { AppException } from "../../common/exceptions/app.exception.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { Role } from "../../generated/prisma/enums.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { LoginDto } from "./dto/login.dto.js";
import type { RegisterDto } from "./dto/register.dto.js";

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

type IssuedTokens = {
  accessToken: string;
  refreshToken: string;
};

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
} as const;

const ARGON_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(
    dto: RegisterDto,
    userAgent?: string,
  ): Promise<{ user: SafeUser; tokens: IssuedTokens }> {
    const passwordHash = await argon2.hash(dto.password, ARGON_OPTIONS);

    let user: SafeUser;
    try {
      user = await this.prisma.user.create({
        data: { name: dto.name, email: dto.email, passwordHash, role: "USER" },
        select: SAFE_USER_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new AppException(409, "EMAIL_TAKEN", "Email sudah terdaftar. Silakan masuk.");
      }
      throw error;
    }

    const tokens = await this.issueTokens(user, userAgent);
    return { user, tokens };
  }

  async login(
    dto: LoginDto,
    userAgent?: string,
  ): Promise<{ user: SafeUser; tokens: IssuedTokens }> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    const passwordValid = user
      ? await argon2.verify(user.passwordHash, dto.password).catch(() => false)
      : false;

    if (!user || !passwordValid) {
      throw new AppException(
        401,
        "INVALID_CREDENTIALS",
        "Email atau password salah. Periksa kembali lalu coba lagi.",
      );
    }

    if (!user.isActive) {
      throw new AppException(
        403,
        "ACCOUNT_DISABLED",
        "Akun Anda dinonaktifkan. Hubungi admin DaunSehat.",
      );
    }

    const safeUser: SafeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    const tokens = await this.issueTokens(safeUser, userAgent);

    return { user: safeUser, tokens };
  }

  async refresh(
    rawToken: string | undefined,
    userAgent?: string,
  ): Promise<{ user: SafeUser; tokens: IssuedTokens }> {
    if (!rawToken) {
      throw new AppException(
        401,
        "INVALID_REFRESH",
        "Sesi tidak ditemukan. Silakan masuk kembali.",
      );
    }

    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashToken(rawToken) },
      include: {
        user: {
          select: { ...SAFE_USER_SELECT, isActive: true },
        },
      },
    });

    if (!record) {
      throw new AppException(401, "INVALID_REFRESH", "Sesi tidak valid. Silakan masuk kembali.");
    }

    if (record.revokedAt) {
      await this.revokeAll(record.userId);
      throw new AppException(
        401,
        "TOKEN_REVOKED",
        "Sesi sudah tidak berlaku. Silakan masuk kembali.",
      );
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      throw new AppException(
        401,
        "TOKEN_EXPIRED",
        "Sesi Anda sudah kedaluwarsa. Silakan masuk kembali.",
      );
    }

    if (!record.user.isActive) {
      throw new AppException(
        403,
        "ACCOUNT_DISABLED",
        "Akun Anda dinonaktifkan. Hubungi admin DaunSehat.",
      );
    }

    const nextRefreshToken = randomBytes(64).toString("hex");
    const expiresAt = this.nextRefreshExpiry();
    const refreshTokenHash = this.hashToken(nextRefreshToken);
    const trimmedUserAgent = userAgent?.slice(0, 255);

    const rotated = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.refreshToken.updateMany({
        where: { id: record.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      if (claimed.count === 0) {
        return false;
      }

      await tx.refreshToken.create({
        data: {
          userId: record.userId,
          tokenHash: refreshTokenHash,
          expiresAt,
          userAgent: trimmedUserAgent,
        },
      });

      return true;
    });

    if (!rotated) {
      // Dua request memakai token yang sama: anggap replay, cabut seluruh sesi.
      await this.revokeAll(record.userId);
      throw new AppException(
        401,
        "TOKEN_REVOKED",
        "Sesi sudah tidak berlaku. Silakan masuk kembali.",
      );
    }

    const safeUser: SafeUser = {
      id: record.user.id,
      name: record.user.name,
      email: record.user.email,
      role: record.user.role,
    };
    const accessToken = await this.signAccessToken(safeUser);

    return { user: safeUser, tokens: { accessToken, refreshToken: nextRefreshToken } };
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) {
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async me(userId: string): Promise<SafeUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { ...SAFE_USER_SELECT, isActive: true },
    });

    if (!user) {
      throw new AppException(401, "UNAUTHORIZED", "Sesi tidak valid. Silakan masuk kembali.");
    }
    if (!user.isActive) {
      throw new AppException(403, "ACCOUNT_DISABLED", "Akun Anda dinonaktifkan.");
    }

    const { isActive: _isActive, ...safeUser } = user;
    return safeUser;
  }

  private async issueTokens(user: SafeUser, userAgent?: string): Promise<IssuedTokens> {
    const accessToken = await this.signAccessToken(user);
    const refreshToken = randomBytes(64).toString("hex");

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: this.nextRefreshExpiry(),
        userAgent: userAgent?.slice(0, 255),
      },
    });

    return { accessToken, refreshToken };
  }

  private signAccessToken(user: SafeUser): Promise<string> {
    return this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      type: "access",
    });
  }

  private hashToken(token: string): string {
    const secret = this.config.get<string>("JWT_REFRESH_SECRET") ?? "";
    return createHmac("sha256", secret).update(token).digest("hex");
  }

  private nextRefreshExpiry(): Date {
    const days = Number(this.config.get<string>("REFRESH_TOKEN_TTL_DAYS") ?? 30);
    const safeDays = Number.isFinite(days) && days > 0 ? days : 30;
    return new Date(Date.now() + safeDays * 24 * 60 * 60 * 1000);
  }

  private async revokeAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
