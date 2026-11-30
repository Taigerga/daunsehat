import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PrismaService } from "./prisma.service.js";

loadEnvFile(fileURLToPath(new URL("../../../../.env", import.meta.url)));

describe("PrismaService", () => {
  it("connects to MySQL and runs a raw query", async () => {
    const service = new PrismaService();
    await service.$connect();

    const rows = await service.$queryRawUnsafe<{ ok: number }[]>("SELECT 1 AS ok");

    expect(Number(rows[0]?.ok)).toBe(1);
    await service.$disconnect();
  });
});
