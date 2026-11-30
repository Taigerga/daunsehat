import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/bootstrap.js";

let app: INestApplication;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
});

afterAll(async () => {
  await app.close();
});

describe("Katalog publik", () => {
  it("mengembalikan daftar tanaman dengan envelope dan meta", async () => {
    const response = await request(app.getHttpServer()).get("/api/v1/plants").expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(14);
    expect(response.body.meta).toEqual({ page: 1, limit: 20, total: 14, totalPages: 1 });
  });

  it("mencari tanaman tanpa membedakan huruf besar-kecil", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/v1/plants?search=TOMAT")
      .expect(200);

    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].nameEn).toBe("Tomato");
  });

  it("menyajikan detail tanaman beserta penyakit", async () => {
    const response = await request(app.getHttpServer()).get("/api/v1/plants/tomat").expect(200);

    expect(response.body.data.slug).toBe("tomat");
    expect(response.body.data.diseases).toHaveLength(10);
    expect(response.body.data.diseases[0]).toHaveProperty("treatment");
  });

  it("mengembalikan 404 envelope untuk tanaman tak dikenal", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/v1/plants/tanaman-hantu")
      .expect(404);

    expect(response.body).toMatchObject({
      success: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("memfilter penyakit healthy", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/v1/diseases?healthy=true&limit=50")
      .expect(200);

    expect(response.body.data).toHaveLength(12);
    expect(response.body.data.every((item: { isHealthy: boolean }) => item.isHealthy)).toBe(true);
  });

  it("menolak limit di atas batas", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/v1/diseases?limit=999")
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
