import { Injectable, Logger } from "@nestjs/common";
import argon2 from "argon2";
import { AppException } from "../../common/exceptions/app.exception.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { StorageService } from "../../storage/storage.service.js";
import type { SafeUser } from "../auth/auth.service.js";
import type { ChangePasswordDto } from "./dto/change-password.dto.js";
import type { UpdateProfileDto } from "./dto/update-profile.dto.js";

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
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<SafeUser> {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: { name: dto.name },
        select: SAFE_USER_SELECT,
      });
    } catch (error) {
      this.throwIfNotFound(error);
      throw error;
    }
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    if (dto.newPassword.length < 8) {
      throw new AppException(
        400,
        "VALIDATION_ERROR",
        "Password baru minimal 8 karakter.",
      );
    }
    if (dto.newPassword === dto.currentPassword) {
      throw new AppException(
        400,
        "VALIDATION_ERROR",
        "Password baru harus berbeda dengan password lama.",
      );
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppException(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
    }

    const valid = await argon2.verify(user.passwordHash, dto.currentPassword).catch(() => false);
    if (!valid) {
      throw new AppException(401, "INVALID_PASSWORD", "Password lama tidak sesuai.");
    }

    const passwordHash = await argon2.hash(dto.newPassword, ARGON_OPTIONS);

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      // Semua sesi lama dicabut agar perangkat lain tidak tetap masuk.
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  async deleteAccount(userId: string): Promise<void> {
    const analyses = await this.prisma.analysis.findMany({
      where: { userId },
      select: { imagePath: true, heatmapPath: true },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppException(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
    }

    // Cascade di schema menghapus analisis, percakapan, pesan, dan refresh token.
    await this.prisma.user.delete({ where: { id: userId } });

    for (const analysis of analyses) {
      await this.safeDeleteFile(analysis.imagePath);
      if (analysis.heatmapPath) {
        await this.safeDeleteFile(analysis.heatmapPath);
      }
    }
  }

  private async safeDeleteFile(relativePath: string): Promise<void> {
    try {
      await this.storage.deleteFile(relativePath);
    } catch (error) {
      // File mungkin sudah tidak ada; penghapusan akun tetap berhasil.
      this.logger.warn(`Gagal menghapus berkas ${relativePath}: ${String(error)}`);
    }
  }

  private throwIfNotFound(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new AppException(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
    }
  }
}
