export type ImageType = "jpeg" | "png" | "webp";

export type ImageErrorCode = "UNSUPPORTED_IMAGE" | "IMAGE_TOO_LARGE";

export class ImageValidationError extends Error {
  constructor(
    readonly code: ImageErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ImageValidationError";
  }
}

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Mendeteksi tipe gambar dari magic bytes, bukan dari ekstensi atau MIME klien.
 */
export function detectImageType(buffer: Buffer): ImageType | null {
  if (!Buffer.isBuffer(buffer) || buffer.length < 3) {
    return null;
  }

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpeg";
  }

  if (buffer.length >= PNG_SIGNATURE.length && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return "png";
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

export function assertSupportedImage(buffer: Buffer, originalName?: string): ImageType {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ImageValidationError("UNSUPPORTED_IMAGE", "Berkas gambar kosong.");
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new ImageValidationError(
      "IMAGE_TOO_LARGE",
      "Ukuran gambar melebihi 8 MB. Kompres atau perkecil gambar terlebih dahulu.",
    );
  }

  const type = detectImageType(buffer);
  if (!type) {
    const suffix = originalName ? ` (${originalName})` : "";
    throw new ImageValidationError(
      "UNSUPPORTED_IMAGE",
      `Format gambar tidak didukung${suffix}. Gunakan JPG, PNG, atau WEBP.`,
    );
  }

  return type;
}
