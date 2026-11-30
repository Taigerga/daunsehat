import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { Test } from "@nestjs/testing";
import { beforeAll, describe, expect, it } from "vitest";
import { PrismaModule } from "../../prisma/prisma.module.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { CatalogService } from "./catalog.service.js";

loadEnvFile(fileURLToPath(new URL("../../../../../.env", import.meta.url)));

let service: CatalogService;
let prisma: PrismaService;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [PrismaModule],
    providers: [CatalogService],
  }).compile();

  service = moduleRef.get(CatalogService);
  prisma = moduleRef.get(PrismaService);
});

describe("CatalogService tanaman", () => {
  it("mengembalikan 14 tanaman dengan meta pagination", async () => {
    const result = await service.listPlants({ page: 1, limit: 20 });

    expect(result.meta).toEqual({ page: 1, limit: 20, total: 14, totalPages: 1 });
    expect(result.items).toHaveLength(14);
    expect(result.items[0]).toHaveProperty("diseaseCount");
    expect(result.items[0]).toHaveProperty("hasDisease");
  });

  it("memakai slug Indonesia dan detail memuat penyakit", async () => {
    const result = await service.listPlants({ page: 1, limit: 20, search: "paprika" });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ slug: "paprika", nameEn: "Bell Pepper" });

    const detail = await service.getPlantBySlug("paprika");
    expect(detail.slug).toBe("paprika");
    expect(detail.diseases).toHaveLength(2);
    expect(detail.diseases[0]).toHaveProperty("symptoms");
    expect(detail.diseases[0].plant.slug).toBe("paprika");
  });

  it("mengembalikan 10 kelas penyakit tomat", async () => {
    const detail = await service.getPlantBySlug("tomat");

    expect(detail.diseases).toHaveLength(10);
    expect(detail.diseases.at(-1)?.className).toBe("Tomato___healthy");
  });

  it("hasDisease=true mengecualikan tanaman yang hanya punya kelas healthy", async () => {
    const result = await service.listPlants({ page: 1, limit: 20, hasDisease: true });

    expect(result.meta.total).toBe(11);
    const slugs = result.items.map((item) => item.slug);
    expect(slugs).not.toContain("blueberry");
    expect(slugs).not.toContain("frambos");
    expect(slugs).toContain("tomat");
  });

  it("pencarian tidak membedakan huruf besar-kecil", async () => {
    const result = await service.listPlants({ page: 1, limit: 20, search: "TOMAT" });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].nameEn).toBe("Tomato");
  });

  it("melempar 404 NOT_FOUND untuk slug tak dikenal", async () => {
    await expect(service.getPlantBySlug("tanaman-hantu")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("CatalogService penyakit", () => {
  it("memfilter penyakit tomat yang bukan healthy", async () => {
    const plant = await prisma.plant.findUniqueOrThrow({ where: { slug: "tomat" } });

    const result = await service.listDiseases({
      page: 1,
      limit: 50,
      plantId: plant.id,
      healthy: false,
    });

    expect(result.meta.total).toBe(9);
    expect(result.items.every((item) => item.isHealthy === false)).toBe(true);
    expect(result.items.every((item) => item.plant.slug === "tomat")).toBe(true);
  });

  it("mengambil detail penyakit lengkap", async () => {
    const plant = await prisma.plant.findUniqueOrThrow({ where: { slug: "tomat" } });
    const disease = await prisma.disease.findFirstOrThrow({
      where: { plantId: plant.id, isHealthy: false },
    });

    const detail = await service.getDiseaseById(disease.id);

    expect(detail.id).toBe(disease.id);
    expect(detail.prevention.length).toBeGreaterThan(10);
    expect(detail.treatment.length).toBeGreaterThan(10);
    expect(detail.plant.slug).toBe("tomat");
  });

  it("melempar 404 NOT_FOUND untuk penyakit tak dikenal", async () => {
    await expect(service.getDiseaseById("tidak-ada")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
