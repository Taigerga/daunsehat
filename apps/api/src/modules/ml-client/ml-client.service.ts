import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AppException } from "../../common/exceptions/app.exception.js";

export type MlPredictionCandidate = {
  classIndex: number;
  className: string;
  probability: number;
};

export type MlPredictResponse = {
  top3: MlPredictionCandidate[];
  abstained: boolean;
  threshold: number;
  temperature: number;
  modelVersion: string;
  /** PNG Grad-CAM dalam base64 tanpa prefix data: */
  gradcamPng: string;
  latencyMs: number;
};

export type MlHealth = {
  status: string;
  device: string;
  modelVersion: string;
  modelLoaded: boolean;
};

export type MlModelInfo = {
  version: string;
  arch: string;
  imgSize: number;
  numClasses: number;
  temperature: number;
  threshold: number;
  classes: { classIndex: number; className: string }[];
};

const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Satu-satunya pintu komunikasi API ke layanan ML internal.
 * API key tidak pernah dikirim ke browser maupun ditulis ke log.
 */
@Injectable()
export class MlClientService {
  private readonly logger = new Logger(MlClientService.name);

  constructor(private readonly config: ConfigService) {}

  async predict(image: Buffer, filename: string): Promise<MlPredictResponse> {
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(image)], { type: "image/jpeg" }), filename);

    return this.request<MlPredictResponse>("/internal/v1/predict", {
      method: "POST",
      body: form,
    });
  }

  async health(): Promise<MlHealth> {
    return this.request<MlHealth>("/internal/v1/health", { method: "GET" });
  }

  async reload(relativePath: string, version?: string): Promise<MlModelInfo> {
    return this.request<MlModelInfo>("/internal/v1/reload", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(version ? { path: relativePath, version } : { path: relativePath }),
    });
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const baseUrl = (this.config.get<string>("ML_SERVICE_URL") ?? "").replace(/\/+$/, "");
    const internalKey = this.config.get<string>("ML_INTERNAL_KEY") ?? "";

    const headers: Record<string, string> = { "X-Internal-Key": internalKey };
    if (init.headers) {
      Object.assign(headers, init.headers as Record<string, string>);
    }

    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        ...init,
        headers,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      // Hanya nama error yang dicatat; header berisi API key tidak pernah dilog.
      this.logger.warn(
        `Permintaan ML ${path} gagal: ${error instanceof Error ? error.name : "UnknownError"}`,
      );
      throw this.unavailable();
    }

    if (!response.ok) {
      const detail = await this.readDetail(response);
      if (response.status >= 500) {
        throw this.unavailable();
      }
      throw new AppException(
        502,
        "ML_REJECTED",
        detail ?? "Layanan analisis gambar menolak permintaan.",
      );
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw this.unavailable();
    }
  }

  private async readDetail(response: Response): Promise<string | null> {
    try {
      const body = (await response.json()) as {
        detail?: string | { message?: string };
      };
      if (typeof body.detail === "string") {
        return body.detail;
      }
      return body.detail?.message ?? null;
    } catch {
      return null;
    }
  }

  private get timeoutMs(): number {
    const configured = Number(this.config.get<string>("ML_TIMEOUT_MS") ?? DEFAULT_TIMEOUT_MS);
    return Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_TIMEOUT_MS;
  }

  private unavailable(): AppException {
    return new AppException(
      503,
      "ML_UNAVAILABLE",
      "Layanan analisis gambar sedang tidak tersedia. Coba lagi sebentar lagi.",
    );
  }
}
