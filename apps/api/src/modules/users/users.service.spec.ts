import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { ConfigModule } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import argon2 from "argon2";
import sharp from "sharp";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { AppException } from "../../common/exceptions/app.exception.js";
import { PrismaModule } from "../../prisma/prisma.module.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { StorageModule } from "../../storage/storage.module.js";import { StorageService } from "../../storage/storage.service.js";
import { UsersService } from "./users.service.js";

loadEnvFile(fileURLToPath(new URL("../../../../../.env", import.meta.url)));

let storageDir: string;
let prisma: PrismaService;
let users: UsersService;
let storage: StorageService;
const createdUserIds: string[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "daunsehat-users-"));
  process.env.STORAGE_DIR = storageDir;

  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, StorageModule],
    providers: [UsersService],
  }).compile();

  prisma = moduleRef.get(PrismaService);
  users = moduleRef.get(UsersService);
  storage = moduleRef.get(StorageService);
});

afterEach(async () => {
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  createdUserIds.length = 0;
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

async function createUser(email: string, password = "rahasia123") {
  const user = await prisma.user.create({
    data: {
      name: "Nama Awal",
      email,
      passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
    },
  });
  createdUserIds.push(user.id);
  return user;
}

describe("UsersService profil", () => {
  it("memperbarui nama user", async () => {
    const user = await createUser("profil@daunsehat.test");

    const updated = await users.updateProfile(user.id, { name: "Nama Baru" });

    expect(updated.name).toBe("Nama Baru");
    const reloaded = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(reloaded.name).toBe("Nama Baru");
  });
});

describe("UsersService ganti password", () => {
  it("menolak password lama yang salah dengan 401 INVALID_PASSWORD", async () => {
    const user = await createUser("salah@daunsehat.test");

    await expect(
      users.changePassword(user.id, {
        currentPassword: "bukanpassword",
        newPassword: "passwordbaru1",
      }),
    ).rejects.toMatchObject({ code: "INVALID_PASSWORD" });
  });

  it("menyimpan password baru dan mencabut semua sesi", async () => {
    const user = await createUser("ganti@daunsehat.test");
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: "hash-aktif",
        expiresAt: new Date(Date.now() + 86_400_000),
      },
    });

    await users.changePassword(user.id, {
      currentPassword: "rahasia123",
      newPassword: "passwordbaru1",
    });

    const reloaded = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(await argon2.verify(reloaded.passwordHash, "passwordbaru1")).toBe(true);
    expect(await argon2.verify(reloaded.passwordHash, "rahasia123")).toBe(false);

    const active = await prisma.refreshToken.count({
      where: { userId: user.id, revokedAt: null },
    });
    expect(active).toBe(0);
  });
});

describe("UsersService hapus akun", () => {
  it("menghapus analisis, percakapan, file, refresh token, dan user", async () => {
    const user = await createUser("hapus@daunsehat.test");
    const model = await prisma.modelVersion.findFirstOrThrow({ where: { isActive: true } });

    const png = await sharp({
      create: { width: 32, height: 32, channels: 3, background: { r: 30, g: 120, b: 30 } },
    })
      .png()
      .toBuffer();
    const image = await storage.saveAnalysisImage(png, "daun.png");
    const heatmapPath = await storage.saveHeatmap(png);

    const analysis = await prisma.analysis.create({
      data: {
        userId: user.id,
        imagePath: image.relativePath,
        heatmapPath,
        modelVersionId: model.id,
        top3Json: [],
        probability: 0.91,
        latencyMs: 120,
      },
    });
    await prisma.conversation.create({
      data: { userId: user.id, title: "Percakapan", messages: { create: { role: "USER", content: "Halo" } } },
    });
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: "hash-hapus",
        expiresAt: new Date(Date.now() + 86_400_000),
      },
    });

    await users.deleteAccount(user.id);

    expect(await prisma.user.findUnique({ where: { id: user.id } })).toBeNull();
    expect(await prisma.analysis.findUnique({ where: { id: analysis.id } })).toBeNull();
    expect(await prisma.conversation.count({ where: { userId: user.id } })).toBe(0);
    expect(await prisma.refreshToken.count({ where: { userId: user.id } })).toBe(0);
    await expect(stat(image.absolutePath)).rejects.toBeTruthy();
    await expect(stat(storage.resolveSafe(heatmapPath))).rejects.toBeTruthy();
  });

  it("menolak ganti password dengan user yang tidak ada", async () => {
    await expect(
      users.changePassword("tidak-ada", {
        currentPassword: "apa",
        newPassword: "salahsalah",
      }),
    ).rejects.toBeInstanceOf(AppException);
  });
});
