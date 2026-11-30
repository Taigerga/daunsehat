import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import type { ConfigService } from "@nestjs/config";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { detectImageType } from "./image.util.js";
import { StorageService } from "./storage.service.js";

const MAX_BYTES = 8 * 1024 * 1024;

let storageDir: string;
let service: StorageService;

const configStub = {
  get: (key: string) => (key === "STORAGE_DIR" ? storageDir : undefined),
} as unknown as ConfigService;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "daunsehat-storage-"));
  service = new StorageService(configStub);
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

async function makeImage(
  format: "jpeg" | "png" | "webp",
  width = 24,
  height = 18,
): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: { r: 20, g: 120, b: 40 } },
  })
    .toFormat(format)
    .toBuffer();
}

describe("detectImageType", () => {
  it("mengenali JPEG, PNG, dan WEBP dari magic bytes", async () => {
    expect(detectImageType(await makeImage("jpeg"))).toBe("jpeg");
    expect(detectImageType(await makeImage("png"))).toBe("png");
    expect(detectImageType(await makeImage("webp"))).toBe("webp");
  });

  it("menolak isi yang bukan gambar", () => {
    expect(detectImageType(Buffer.from("%PDF-1.7\n"))).toBeNull();
    expect(detectImageType(Buffer.from("<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>"))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});

describe("StorageService.saveAnalysisImage", () => {
  it("menyimpan JPEG hasil re-encode dengan nama uuid", async () => {
    const buffer = await makeImage("png");
    const saved = await service.saveAnalysisImage(buffer, "../../evil.png");

    expect(saved.relativePath).toMatch(/^uploads\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.jpg$/);
    expect(saved.relativePath.includes("..")).toBe(false);

    const absolute = join(storageDir, ...saved.relativePath.split("/"));
    const info = await stat(absolute);
    expect(info.isFile()).toBe(true);
    expect(saved.absolutePath).toBe(absolute);

    const header = (await readFile(absolute)).subarray(0, 3);
    expect(Array.from(header)).toEqual([0xff, 0xd8, 0xff]);
  });

  it("menolak buffer PDF dengan nama .jpg", async () => {
    await expect(
      service.saveAnalysisImage(Buffer.from("%PDF-1.7 halaman palsu"), "daun.jpg"),
    ).rejects.toMatchObject({ code: "UNSUPPORTED_IMAGE" });
  });

  it("menolak SVG", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    await expect(service.saveAnalysisImage(svg, "daun.svg")).rejects.toMatchObject({
      code: "UNSUPPORTED_IMAGE",
    });
  });

  it("menolak berkas lebih dari 8 MB", async () => {
    const oversized = Buffer.alloc(MAX_BYTES + 1, 0xff);
    await expect(service.saveAnalysisImage(oversized, "besar.jpg")).rejects.toMatchObject({
      code: "IMAGE_TOO_LARGE",
    });
  });

  it("memutar gambar sesuai EXIF dan membuang metadata", async () => {
    const rotated = await sharp({
      create: { width: 60, height: 30, channels: 3, background: { r: 10, g: 90, b: 30 } },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();

    const saved = await service.saveAnalysisImage(rotated, "miring.jpg");
    const metadata = await sharp(saved.absolutePath).metadata();

    expect(metadata.width).toBe(30);
    expect(metadata.height).toBe(60);
    expect(metadata.orientation ?? 1).toBe(1);
  });

  it("membatasi sisi terpanjang ke 1280 piksel", async () => {
    const big = await makeImage("png", 2000, 1000);
    const saved = await service.saveAnalysisImage(big, "besar.png");
    const metadata = await sharp(saved.absolutePath).metadata();

    expect(metadata.width).toBe(1280);
    expect(metadata.height).toBe(640);
  });
});

describe("StorageService heatmap dan path aman", () => {
  it("menyimpan heatmap PNG", async () => {
    const png = await makeImage("png", 224, 224);
    const relativePath = await service.saveHeatmap(png);

    expect(relativePath).toMatch(/^heatmaps\/[0-9a-f-]{36}\.png$/);
    await expect(stat(service.resolveSafe(relativePath))).resolves.toBeTruthy();
  });

  it("resolveSafe menolak path keluar dari storage", () => {
    expect(() => service.resolveSafe("../../.env")).toThrowError(/path/i);
    expect(() => service.resolveSafe(join("C:", sep, "Windows", "win.ini"))).toThrowError(/path/i);
  });

  it("resolveSafe mengembalikan path absolut di dalam storage", async () => {
    const relativePath = await service.saveHeatmap(await makeImage("png", 32, 32));
    const absolute = service.resolveSafe(relativePath);
    expect(relative(storageDir, absolute).startsWith("..")).toBe(false);
  });
});
