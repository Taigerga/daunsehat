import { randomUUID } from "node:crypto";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/bootstrap.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

const createdEmails: string[] = [];

function newEmail(): string {
  const email = `user-${randomUUID()}@daunsehat.test`;
  createdEmails.push(email);
  return email;
}

function cookiesFrom(response: request.Response): Record<string, string> {
  const raw = response.headers["set-cookie"];
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const jar: Record<string, string> = {};

  for (const cookie of list) {
    const [pair] = cookie.split(";");
    const separator = pair.indexOf("=");
    jar[pair.slice(0, separator)] = pair.slice(separator + 1);
  }

  return jar;
}

let app: INestApplication;
let prisma: PrismaService;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);
});

afterAll(async () => {
  if (createdEmails.length > 0) {
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
  }
  await app.close();
});

async function session(email: string, password = "rahasia123") {
  const response = await request(app.getHttpServer())
    .post("/api/v1/auth/register")
    .send({ name: "Pengguna Uji", email, password })
    .expect(201);

  return { jar: cookiesFrom(response), cookie: Object.entries(cookiesFrom(response)).map(([k, v]) => `${k}=${v}`).join("; ") };
}

describe("Users profile", () => {
  it("menolak akses tanpa cookie", async () => {
    await request(app.getHttpServer())
      .patch("/api/v1/users/me")
      .send({ name: "Tanpa Sesi" })
      .expect(401);
  });

  it("memperbarui nama profil", async () => {
    const email = newEmail();
    const { cookie } = await session(email);

    const response = await request(app.getHttpServer())
      .patch("/api/v1/users/me")
      .set("Cookie", cookie)
      .send({ name: "Nama Baru" })
      .expect(200);

    expect(response.body.data.name).toBe("Nama Baru");
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.name).toBe("Nama Baru");
  });

  it("menolak nama terlalu pendek", async () => {
    const { cookie } = await session(newEmail());

    const response = await request(app.getHttpServer())
      .patch("/api/v1/users/me")
      .set("Cookie", cookie)
      .send({ name: "A" })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("Users password", () => {
  it("menolak password lama salah dengan 401 INVALID_PASSWORD", async () => {
    const { cookie } = await session(newEmail());

    const response = await request(app.getHttpServer())
      .patch("/api/v1/users/me/password")
      .set("Cookie", cookie)
      .send({ currentPassword: "salahsekali", newPassword: "passwordbaru1" })
      .expect(401);

    expect(response.body.error.code).toBe("INVALID_PASSWORD");
  });

  it("menolak password baru kurang dari 8 karakter", async () => {
    const { cookie } = await session(newEmail());

    const response = await request(app.getHttpServer())
      .patch("/api/v1/users/me/password")
      .set("Cookie", cookie)
      .send({ currentPassword: "rahasia123", newPassword: "pendek" })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("mengganti password dan mencabut sesi", async () => {
    const email = newEmail();
    const { cookie } = await session(email);

    const response = await request(app.getHttpServer())
      .patch("/api/v1/users/me/password")
      .set("Cookie", cookie)
      .send({ currentPassword: "rahasia123", newPassword: "passwordbaru1" })
      .expect(200);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const active = await prisma.refreshToken.count({ where: { userId: user.id, revokedAt: null } });
    expect(active).toBe(0);

    await request(app.getHttpServer())
      .post("/api/v1/auth/login")
      .send({ email, password: "passwordbaru1" })
      .expect(200);
  });
});

describe("Users delete", () => {
  it("menghapus akun dan seluruh datanya", async () => {
    const email = newEmail();
    const { cookie } = await session(email);

    await request(app.getHttpServer())
      .delete("/api/v1/users/me")
      .set("Cookie", cookie)
      .expect(204);

    expect(await prisma.user.findUnique({ where: { email } })).toBeNull();

    await request(app.getHttpServer())
      .post("/api/v1/auth/login")
      .send({ email, password: "rahasia123" })
      .expect(401);
  });
});
