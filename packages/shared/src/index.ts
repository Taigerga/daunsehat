export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: PaginationMeta;
};

export type ApiFailure = {
  success: false;
  error: { code: string; message: string; details?: unknown };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type Role = "USER" | "ADMIN";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type PredictionCandidate = {
  classIndex: number;
  className: string;
  probability: number;
};

export type MlPredictResponse = {
  top3: PredictionCandidate[];
  abstained: boolean;
  threshold: number;
  temperature: number;
  modelVersion: string;
  /** base64 PNG tanpa prefix data: */
  gradcamPng: string;
  latencyMs: number;
};

export type Severity = "LOW" | "MEDIUM" | "HIGH";
export type FeedbackValue = "CORRECT" | "WRONG";

export type DiseaseSummary = {
  id: string;
  classIndex: number;
  className: string;
  nameId: string;
  isHealthy: boolean;
  severity: Severity;
  plant: { id: string; slug: string; nameId: string; nameEn: string };
};

export type DiseaseDetail = DiseaseSummary & {
  description: string;
  symptoms: string;
  causes: string;
  prevention: string;
  treatment: string;
};

export type PlantSummary = {
  id: string;
  slug: string;
  nameId: string;
  nameEn: string;
  description: string;
  diseaseCount: number;
  hasDisease: boolean;
};

export type PlantDetail = PlantSummary & { diseases: DiseaseDetail[] };

export type AnalysisDto = {
  id: string;
  imageUrl: string;
  heatmapUrl: string | null;
  predictedClassIndex: number | null;
  probability: number;
  abstained: boolean;
  top3: PredictionCandidate[];
  modelVersion: string;
  latencyMs: number;
  aiExplanation: string | null;
  feedback: FeedbackValue | null;
  feedbackClassIndex: number | null;
  createdAt: string;
  disease: DiseaseSummary | null;
};

export type ConversationDto = {
  id: string;
  title: string;
  analysisId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatRole = "USER" | "ASSISTANT" | "SYSTEM";

export type MessageDto = {
  id: string;
  conversationId: string;
  role: ChatRole;
  content: string;
  analysis: AnalysisDto | null;
  createdAt: string;
};

export type SseEvent =
  | {
      event: "meta";
      data: {
        analysisId?: string;
        model?: string;
        analysis?: AnalysisDto;
        cached?: boolean;
        conversationId?: string;
        userMessage?: MessageDto;
        assistantMessageId?: string;
      };
    }
  | { event: "delta"; data: { text: string } }
  | { event: "done"; data: { text?: string; cached?: boolean; message?: MessageDto } }
  | { event: "error"; data: { code: string; message: string } };

export type ModelInfo = {
  version: string;
  arch: string;
  imgSize: number;
  numClasses: number;
  temperature: number;
  threshold: number;
  classes: { classIndex: number; className: string }[];
  activatedAt?: string | null;
  metrics?: Record<string, number> | null;
};

export type AdminStats = {
  totalUsers: number;
  totalAnalyses: number;
  abstainRate: number;
  analysesPerDay: { date: string; count: number }[];
  diseaseDistribution: { className: string; nameId: string; count: number }[];
  feedback: { correct: number; wrong: number };
};

export type SystemHealth = {
  database: "up" | "down";
  mlService: "up" | "down";
  ai: "up" | "down";
  device: "cuda" | "cpu" | "unknown";
};

export * from "./schemas";
