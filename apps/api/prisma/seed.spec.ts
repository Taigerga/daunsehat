import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { catalog } from "./catalog.js";
import { seedDatabase } from "./seed.js";

loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));

const prisma = new PrismaService();

afterAll(async () => {
  await prisma.$disconnect();
});

describe("seedDatabase", () => {
  it("is idempotent and fills plants, diseases, model, AI setting, and admin", async () => {
    await seedDatabase(prisma);
    await seedDatabase(prisma);

    const [plants, diseases, activeModels, aiSettings, admin] = await Promise.all([
      prisma.plant.count(),
      prisma.disease.count(),
      prisma.modelVersion.count({ where: { isActive: true } }),
      prisma.aiSetting.count(),
      prisma.user.findUnique({ where: { email: process.env.ADMIN_EMAIL ?? "admin@daunsehat.local" } }),
    ]);

    expect(plants).toBe(14);
    expect(diseases).toBe(38);
    expect(activeModels).toBe(1);
    expect(aiSettings).toBe(1);
    expect(admin?.role).toBe("ADMIN");

    const seeded = await prisma.disease.findMany({ select: { classIndex: true, className: true } });
    const expected = catalog.flatMap((plant) => plant.diseases);
    expect(seeded).toHaveLength(expected.length);
    for (const item of expected) {
      const row = seeded.find((disease) => disease.classIndex === item.classIndex);
      expect(row?.className).toBe(item.className);
    }
  }, 120_000);
});
