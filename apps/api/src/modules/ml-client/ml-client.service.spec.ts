import { createServer, IncomingMessage, Server, ServerResponse } from "node:http";
import { AddressInfo } from "node:net";
import type { ConfigService } from "@nestjs/config";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AppException } from "../../common/exceptions/app.exception.js";
import { MlClientService } from "./ml-client.service.js";

type Handler = (request: IncomingMessage, response: ServerResponse) => void;

let server: Server;
let handler: Handler;
let service: MlClientService;
let lastRequest: { url?: string; key?: string; contentType?: string; body: string };

function buildConfig(overrides: Record<string, string> = {}): ConfigService {
  const values: Record<string, string> = {
    ML_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    ML_INTERNAL_KEY: "kunci-internal-rahasia",
    ML_TIMEOUT_MS: "15000",
    ...overrides,
  };

  return { get: (key: string) => values[key] } as unknown as ConfigService;
}

beforeAll(async () => {
  server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      lastRequest = {
        url: request.url,
        key: request.headers["x-internal-key"] as string | undefined,
        contentType: request.headers["content-type"] as string | undefined,
        body: Buffer.concat(chunks).toString("utf8"),
      };
      handler(request, response);
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  service = new MlClientService(buildConfig());
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  lastRequest = { body: "" };
});

function json(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

const PREDICT_BODY = {
  top3: [
    { classIndex: 16, className: "Corn___healthy", probability: 0.96 },
    { classIndex: 8, className: "Apple___healthy", probability: 0.02 },
    { classIndex: 3, className: "Cherry___healthy", probability: 0.01 },
  ],
  abstained: false,
  threshold: 0.7,
  temperature: 1.22,
  modelVersion: "resnet50-plantvillage-v1",
  gradcamPng: "iVBORw0KGgo=",
  latencyMs: 321,
};

describe("MlClientService.predict", () => {
  it("mengirim multipart dengan header internal dan memetakan hasil", async () => {
    handler = (_request, response) => json(response, 200, PREDICT_BODY);

    const result = await service.predict(Buffer.from([0xff, 0xd8, 0xff]), "daun.jpg");

    expect(result).toEqual(PREDICT_BODY);
    expect(lastRequest.url).toBe("/internal/v1/predict");
    expect(lastRequest.key).toBe("kunci-internal-rahasia");
    expect(lastRequest.contentType).toContain("multipart/form-data");
    expect(lastRequest.body).toContain('name="file"');
    expect(lastRequest.body).toContain("daun.jpg");
  });

  it("memetakan respons 500 menjadi ML_UNAVAILABLE", async () => {
    handler = (_request, response) => json(response, 500, { detail: "boom" });

    await expect(service.predict(Buffer.from([1]), "daun.jpg")).rejects.toMatchObject({
      code: "ML_UNAVAILABLE",
    });
  });

  it("memetakan timeout menjadi ML_UNAVAILABLE", async () => {
    const fast = new MlClientService(buildConfig({ ML_TIMEOUT_MS: "40" }));
    handler = () => {
      // Sengaja tidak pernah menjawab.
    };

    await expect(fast.predict(Buffer.from([1]), "daun.jpg")).rejects.toMatchObject({
      code: "ML_UNAVAILABLE",
    });
  });

  it("memetakan penolakan ML menjadi ML_REJECTED", async () => {
    handler = (_request, response) =>
      json(response, 415, { detail: { code: "UNSUPPORTED_IMAGE", message: "Bukan gambar." } });

    await expect(service.predict(Buffer.from([1]), "daun.jpg")).rejects.toMatchObject({
      code: "ML_REJECTED",
    });
  });

  it("tidak membocorkan API key pada pesan error", async () => {
    handler = (_request, response) => json(response, 503, { detail: "down" });

    try {
      await service.predict(Buffer.from([1]), "daun.jpg");
      expect.unreachable("harus melempar error");
    } catch (error) {
      expect(error).toBeInstanceOf(AppException);
      expect(JSON.stringify(error)).not.toContain("kunci-internal-rahasia");
      expect((error as AppException).message).not.toContain("kunci-internal-rahasia");
    }
  });
});

describe("MlClientService.health", () => {
  it("mengambil status layanan dan device", async () => {
    handler = (_request, response) =>
      json(response, 200, {
        status: "ok",
        device: "cuda",
        modelVersion: "resnet50-plantvillage-v1",
        modelLoaded: true,
      });

    const result = await service.health();

    expect(result).toMatchObject({ status: "ok", device: "cuda" });
    expect(result.modelVersion).toBe("resnet50-plantvillage-v1");
    expect(lastRequest.url).toBe("/internal/v1/health");
  });

  it("melempar ML_UNAVAILABLE bila layanan mati", async () => {
    const dead = new MlClientService(
      buildConfig({ ML_SERVICE_URL: "http://127.0.0.1:59999" }),
    );

    await expect(dead.health()).rejects.toMatchObject({ code: "ML_UNAVAILABLE" });
  });
});

describe("MlClientService.reload", () => {
  it("mengirim path relatif dan memetakan info model", async () => {
    handler = (_request, response) =>
      json(response, 200, {
        version: "v-baru",
        arch: "resnet50",
        imgSize: 224,
        numClasses: 38,
        temperature: 1.22,
        threshold: 0.7,
        classes: [],
      });

    const info = await service.reload("model/active/plantvillage_resnet50.pt", "v-baru");

    expect(info).toMatchObject({ version: "v-baru", numClasses: 38, imgSize: 224 });
    expect(lastRequest.url).toBe("/internal/v1/reload");
    expect(JSON.parse(lastRequest.body)).toEqual({
      path: "model/active/plantvillage_resnet50.pt",
      version: "v-baru",
    });
  });

  it("memetakan checkpoint tidak valid menjadi ML_REJECTED", async () => {
    handler = (_request, response) =>
      json(response, 422, { detail: { code: "MODEL_INVALID", message: "Rusak." } });

    await expect(service.reload("model/versions/rusak.pt")).rejects.toMatchObject({
      code: "ML_REJECTED",
    });
  });
});
