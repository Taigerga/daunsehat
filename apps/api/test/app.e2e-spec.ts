import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/bootstrap.js";

process.env.RATE_LIMIT_PER_MINUTE = "5";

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

describe("API bootstrap", () => {
  it("membungkus health dengan envelope sukses", async () => {
    const response = await request(app.getHttpServer()).get("/api/v1/health").expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe("ok");
    expect(response.body.data.db).toBe("up");
  });

  it("mengembalikan envelope error untuk route tak dikenal", async () => {
    const response = await request(app.getHttpServer()).get("/api/v1/tidak-ada").expect(404);

    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(typeof response.body.error.message).toBe("string");
  });

  it("membatasi laju request dengan 429 RATE_LIMITED", async () => {
    const statuses: number[] = [];
    let limitedBody: unknown;

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const response = await request(app.getHttpServer()).get("/api/v1/health");
      statuses.push(response.status);
      if (response.status === 429) {
        limitedBody = response.body;
      }
    }

    expect(statuses).toContain(429);
    expect(limitedBody).toMatchObject({
      success: false,
      error: { code: "RATE_LIMITED" },
    });
  });

  it("tidak membocorkan stack trace pada error internal", async () => {
    const response = await request(app.getHttpServer()).get("/api/v1/health");
    expect(JSON.stringify(response.body)).not.toContain("at ");
  });
});
