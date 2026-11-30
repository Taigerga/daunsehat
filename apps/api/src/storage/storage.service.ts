import { mkdir, rm } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import sharp from "sharp";
import { assertSupportedImage, ImageValidationError } from "./image.util.js";

export type SavedImage = {
  relativePath: string;
  absolutePath: string;
};

@Injectable()
export class StorageService {
  private readonly root: string;

  constructor(config: ConfigService) {
    const configured = config.get<string>("STORAGE_DIR") ?? "storage";
    this.root = resolve(process.cwd(), configured);
  }

  get storageRoot(): string {
    return this.root;
  }

  async saveAnalysisImage(buffer: Buffer, originalName: string): Promise<SavedImage> {
    assertSupportedImage(buffer, originalName);

    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const relativeDir = `uploads/${now.getFullYear()}/${month}`;
    const filename = `${randomUUID()}.jpg`;

    const absoluteDir = join(this.root, ...relativeDir.split("/"));
    await mkdir(absoluteDir, { recursive: true });

    const absolutePath = join(absoluteDir, filename);
    await sharp(buffer)
      .rotate()
      .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 90, mozjpeg: true })
      .toFile(absolutePath);

    return { relativePath: `${relativeDir}/${filename}`, absolutePath };
  }

  async saveHeatmap(pngBuffer: Buffer): Promise<string> {
    assertSupportedImage(pngBuffer);
    if (pngBuffer.subarray(1, 4).toString("ascii") !== "PNG") {
      throw new ImageValidationError("UNSUPPORTED_IMAGE", "Heatmap harus berupa PNG.");
    }

    const relativePath = `heatmaps/${randomUUID()}.png`;
    const absolutePath = this.resolveSafe(relativePath);
    await mkdir(dirname(absolutePath), { recursive: true });
    await sharp(pngBuffer).png().toFile(absolutePath);

    return relativePath;
  }

  resolveSafe(relativePath: string): string {
    const absolutePath = resolve(this.root, relativePath);
    const insideRoot = absolutePath === this.root || absolutePath.startsWith(this.root + sep);

    if (!insideRoot) {
      throw new ImageValidationError("UNSUPPORTED_IMAGE", "Path file tidak valid.");
    }

    return absolutePath;
  }

  async deleteFile(relativePath: string): Promise<void> {
    const absolutePath = this.resolveSafe(relativePath);
    await rm(absolutePath, { force: true });
  }
}
