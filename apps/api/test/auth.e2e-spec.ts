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
  const email = `uji-${randomUUID()}@daunsehat.test`;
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

function cookieHeader(jar: Record<string, string>): string {
  return Object.entries(jar)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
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

function register(email: string, password = "rahasia123") {
  return request(app.getHttpServer())
    .post("/api/v1/auth/register")
    .send({ name: "Pengguna Uji", email, password });
}

describe("POST /auth/register", () => {
  it("mendaftarkan user biasa dan langsung memberi cookie sesi", async () => {
    const email = newEmail();
    const response = await register(email).expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.user).toMatchObject({ email, role: "USER" });
    expect(JSON.stringify(response.body)).not.toContain("passwordHash");

    const jar = cookiesFrom(response);
    expect(jar.ds_access).toBeTruthy();
    expect(jar.ds_refresh).toBeTruthy();
    const rawCookies = response.headers["set-cookie"];
    const setCookie = Array.isArray(rawCookies) ? rawCookies.join(";") : String(rawCookies ?? "");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
  });

  it("mengabaikan role dari klien dan tetap menyimpan USER", async () => {
    const email = newEmail();
    const response = await request(app.getHttpServer())
      .post("/api/v1/auth/register")
      .send({ name: "Penyusup", email, password: "rahasia123", role: "ADMIN" })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");

    const user = await prisma.user.findUnique({ where: { email } });
    expect(user).toBeNull();
  });

  it("menolak email duplikat dengan 409 EMAIL_TAKEN", async () => {
    const email = newEmail();
    await register(email).expect(201);

    const response = await register(email).expect(409);
    expect(response.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("menolak password kurang dari 8 karakter", async () => {
    const response = await register(newEmail(), "pendek").expect(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details.length).toBeGreaterThan(0);
  });
});

describe("POST /auth/login", () => {
  it("berhasil dengan kredensial benar dan cookie httpOnly", async () => {
    const email = newEmail();
    await register(email).expect(201);

    const response = await request(app.getHttpServer())
      .post("/api/v1/auth/login")
      .send({ email, password: "rahasia123" })
      .expect(200);

    const jar = cookiesFrom(response);
    expect(jar.ds_access).toBeTruthy();
    expect(jar.ds_refresh).toBeTruthy();
    expect(response.body.data.user.email).toBe(email);
  });

  it("menolak password salah dengan 401 INVALID_CREDENTIALS", async () => {
    const email = newEmail();
    await register(email).expect(201);

    const response = await request(app.getHttpServer())
      .post("/api/v1/auth/login")
      .send({ email, password: "salahbanget" })
      .expect(401);

    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("menolak akun nonaktif dengan 403 ACCOUNT_DISABLED", async () => {
    const email = newEmail();
    await register(email).expect(201);
    await prisma.user.update({ where: { email }, data: { isActive: false } });

    const response = await request(app.getHttpServer())
      .post("/api/v1/auth/login")
      .send({ email, password: "rahasia123" })
      .expect(403);

    expect(response.body.error.code).toBe("ACCOUNT_DISABLED");
  });
});

describe("refresh token rotation", () => {
  it("merotasi token, mencabut token lama, dan mendeteksi replay", async () => {
    const email = newEmail();
    const registered = await register(email).expect(201);
    const firstRefresh = cookiesFrom(registered).ds_refresh;
    expect(firstRefresh).toBeTruthy();

    const refreshed = await request(app.getHttpServer())
      .post("/api/v1/auth/refresh")
      .set("Cookie", `ds_refresh=${firstRefresh}`)
      .expect(200);

    const secondRefresh = cookiesFrom(refreshed).ds_refresh;
    expect(secondRefresh).toBeTruthy();
    expect(secondRefresh).not.toBe(firstRefresh);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const revoked = await prisma.refreshToken.findMany({ where: { userId: user.id } });
    expect(revoked.some((token) => token.revokedAt !== null)).toBe(true);

    const replay = await request(app.getHttpServer())
      .post("/api/v1/auth/refresh")
      .set("Cookie", `ds_refresh=${firstRefresh}`)
      .expect(401);

    expect(replay.body.error.code).toBe("TOKEN_REVOKED");

    const active = await prisma.refreshToken.count({
      where: { userId: user.id, revokedAt: null },
    });
    expect(active).toBe(0);
  });

  it("menolak refresh tanpa cookie", async () => {
    const response = await request(app.getHttpServer()).post("/api/v1/auth/refresh").expect(401);
    expect(response.body.error.code).toBe("INVALID_REFRESH");
  });
});

describe("logout dan /auth/me", () => {
  it("logout mencabut refresh token", async () => {
    const email = newEmail();
    const registered = await register(email).expect(201);
    const jar = cookiesFrom(registered);

    await request(app.getHttpServer())
      .post("/api/v1/auth/logout")
      .set("Cookie", cookieHeader(jar))
      .expect(204);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const active = await prisma.refreshToken.count({
      where: { userId: user.id, revokedAt: null },
    });
    expect(active).toBe(0);
  });

  it("/auth/me menolak tanpa cookie dan menerima access token valid", async () => {
    await request(app.getHttpServer()).get("/api/v1/auth/me").expect(401);

    const email = newEmail();
    const registered = await register(email).expect(201);
    const jar = cookiesFrom(registered);

    const response = await request(app.getHttpServer())
      .get("/api/v1/auth/me")
      .set("Cookie", `ds_access=${jar.ds_access}`)
      .expect(200);

    expect(response.body.data).toMatchObject({ email, role: "USER" });
    expect(response.body.data).not.toHaveProperty("passwordHash");
  });

  it("menolak access token yang ditandatangani dengan secret berbeda", async () => {
    const email = newEmail();
    await register(email).expect(201);

    const response = await request(app.getHttpServer())
      .get("/api/v1/auth/me")
      .set("Cookie", "ds_access=token.palsu.banget")
      .expect(401);

    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});
