import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import argon2 from "argon2";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import type { Prisma, PrismaClient } from "../src/generated/prisma/client.js";
import { catalog } from "./catalog.js";

const prismaDir = fileURLToPath(new URL(".", import.meta.url));
const repoRoot = resolve(prismaDir, "../../..");

loadEnv({ path: join(repoRoot, ".env") });

const modelRoot = process.env.ML_MODEL_ROOT ?? join(repoRoot, "ml-service");
const modelVersion = process.env.ML_MODEL_VERSION ?? "resnet50-plantvillage-v1";

type CalibrationFile = { temperature: number; confidence_threshold: number };
type MetricsFile = Record<string, number>;

async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

/**
 * Mengisi database dengan katalog tanaman/penyakit, model aktif, pengaturan AI,
 * dan akun admin. Aman dijalankan berulang kali (upsert, bukan insert).
 */
export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  const activeDir = join(modelRoot, "model", "active");
  const [classNames, calibration, metrics] = await Promise.all([
    readJson<string[]>(join(activeDir, "class_names.json")),
    readJson<CalibrationFile>(join(activeDir, "calibration.json")),
    readJson<MetricsFile>(join(activeDir, "metrics.json")),
  ]);

  const catalogDiseases = catalog.flatMap((plant) => plant.diseases);
  if (classNames.length !== catalogDiseases.length) {
    throw new Error(
      `Jumlah kelas model (${classNames.length}) tidak sama dengan katalog (${catalogDiseases.length}).`,
    );
  }
  for (const disease of catalogDiseases) {
    if (classNames[disease.classIndex] !== disease.className) {
      throw new Error(
        `classIndex ${disease.classIndex} tidak cocok: model="${classNames[disease.classIndex]}", katalog="${disease.className}".`,
      );
    }
  }

  for (const plant of catalog) {
    const row = await prisma.plant.upsert({
      where: { slug: plant.slug },
      create: {
        slug: plant.slug,
        nameEn: plant.nameEn,
        nameId: plant.nameId,
        description: plant.description,
      },
      update: {
        nameEn: plant.nameEn,
        nameId: plant.nameId,
        description: plant.description,
      },
    });

    for (const disease of plant.diseases) {
      const data = {
        className: disease.className,
        plantId: row.id,
        isHealthy: disease.isHealthy,
        nameId: disease.nameId,
        description: disease.description,
        symptoms: disease.symptoms,
        causes: disease.causes,
        prevention: disease.prevention,
        treatment: disease.treatment,
        severity: disease.severity,
      };
      await prisma.disease.upsert({
        where: { classIndex: disease.classIndex },
        create: { classIndex: disease.classIndex, ...data },
        update: data,
      });
    }
  }

  await prisma.modelVersion.updateMany({
    where: { isActive: true, version: { not: modelVersion } },
    data: { isActive: false },
  });

  await prisma.modelVersion.upsert({
    where: { version: modelVersion },
    create: {
      version: modelVersion,
      filePath: "model/active/plantvillage_resnet50.pt",
      classNamesJson: classNames as unknown as Prisma.InputJsonValue,
      temperature: calibration.temperature,
      threshold: calibration.confidence_threshold,
      numClasses: classNames.length,
      isActive: true,
      activatedAt: new Date(),
      metricsJson: metrics as unknown as Prisma.InputJsonValue,
      note: "Model awal dari PlantVillage (ResNet50).",
    },
    update: {
      classNamesJson: classNames as unknown as Prisma.InputJsonValue,
      temperature: calibration.temperature,
      threshold: calibration.confidence_threshold,
      numClasses: classNames.length,
      isActive: true,
      metricsJson: metrics as unknown as Prisma.InputJsonValue,
    },
  });

  const defaultPrompt = [
    "Anda adalah asisten pertanian DaunSehat yang membantu petani Indonesia.",
    "Gunakan bahasa Indonesia yang sederhana dan praktis.",
    "Jika pesan berisi hasil analisis gambar, jelaskan hasil itu apa adanya: sebutkan tingkat keyakinan model,",
    "kemungkinan alternatif, dan langkah yang bisa dilakukan pengguna.",
    "Jangan pernah mengubah atau mengarang diagnosis berbeda dari hasil model.",
    "Jika model abstain (keyakinan rendah), sarankan foto ulang dengan pencahayaan dan latar lebih jelas.",
    "Sarankan konsultasi ke penyuluh pertanian untuk keputusan penanganan skala luas.",
  ].join(" ");

  await prisma.aiSetting.upsert({
    where: { key: "default" },
    create: {
      key: "default",
      model: process.env.NINEROUTER_MODEL ?? "gpt-4o-mini",
      systemPrompt: defaultPrompt,
      maxTokens: 1200,
      dailyQuota: 50,
      analysisDailyQuota: 20,
    },
    update: {},
  });

  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@daunsehat.local";
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error("ADMIN_PASSWORD wajib diisi di .env untuk membuat akun admin.");
  }
  const passwordHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
  await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      name: "Administrator DaunSehat",
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
    },
    update: { role: "ADMIN", passwordHash },
  });
}

const isMain =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const { PrismaClient } = await import("../src/generated/prisma/client.js");
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL wajib diisi di .env.");
  }
  const prisma = new PrismaClient({ adapter: new PrismaMariaDb(url) });
  try {
    await seedDatabase(prisma);
    console.log("Seed selesai: katalog, model, pengaturan AI, dan admin siap.");
  } finally {
    await prisma.$disconnect();
  }
}
