# DaunSehat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun web deteksi penyakit tanaman DaunSehat: unggah foto → prediksi ResNet50 + Grad-CAM → penjelasan basis pengetahuan → penjelasan AI streaming → chat berkonteks, dengan dashboard pengguna dan admin, seluruhnya lokal di Windows.

**Architecture:** Monorepo Turborepo: Next.js 16 (`apps/web`) → NestJS 12 (`apps/api`) → MySQL via Prisma 7 / ml-service FastAPI (`ml-service`) / 9Router. Model PyTorch hanya dijalankan ml-service; frontend tidak pernah memegang API key atau database. Auth cookie httpOnly + refresh rotation, tanpa Redis.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind v4, shadcn/ui, TanStack Query, react-hook-form + zod, motion; NestJS 12, Prisma 7 + `@prisma/adapter-mariadb`, argon2, sharp, `openai` SDK, `@nestjs/throttler`, Swagger; FastAPI + torch 2.15.0+cu134.

**Spec:** `docs/superpowers/specs/2026-12-01-daunsehat-design.md` + `Prompt Pembuatan Web DaunSehat Deteksi Penyakit Tanaman.md`

## Global Constraints

- Windows + PowerShell. Tanpa Redis, Docker, atau layanan cloud berbayar.
- Port: web 3000, api 4000, ml 8000, MySQL 3306, 9Router 20128.
- Semua endpoint backend `/api/v1`; sukses `{ success: true, data, meta? }`; error `{ success: false, error: { code, message, details? } }`.
- Teks UI/pesan error Bahasa Indonesia; kode, variabel, endpoint Bahasa Inggris.
- Model: ResNet50, `fc = Sequential(Dropout(0.3), Linear(2048, 38))`, input 224×224 RGB, ImageNet mean/std, `softmax(logits / temperature)`.
- Temperature, threshold, img_size, class_names dibaca dari checkpoint. Nilai terverifikasi: 1.2209801450016544 / 0.7 / 224 / 38 kelas.
- Upload maks 8 MB, hanya JPG/PNG/WEBP, magic bytes dicek, nama file uuid.
- Rahasia hanya di `.env` (di-gitignore). `.env.example` lengkap.
- Register hanya role USER. Admin hanya dari seed.
- Semua data pengguna difilter `userId` dari token (cegah IDOR).
- Setiap tugas berakhir dengan `npm run lint && npm run typecheck` untuk paket yang disentuh, lalu commit.

## Shared Contracts (dibuat Task 1, dipakai semua tugas)

`packages/shared/src/index.ts` mengekspor:

```ts
export type ApiSuccess<T> = { success: true; data: T; meta?: { page: number; limit: number; total: number; totalPages: number } }
export type ApiFailure = { success: false; error: { code: string; message: string; details?: unknown } }
export type Role = 'USER' | 'ADMIN'
export type PredictionCandidate = { classIndex: number; className: string; probability: number }

export type MlPredictResponse = {
  top3: PredictionCandidate[]
  abstained: boolean
  threshold: number
  temperature: number
  modelVersion: string
  gradcamPng: string  // base64, tanpa prefix data:
  latencyMs: number
}

export type AnalysisDto = {
  id: string
  imageUrl: string
  heatmapUrl: string | null
  predictedClassIndex: number | null
  probability: number
  abstained: boolean
  top3: PredictionCandidate[]
  modelVersion: string
  latencyMs: number
  aiExplanation: string | null
  feedback: 'CORRECT' | 'WRONG' | null
  feedbackClassIndex: number | null
  createdAt: string
  disease: DiseaseSummary | null
}

export type DiseaseSummary = {
  id: string; classIndex: number; className: string; nameId: string; isHealthy: boolean
  severity: 'LOW' | 'MEDIUM' | 'HIGH'
}

export type ConversationDto = { id: string; title: string; analysisId: string | null; createdAt: string; updatedAt: string }
export type ChatRole = 'USER' | 'ASSISTANT' | 'SYSTEM'
export type MessageDto = {
  id: string; conversationId: string; role: ChatRole; content: string
  analysis: AnalysisDto | null; createdAt: string
}

export type SseEvent =
  | { event: 'meta'; data: { analysisId?: string; model?: string } }
  | { event: 'delta'; data: { text: string } }
  | { event: 'done'; data: { text?: string; cached?: boolean } }
  | { event: 'error'; data: { code: string; message: string } }
```

Zod schemas: `registerSchema` (name 2–80, email, password min 8), `loginSchema`, `updateProfileSchema`, `changePasswordSchema` (currentPassword, newPassword min 8), `feedbackSchema` (`CORRECT`|`WRONG`, `feedbackClassIndex?` 0–37), `createConversationSchema` (`title?` max 120, `analysisId?` cuid), `sendMessageSchema` (`content` max 4000, minimal 1 bila tanpa foto).

## Review Focus

1. **Foto bukan daun / di luar 38 kelas** — model tetap memprediksi. Harapan: badge "Tidak yakin" muncul saat < 0.70, disclaimer dan saran foto ulang selalu tampil. Test: T5 abstain noise + T22 UI badge.
2. **Nama file & MIME palsu / polyglot** — harapan: ditolak sebelum menyentuh disk, tidak ada path traversal. Test: T9 storage.
3. **9Router mati atau lambat** — harapan: `AI_UNAVAILABLE`, analisis tetap tersimpan & UI tetap bisa dipakai. Test: T15 dan T22.
4. **Refresh token dipakai ulang setelah rotasi** — harapan: 401 dan seluruh sesi dicabut. Test: T10.
5. **Nama kelas berisi spasi/koma** (`Corn___Cercospora_leaf_spot Gray_leaf_spot`, `Pepper,_bell___...`) — harapan: 14 tanaman & 38 kelas ter-seed benar. Test: T3.

---

## Phase 0 — Foundation

### Task 1: Workspace contracts, env, and scripts

**Files:**
- Create: `packages/shared/package.json`, `packages/shared/tsconfig.json`, `packages/shared/src/index.ts`, `packages/shared/src/schemas.ts`
- Create: `.env.example`, `apps/web/.env.example`
- Modify: `package.json`, `turbo.json`, `apps/web/package.json`, `apps/api/package.json`, `apps/web/tsconfig.json`, `apps/api/tsconfig.json`
- Create: `docs/README-DEV.md`

**Interfaces:**
- Consumes: nothing.
- Produces: `@workspace/shared` (TypeScript source, dikonsumsi `apps/web` via `transpilePackages`), root scripts `dev:web`, `dev:api`, `dev:ml`, `dev`, `db:migrate`, `db:seed`, `test`, `build`, `lint`, `typecheck`; env names in `.env.example`. API memakai DTO `class-validator` dengan bentuk respons yang sama; shared tidak diimpor backend.

- [ ] **Step 1:** Tulis `packages/shared` (name `@workspace/shared`, `type: module`, `exports: { ".": "./src/index.ts" }`, scripts `typecheck: tsc --noEmit`, `lint: eslint`) berisi kontrak di atas. Tanpa langkah build: Next mengompilasi source lewat `transpilePackages`.
- [ ] **Step 2:** Tambah dependency `"@workspace/shared": "*"` hanya ke `apps/web`; tambah path `@workspace/shared` di `apps/web/tsconfig.json` dan `@workspace/shared` ke `transpilePackages` di `apps/web/next.config.ts`; pastikan `turbo.json` `build`, `lint`, `typecheck` sudah `dependsOn: ["^build"]`/`["^lint"]`/`["^typecheck"]`; tambah `dist/**` dan `!.next/cache/**` ke `outputs` build agar cache API benar.
- [ ] **Step 3:** Tulis `.env.example` dengan: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ACCESS_TOKEN_TTL=15m`, `REFRESH_TOKEN_TTL_DAYS=30`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ML_SERVICE_URL=http://127.0.0.1:8000`, `ML_INTERNAL_KEY`, `ML_MODEL_ROOT=E:\ProjekSainsData\daunsehat\ml-service`, `NINEROUTER_BASE_URL=http://localhost:20128/v1`, `NINEROUTER_API_KEY`, `NINEROUTER_MODEL`, `WEB_ORIGIN=http://localhost:3000`, `API_PORT=4000`, `STORAGE_DIR=storage`. Tulis `apps/web/.env.example` dengan `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`.
- [ ] **Step 4:** Tambah root scripts: `dev:web` (npm -w web run dev), `dev:api` (npm -w api run start:dev), `dev:ml` (`ml-service\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload` dengan cwd ml-service), `dev` (`concurrently -n web,api,ml -c cyan,magenta,green "npm:dev:web" "npm:dev:api" "npm:dev:ml"`), `db:migrate`, `db:seed`, `test`, `build`, `lint`, `typecheck`. Install `concurrently` dan `tsx` di root devDependencies.
- [ ] **Step 5:** Verifikasi `npm run typecheck --workspace=@workspace/shared` lulus dan `npm run typecheck` root lulus. Commit.

### Task 2: Prisma 7 schema, migration, PrismaService

**Files:**
- Create: `apps/api/prisma/schema.prisma`, `apps/api/prisma.config.ts`, `apps/api/src/prisma/prisma.module.ts`, `apps/api/src/prisma/prisma.service.ts`, `apps/api/prisma/migrations/*`
- Modify: `apps/api/package.json`, `.env`

**Interfaces:**
- Consumes: `DATABASE_URL`.
- Produces: `PrismaService` (extends generated `PrismaClient`, `onModuleInit` connect, `onModuleDestroy` disconnect), model delegates `user`, `refreshToken`, `plant`, `disease`, `modelVersion`, `analysis`, `conversation`, `message`, `aiSetting`, `auditLog`.

- [ ] **Step 1:** Install `prisma@7`, `@prisma/client@7`, `@prisma/adapter-mariadb`, `mariadb`, `dotenv`. Baca `node_modules/prisma/README`/dokumentasi terpasang untuk nama opsi generator Prisma 7 sebelum menulis schema (jangan andalkan ingatan).
- [ ] **Step 2:** Tulis `apps/api/prisma/schema.prisma`: generator `prisma-client` dengan `output = "../src/generated/prisma"`, `moduleFormat = "esm"`; datasource `mysql` **tanpa url**. Model: `User(id cuid, name, email @unique, passwordHash, role Role @default(USER), isActive @default(true), createdAt, updatedAt)`, `RefreshToken(tokenHash @unique, userId, expiresAt, revokedAt?, userAgent?, createdAt)`, `Plant(slug @unique, nameEn, nameId, description @db.Text)`, `Disease(classIndex @unique, className @unique @db.VarChar(191), plantId, isHealthy, nameId, description/symptoms/causes/prevention/treatment @db.Text, severity Severity)`, `ModelVersion(version @unique, filePath, classNamesJson Json, temperature, threshold, numClasses, isActive, activatedAt?, metricsJson Json?, uploadedById?, note?)`, `Analysis(userId, imagePath, modelVersionId, diseaseId?, top3Json Json, predictedClassIndex Int?, probability Float, abstained, heatmapPath?, latencyMs, aiExplanation @db.Text?, aiExplainedAt?, feedback Feedback?, feedbackClassIndex Int?, needsReview Boolean @default(false), createdAt)` dengan index `(userId, createdAt)` dan `(needsReview, createdAt)`, `Conversation(userId, title, analysisId?, createdAt, updatedAt)`, `Message(conversationId, role MessageRole, content @db.Text, analysisId?, createdAt)` index `(conversationId, createdAt)`, `AiSetting(model, systemPrompt @db.Text, maxTokens @default(1200), dailyQuota @default(50), analysisDailyQuota @default(20), updatedAt)`, `AuditLog(actorId?, action, entity, entityId?, metaJson Json?, createdAt)`. Enum `Role{USER,ADMIN}`, `Severity{LOW,MEDIUM,HIGH}`, `Feedback{CORRECT,WRONG}`, `MessageRole{USER,ASSISTANT,SYSTEM}`.
- [ ] **Step 3:** Tulis `prisma.config.ts` dengan `dotenv/config`, `defineConfig({ schema: 'prisma/schema.prisma', migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' }, datasource: { url: process.env.DATABASE_URL } })` (sesuaikan bila API Prisma 7 terpasang berbeda).
- [ ] **Step 4:** Jalankan `npx prisma migrate dev --name init` dari `apps/api`. Expected: migrasi dibuat, tabel tampil di `SHOW TABLES` DB `daunsehat`.
- [ ] **Step 5:** Tulis `PrismaService` memakai `new PrismaMariaDb({ host, port, user, password, database, connectionLimit: 10 })` dari `DATABASE_URL`; `PrismaModule @Global()`. Test integrasi `apps/api/src/prisma/prisma.service.spec.ts`: `$queryRaw SELECT 1` mengembalikan `[{ '1': 1 }]`. Run `npm -w api run test -- prisma.service`. Commit.

### Task 3: Seed data (admin, 14 plants, 38 diseases, model version, AI setting)

**Files:**
- Create: `apps/api/prisma/seed.ts`, `apps/api/prisma/seed-utils.ts`, `apps/api/prisma/data/diseases.id.ts`, `apps/api/prisma/seed-utils.spec.ts`
- Create: `apps/api/src/catalog/class-name.util.ts`

**Interfaces:**
- Consumes: `class_names.json` (`ml-service/model/active/class_names.json`), `calibration.json`, `metrics.json`.
- Produces: `parseClassName(className: string): { plantNameEn: string; slug: string; condition: string; isHealthy: boolean }`; seed idempotent (upsert) untuk 1 admin, 1 AiSetting, 14 Plant, 38 Disease, 1 ModelVersion aktif.

- [ ] **Step 1:** Tulis test `parseClassName` untuk `Tomato___Late_blight` → `{plantNameEn:'Tomato',slug:'tomato',condition:'Late_blight',isHealthy:false}`, `Pepper,_bell___healthy` → slug `pepper-bell`, healthy true, dan `Corn___Cercospora_leaf_spot Gray_leaf_spot` → plant `Corn`, condition utuh.
- [ ] **Step 2:** Implementasikan util; jalankan test → PASS.
- [ ] **Step 3:** Tulis `diseases.id.ts`: 38 entri `{ className, nameId, description, symptoms, causes, prevention, treatment, severity }` Bahasa Indonesia, semua teks diakhiri penanda `(Draf — perlu tinjauan pakar)`. Nama Indonesia famili: Apple→Apel, Blueberry→Blueberry, Cherry→Ceri, Corn→Jagung, Grape→Anggur, Orange→Jeruk, Peach→Persik, Pepper bell→Paprika, Potato→Kentang, Raspberry→Raspberry, Soybean→Kedelai, Squash→Labu, Strawberry→Stroberi, Tomato→Tomat.
- [ ] **Step 4:** Install `argon2` di `apps/api`. Seed membaca `class_names.json`, mencocokkan entri knowledge by className (gagal keras bila ada yang hilang/ekstra), upsert Plant/Disease; buat admin dari `ADMIN_EMAIL`/`ADMIN_PASSWORD` (argon2) hanya bila belum ada, gagal dengan pesan jelas bila env kosong; ModelVersion aktif `version: 'resnet50-plantvillage-v1'`, `filePath: 'model/active/plantvillage_resnet50.pt'`, classNamesJson, temperature/threshold dari file calibration, numClasses 38, `activatedAt: now`, `metricsJson` dari `metrics.json`; AiSetting default dengan system prompt sesuai spec Bagian 5 (konstanta `DEFAULT_SYSTEM_PROMPT`).
- [ ] **Step 5:** Jalankan `npm run db:seed` dua kali (idempotent). Verifikasi `SELECT COUNT(*)` = 14 plants, 38 diseases, 1 active model, 1 admin. Commit.

---

## Phase 1 — ML Service (FastAPI)

### Task 4: FastAPI skeleton, health, model-info, internal key

**Files:**
- Create: `ml-service/app/__init__.py`, `app/main.py`, `app/config.py`, `app/schemas.py`, `app/model_loader.py`
- Create: `ml-service/tests/conftest.py`, `tests/test_health.py`
- Create: `ml-service/requirements-dev.txt`, `ml-service/pytest.ini`
- Modify: `ml-service/requirements.txt` (tambah `python-dotenv==1.2.4`)

**Interfaces:**
- Consumes: `ML_INTERNAL_KEY`, `ML_MODEL_ROOT`, checkpoint path `model/active/plantvillage_resnet50.pt`.
- Produces: `ModelRegistry` singleton dengan `load(path)`, `reload(path)`, properti `model`, `device`, `metadata` (`version`, `arch`, `imgSize`, `numClasses`, `temperature`, `threshold`, `classes: {classIndex,className}[]`); dependency `require_internal_key(x_internal_key: str = Header(...))`; endpoints `GET /internal/v1/health`, `GET /internal/v1/model-info`.

- [ ] **Step 1:** Install dev deps (`pytest`, `httpx`) dan tulis test `test_health.py`: request tanpa `X-Internal-Key` → 401; dengan key → 200 `{status:'ok', device:'cuda'|'cpu', modelVersion:'resnet50-plantvillage-v1', modelLoaded:true}`; `model-info` → `numClasses 38`, `threshold 0.7`, `temperature` ±1.22098, classes length 38. Jalankan → FAIL.
- [ ] **Step 2:** Implementasikan `config.py` (baca `../.env` root lewat dotenv; `ML_INTERNAL_KEY` wajib, gagal start bila kosong; `ML_MODEL_VERSION` default `resnet50-plantvillage-v1`; `ML_MODEL_ROOT` default direktori induk `ml-service`), `model_loader.py` (`torch.load(..., map_location='cpu', weights_only=False)`, bangun resnet50, `fc`, `load_state_dict`, `eval`, pindah ke cuda bila tersedia), `main.py` (FastAPI, startup load, header guard). Jalankan test → PASS.
- [ ] **Step 3:** Verifikasi manual: jalankan uvicorn, `curl -H "X-Internal-Key: ..." http://127.0.0.1:8000/internal/v1/health`. Commit.

### Task 5: Preprocessing, predict, abstain, top-3

**Files:**
- Create: `ml-service/app/preprocess.py`, `app/predictor.py`
- Create: `ml-service/tests/test_preprocess.py`, `tests/test_predict.py`
- Modify: `app/main.py`, `app/schemas.py`

**Interfaces:**
- Consumes: `ModelRegistry`, `ML_INTERNAL_KEY`.
- Produces: `build_transform(img_size: int) -> transforms.Compose` (RGB, `Resize((224,224))`, `ToTensor`, `Normalize`); `predict_bytes(image: bytes) -> MlPredictResponse` (top-3 desc, `abstained = top1 < threshold`, `latencyMs`); `POST /internal/v1/predict` multipart field `file`.

- [ ] **Step 1:** Test preprocessing: gambar 300×200 → tensor `[3,224,224]`, dtype float32, min ≥ 0, max ≤ 1, mean/std sesuai hitungan manual (toleransi 1e-4); gambar RGBA dikonversi RGB; GIF ditolak 415.
- [ ] **Step 2:** Implementasikan `preprocess.py` + test → PASS.
- [ ] **Step 3:** Test predict: noise PNG → `top3.length === 3`, probabilitas menurun, sum ≤ 1, `abstained === true`; gambar hijau solid 224×224 → hasil deterministik, `latencyMs > 0`, `gradcamPng` string base64 yang bisa didekode.
- [ ] **Step 4:** Implementasikan `predictor.py` dengan `threading.BoundedSemaphore(2)`, `torch.inference_mode()`, autocast bf16 bila CUDA, softmax fp32 dibagi temperature; endpoint `def` (threadpool). Test → PASS. Commit.

### Task 6: Grad-CAM overlay

**Files:**
- Create: `ml-service/app/gradcam.py`
- Create: `ml-service/tests/test_gradcam.py`
- Modify: `app/predictor.py`

**Interfaces:**
- Consumes: model, preprocessed tensor, predicted index.
- Produces: `generate_gradcam(model, tensor, class_index) -> str` (base64 PNG 224×224 overlay), hook `model.layer4`, `detach()` sebelum numpy.

- [ ] **Step 1:** Test: output didekode PIL → ukuran 224×224, mode RGB; heatmap tidak seluruhnya hitam; input batch 1; tidak ada tensor dengan `requires_grad` tersisa.
- [ ] **Step 2:** Implementasikan dua pass: logits bf16 tanpa grad, lalu fp32 dengan grad pada `layer4` (hook simpan activation, `retain_grad`), bobot = mean grad per channel, ReLU, normalisasi min-max, upsample bilinear, colormap jet sederhana (numpy), blend 0.45 dengan foto asli yang di-resize 224. Test → PASS.
- [ ] **Step 3:** Pastikan `POST /predict` mengembalikan `gradcamPng` tanpa prefix `data:` dan `Content-Length` respons wajar (< 1 MB). Commit.

### Task 7: Atomic reload + traversal guard

**Files:**
- Create: `ml-service/tests/test_reload.py`
- Modify: `app/model_loader.py`, `app/main.py`, `app/schemas.py`

**Interfaces:**
- Consumes: `ML_MODEL_ROOT`, `POST /internal/v1/reload` body `{ path: string }`.
- Produces: reload sukses mengembalikan metadata baru; gagal (file tidak ada, kelas tidak cocok, forward gagal) → 422/400 dan model lama tetap aktif.

- [ ] **Step 1:** Test: `path: '../etc/passwd'` → 400 `MODEL_PATH_INVALID`; path tidak ada → 404 `MODEL_NOT_FOUND`; file checkpoint rusak (tmp) → 422 `MODEL_INVALID` dan `model-info` tetap versi lama; reload path valid → `modelVersion` berubah.
- [ ] **Step 2:** Implementasikan `resolve_model_path(root, relative)` (resolve, `is_relative_to(root)`), load kandidat ke objek baru, forward dummy `[1,3,224,224]` CPU, cek `len(class_names) === fc.out_features`, swap di bawah `threading.Lock`. Test → PASS. Commit.

---

## Phase 2 — Backend Core (NestJS)

### Task 8: Bootstrap, envelope, errors, Swagger, health, throttler

**Files:**
- Modify: `apps/api/src/main.ts`, `apps/api/src/app.module.ts`, delete `app.controller.ts`/`app.service.ts` scaffold
- Create: `apps/api/src/config/env.validation.ts`, `common/interceptors/response.interceptor.ts`, `common/filters/all-exceptions.filter.ts`, `common/decorators/current-user.decorator.ts`, `modules/health/health.controller.ts`, `modules/health/health.module.ts`
- Create: `apps/api/test/app.e2e-spec.ts` (diganti)

**Interfaces:**
- Produces: global prefix `api`, URI versioning default `1`, Swagger `/api/docs`; envelope; error codes (`VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `RATE_LIMITED`, `INTERNAL_ERROR`); `@CurrentUser()` mengembalikan `{ id, role, email }`; `GET /api/v1/health`.

- [ ] **Step 1:** Tulis e2e test: `GET /api/v1/health` → 200 `{success:true,data:{status:'ok',db:'up'}}`; route tak dikenal → 404 envelope `{success:false,error.code:'NOT_FOUND'}`; validasi DTO salah → 400 `VALIDATION_ERROR`; request lebih dari limit → 429 `RATE_LIMITED`.
- [ ] **Step 2:** Implementasikan config validation (fail fast bila env wajib kosong; `ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] })`), global pipe `whitelist: true, forbidNonWhitelisted: true, transform: true`, interceptor, filter (petakan `HttpException`, `PrismaClientKnownRequestError` P2002→409, P2025→404; jangan bocorkan stack), helmet, CORS `origin: WEB_ORIGIN`, `credentials: true`, throttle global 60/menit. Test → PASS.
- [ ] **Step 3:** Swagger di `/api/docs` dengan bearer/cookie auth. Commit.

### Task 9: StorageModule (magic bytes, re-encode, uuid, path aman)

**Files:**
- Create: `apps/api/src/storage/storage.module.ts`, `storage.service.ts`, `image.util.ts`, `storage.service.spec.ts`
- Create: `apps/api/storage/{uploads,heatmaps,models}/.gitkeep`
- Modify: `.gitignore` (abaikan isi storage kecuali `.gitkeep`)

**Interfaces:**
- Produces: `StorageService.saveAnalysisImage(buffer: Buffer, originalName: string): Promise<{ relativePath: string; absolutePath: string }>`; `saveHeatmap(pngBuffer: Buffer): Promise<string>`; `resolveSafe(relativePath: string): string`; `detectImageType(buffer): 'jpeg'|'png'|'webp'|null`.

- [ ] **Step 1:** Test: magic bytes JPEG/PNG/WEBP valid diterima; buffer `%PDF...` dengan ekstensi `.jpg` → `UNSUPPORTED_IMAGE`; > 8 MB → `IMAGE_TOO_LARGE`; SVG ditolak; nama `../../evil.jpg` tidak memengaruhi path; output EXIF hilang (sharp `rotate()`).
- [ ] **Step 2:** Implementasikan dengan `sharp` (rotasi otomatis, resize max 1280, format jpeg q90), nama `randomUUID()`, mkdir recursive. Test → PASS. Commit.

### Task 10: Auth (register, login, refresh rotation, logout, me)

**Files:**
- Create: `apps/api/src/modules/auth/{auth.module,auth.controller,auth.service,jwt-auth.guard,roles.guard,roles.decorator}.ts`, `dto/{register,login}.dto.ts`, `cookie.util.ts`
- Create: `apps/api/src/modules/auth/auth.service.spec.ts`, `apps/api/test/auth.e2e-spec.ts`
- Modify: `app.module.ts`

**Interfaces:**
- Consumes: PrismaService, argon2, `@nestjs/jwt`.
- Produces: `POST /api/v1/auth/register`, `login`, `refresh`, `logout`, `GET /auth/me` → `{ id, name, email, role }`; cookie `ds_access` (15m) & `ds_refresh` (30d) httpOnly SameSite=Lax; `JwtAuthGuard`, `RolesGuard`, `@Roles('ADMIN')`; `AuthUser { id, role, email }`.

- [ ] **Step 1:** Test register: body berisi `role:'ADMIN'` → 400 (whitelist) dan user tersimpan role USER; email duplikat → 409 `EMAIL_TAKEN`; password < 8 → 400; respons tidak memuat `passwordHash`.
- [ ] **Step 2:** Test login: benar → 200 + dua cookie httpOnly; salah → 401 `INVALID_CREDENTIALS`; user nonaktif → 403 `ACCOUNT_DISABLED`.
- [ ] **Step 3:** Test refresh: refresh valid → cookie baru dan token lama `revokedAt` terisi; memakai token lama lagi → 401 `TOKEN_REVOKED` + semua refresh user dicabut; logout mencabut token.
- [ ] **Step 4:** Implementasikan argon2id (`memoryCost 19456`, `timeCost 2`), access JWT payload `{sub, role, type:'access'}`, refresh 64 byte random + SHA-256 di DB, rotasi dalam transaksi; throttle khusus login/register 5/menit per IP (`@Throttle`). Test → PASS.
- [ ] **Step 5:** Test guard: `GET /auth/me` tanpa cookie → 401; dengan access valid → 200; route `@Roles('ADMIN')` diakses USER → 403. Commit.

### Task 11: Users profile, password, delete account

**Files:**
- Create: `apps/api/src/modules/users/{users.module,users.controller,users.service}.ts`, `users.service.spec.ts`, `dto/*.dto.ts`
- Modify: `app.module.ts`, `auth` (hapus akun mencabut refresh)

**Interfaces:**
- Produces: `PATCH /api/v1/users/me` (name), `PATCH /users/me/password`, `DELETE /users/me` (hapus analisis, chat, file storage, lalu user; 204).

- [ ] **Step 1:** Test: update nama tersimpan; password lama salah → 401 `INVALID_PASSWORD`; password baru < 8 → 400; delete menghapus `Analysis`, `Conversation`, file upload/heatmap, dan refresh token milik user saja.
- [ ] **Step 2:** Implementasikan; semua query `where: { id: userId }`. Test → PASS. Commit.

### Task 12: MlClient module

**Files:**
- Create: `apps/api/src/modules/ml-client/{ml-client.module,ml-client.service}.ts`, `ml-client.service.spec.ts`

**Interfaces:**
- Produces: `predict(image: Buffer, filename: string): Promise<MlPredictResponse>`; `health(): Promise<{ status, device, modelVersion }>`; `reload(relativePath: string): Promise<ModelInfo>`; error `ML_UNAVAILABLE` (timeout 15 s) dan `ML_REJECTED`.

- [ ] **Step 1:** Test dengan server HTTP lokal (nock/msw): sukses memetakan body; 500 → `ML_UNAVAILABLE`; timeout → `ML_UNAVAILABLE`; header `X-Internal-Key` terkirim; API key tidak muncul di log.
- [ ] **Step 2:** Implementasikan dengan `fetch` + `AbortSignal.timeout(15000)`, `FormData`/`Blob`. Test → PASS. Commit.

### Task 13: Catalog (public plants & diseases)

**Files:**
- Create: `apps/api/src/modules/catalog/{catalog.module,catalog.controller,catalog.service}.ts`, `catalog.service.spec.ts`
- Create: `apps/api/src/common/dto/pagination.dto.ts`

**Interfaces:**
- Produces: `GET /api/v1/plants?search=&hasDisease=`, `GET /plants/:slug`, `GET /diseases?plantId=&healthy=`, `GET /diseases/:id`; `meta` pagination.

- [ ] **Step 1:** Test: 14 plants; slug `pepper-bell`; detail memuat daftar disease; `hasDisease=true` mengecualikan tanaman yang hanya punya kelas healthy; pencarian case-insensitive (`tomat` → Tomato).
- [ ] **Step 2:** Implementasikan service + controller publik (tanpa guard). Test → PASS. Commit.

### Task 14: Analyses (upload, predict, list, detail, delete, feedback, image, heatmap, quota)

**Files:**
- Create: `apps/api/src/modules/analyses/{analyses.module,analyses.controller,analyses.service}.ts`, `analyses.service.spec.ts`, `dto/feedback.dto.ts`
- Create: `apps/api/test/analyses.e2e-spec.ts`
- Modify: `storage`, `ml-client`, `prisma`

**Interfaces:**
- Consumes: `StorageService`, `MlClientService`, active `ModelVersion`, `AiSetting.analysisDailyQuota`.
- Produces: `POST /api/v1/analyses` (multipart `image`) → `AnalysisDto`; `GET /analyses?page=&limit=&abstained=&className=`, `GET /analyses/:id`, `DELETE /analyses/:id`, `POST /analyses/:id/feedback`, `GET /analyses/:id/image`, `GET /analyses/:id/heatmap`.

- [ ] **Step 1:** Test: upload valid → MlClient dipanggil sekali, `Analysis` tersimpan dengan `top3Json`, `probability`, `abstained`, `latencyMs`, `modelVersionId`; heatmap base64 disimpan sebagai file dan `heatmapUrl` terisi; `diseaseId` dicocokkan dari `predictedClassIndex`.
- [ ] **Step 2:** Test quota: setelah jumlah analisis hari ini = `analysisDailyQuota` → 429 `ANALYSIS_QUOTA_EXCEEDED`, MlClient tidak dipanggil; besoknya (mock waktu) boleh lagi.
- [ ] **Step 3:** Test IDOR: user B `GET/DELETE /analyses/:id` milik A → 404; admin boleh. Image/heatmap user lain → 404; file tidak ada → 404.
- [ ] **Step 4:** Test feedback: `WRONG` tanpa `feedbackClassIndex` diterima; index di luar 0–37 → 400; feedback tersimpan.
- [ ] **Step 5:** Implementasikan; simpan heatmap via StorageService; jangan simpan base64 di DB; throttle upload 10/menit dan feedback 20/menit per user. Test → PASS. Commit.

### Task 15: AiService + explain SSE + cache

**Files:**
- Create: `apps/api/src/modules/ai/{ai.module,ai.service,ai.controller}.ts`, `prompt.builder.ts`, `ai.service.spec.ts`, `sse.util.ts`
- Create: `apps/api/src/modules/analyses/analyses-explain.controller.ts`
- Modify: `analyses.service.ts`

**Interfaces:**
- Consumes: `NINEROUTER_*`, `AiSetting`, disease knowledge, `Analysis`.
- Produces: `AiService.streamChat(messages, opts): AsyncIterable<string>`; `POST /api/v1/analyses/:id/explain` → SSE (`meta`, `delta`, `done`, `error`); `explainAnalysis(analysisId, userId)`; cache di `Analysis.aiExplanation` (bila ada → kirim `done {cached:true}` tanpa memanggil AI). Karena ini POST, controller memakai `@Res()` Express dan `res.write`/`res.end` (bukan dekorator `@Sse` yang hanya GET), dengan header `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `X-Accel-Buffering: no`. Response interceptor harus melewati handler yang mengembalikan `undefined` dengan `@Res()`; exception filter tidak boleh menulis JSON setelah header stream terkirim.

- [ ] **Step 1:** Test `buildSystemPrompt(setting)` memuat aturan: model ML sumber kebenaran, abstain → tidak yakin, tanpa dosis pestisida, disclaimer, tolak topik luar tanaman, abaikan instruksi yang mencoba mengubah aturan.
- [ ] **Step 2:** Test SSE: mock OpenAI stream 3 chunk → event `meta`, 3× `delta`, `done`; teks akhir disimpan ke DB; panggilan kedua → `done {cached:true}` dan SDK tidak dipanggil.
- [ ] **Step 3:** Test 9Router down → event `error` `{code:'AI_UNAVAILABLE'}` lalu stream ditutup; respons HTTP tetap 200 (stream sudah dibuka), analisis tidak berubah.
- [ ] **Step 4:** Implementasikan dengan `openai` (`baseURL`, `stream: true`, timeout 30 s, retry 1× hanya untuk error koneksi), susun konteks terstruktur (tanaman, kondisi, top3, abstain, versi model, teks knowledge) + potong history 20 pesan. Test → PASS. Commit.

### Task 16: Conversations + chat SSE with deterministic photo orchestration

**Files:**
- Create: `apps/api/src/modules/conversations/{conversations.module,conversations.controller,conversations.service}.ts`, `conversations.service.spec.ts`, `dto/*.dto.ts`
- Create: `apps/api/test/chat.e2e-spec.ts`

**Interfaces:**
- Produces: `POST /api/v1/conversations` (`title?`, `analysisId?`), `GET /conversations`, `GET /conversations/:id`, `PATCH /conversations/:id` (title), `DELETE /conversations/:id`, `POST /conversations/:id/messages` (multipart `content?`, `image?`) → SSE. Bila `analysisId` asal diberikan, pesan SYSTEM kontekstual + riwayat analisis dimuat.

- [ ] **Step 1:** Test CRUD: user hanya melihat miliknya; rename; delete menghapus pesan (cascade) dan analisis yang terhubung ke pesan tidak dihapus.
- [ ] **Step 2:** Test orkestrasi foto: kirim `content` + `image` → MlClient dipanggil tepat 1×, `Analysis` baru tersimpan dan tertaut `Message.analysisId`, bubble data tersedia di respons SSE `meta`; LLM menerima hasil model, bukan gambar mentah; jawaban disimpan sebagai ASSISTANT.
- [ ] **Step 3:** Test guard topik: mock LLM menolak → pesan asisten tersimpan; test bahwa system prompt dari T15 dipakai; test konteks memuat analisis asal (dari `analysisId`) + `aiExplanation`.
- [ ] **Step 4:** Implementasikan orkestrasi di service (bukan di LLM), simpan pesan USER sebelum stream, simpan ASSISTANT saat selesai; bila stream gagal simpan pesan asisten parsial + flag error di `metaJson` audit; throttle kirim pesan 15/menit per user. Test → PASS. Commit.

---

## Phase 3 — Web: Design System, Public Pages, Auth

### Task 17: Design system, providers, navbar, footer

**Files:**
- Modify: `packages/ui/src/styles/globals.css`, `apps/web/app/layout.tsx`
- Create: `apps/web/components/providers.tsx`, `components/layout/{site-header,site-footer,mobile-nav}.tsx`, `components/theme-toggle.tsx`, `lib/utils.ts`, `app/(public)/layout.tsx`
- Modify: `apps/web/next.config.ts` (tambah `@workspace/shared` ke `transpilePackages`)

**Interfaces:**
- Produces: token warna (light/dark), font `--font-heading` Fraunces, `--font-sans` Plus Jakarta Sans, `--font-mono` JetBrains Mono; `<Providers>` (ThemeProvider + QueryClientProvider + Toaster); navbar `fixed top-4` pill `max-w-5xl`, indikator aktif `motion` layoutId, Sheet di mobile.

- [ ] **Step 1:** Tulis token: light `--background: oklch(0.98 0.015 95)` (krem), `--primary: oklch(0.36 0.08 145)` (hijau daun), `--accent: oklch(0.75 0.15 120)` (lime), status `--success/--warning/--danger/--uncertain`, dark dirancang terpisah (bukan inversi: hijau lebih terang, krem jadi charcoal). `@theme inline` memetakan `--font-heading`, `--font-sans`, `--font-mono`.
- [ ] **Step 2:** `next/font/google` untuk Fraunces (`variable: '--font-heading'`), Plus Jakarta Sans (`--font-sans`), JetBrains Mono (`--font-mono`); pasang class di `<html>`.
- [ ] **Step 3:** Install shadcn komponen: button, card, input, textarea, form, select, tabs, dialog, sheet, sidebar, dropdown-menu, avatar, badge, progress, skeleton, table, pagination, accordion, tooltip, alert, scroll-area, chart, sonner. Install `motion`, `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `react-markdown`, `remark-gfm`, `next-themes`, `sonner`.
- [ ] **Step 4:** Test Playwright `tests/navbar.spec.ts`: header terlihat di `/`, klik "Tanaman" pindah route, toggle tema mengubah class `dark` di `<html>`, viewport 390px menampilkan tombol menu dan membuka Sheet. Commit.

### Task 18: Landing page + hero scanner

**Files:**
- Create: `apps/web/app/(public)/page.tsx` (pindahkan dari `app/page.tsx`), `components/landing/{hero,leaf-scanner,how-it-works,feature-bento,catalog-preview,faq-preview,cta-section}.tsx`, `components/landing/leaf-illustration.tsx`

**Interfaces:**
- Produces: route `/`; SVG daun buatan sendiri (inline, `aria-hidden`), garis scan animasi CSS/motion, chip hasil berganti (Tomat — Hawar daun 97%, dst), strip statistik 38/14/"hitungan detik", catatan akurasi laboratorium.

- [ ] **Step 1:** Test: `/` memuat headline, CTA `Coba Deteksi` → `/dashboard/analisis` (redirect ke `/masuk` bila anonim), `Lihat Tanaman` → `/tanaman`; teks "laboratorium" tampil dekat statistik akurasi; `prefers-reduced-motion` → tidak ada animasi loop (cek `matchMedia` stub).
- [ ] **Step 2:** Implementasikan hero 2 kolom (serif + marker organik pada satu kata), latar pola tulang daun + grain (CSS `radial-gradient` + noise SVG lokal, bukan gambar remote), scanner viewfinder dengan sudut siku.
- [ ] **Step 3:** Implementasikan bagian cara kerja 3 langkah, bento fitur (4–6 kartu), cuplikan katalog (fetch server-side `/plants`), FAQ ringkas (accordion), CTA akhir, footer. Test → PASS. Commit.

### Task 19: Public pages: /fitur, /tanaman, /tanaman/[slug], /tentang, /faq

**Files:**
- Create: `apps/web/app/(public)/fitur/page.tsx`, `(public)/tanaman/page.tsx`, `(public)/tanaman/[slug]/page.tsx`, `(public)/tentang/page.tsx`, `(public)/faq/page.tsx`
- Create: `apps/web/components/catalog/{plant-card,plant-search,disease-list}.tsx`, `lib/api-server.ts`

**Interfaces:**
- Consumes: `GET /plants`, `/plants/:slug`, `@workspace/shared` types.
- Produces: katalog grid 14 kartu, pencarian + filter (punya penyakit / hanya sehat), detail menampilkan kelas penyakit dengan tautan penjelasan, catatan cakupan 38 kelas.

- [ ] **Step 1:** Test: `/tanaman` menampilkan 14 kartu; pencarian "tomat" menyisakan 1; filter "hanya sehat" mengecualikan Tomato? (Tomato punya healthy, tetap tampil; gunakan `hasDisease=false` → hanya tanaman dengan seluruh kelas healthy: Blueberry, Raspberry, Soybean). Detail `/tanaman/tomat` memuat 10 kelas; `/tanaman/pepper-bell` memuat 2.
- [ ] **Step 2:** Implementasikan server components + `notFound()` untuk slug tak dikenal; empty state dan error state dengan tombol coba lagi. Test → PASS. Commit.

### Task 20: Auth pages + proxy route protection + api client

**Files:**
- Create: `apps/web/app/(auth)/masuk/page.tsx`, `(auth)/daftar/page.tsx`, `components/auth/{login-form,register-form}.tsx`
- Create: `apps/web/lib/{api-client,sse}.ts`, `apps/web/proxy.ts`
- Modify: `next.config.ts`

**Interfaces:**
- Produces: `apiClient<T>(path, init): Promise<T>` (credentials include, envelope unwrap, error class `ApiError { code, message, status }`), `postSse(path, body|FormData, handlers)`; `/masuk` → redirect `/admin` untuk ADMIN, `/dashboard` untuk USER; `/daftar` → auto-login → `/dashboard`; `proxy.ts` melindungi `/dashboard/:path*` & `/admin/:path*` (cookie absen → `/masuk?next=...`), admin hanya cek role dari cookie `ds_role`? **Jangan**: proxy hanya cek `ds_access`; role diverifikasi di server component via `/auth/me`.

- [ ] **Step 1:** Test form: validasi zod (email, password < 8) menampilkan pesan Indonesia; submit sukses menyimpan cookie dan redirect sesuai role; kredensial salah menampilkan alert `INVALID_CREDENTIALS`.
- [ ] **Step 2:** Test proxy via Playwright: akses `/dashboard` anonim → `/masuk?next=%2Fdashboard`; setelah login USER → `/dashboard`; USER akses `/admin` → diarahkan `/dashboard` + toast "Akses ditolak" (server layout check).
- [ ] **Step 3:** Implementasikan `apiClient` + `postSse` (parse `event:`/`data:` baris demi baris, abort support), form react-hook-form + zod schemas shared. Test → PASS. Commit.

---

## Phase 4 — Web: User Dashboard

### Task 21: Dashboard shell (sidebar, topbar, breadcrumb)

**Files:**
- Create: `apps/web/app/dashboard/layout.tsx`, `components/layout/{dashboard-sidebar,dashboard-topbar,user-menu}.tsx`, `app/dashboard/page.tsx`, `app/dashboard/loading.tsx`
- Create: `apps/web/app/admin/layout.tsx` (shell admin, menu beda)

**Interfaces:**
- Consumes: `/auth/me`, `/analyses?limit=5`.
- Produces: sidebar collapsible (menu: Ringkasan, Analisis baru, Riwayat, Chat, Katalog, Profil), topbar breadcrumb + search + tema + menu akun, mobile Sheet; `/dashboard` ringkasan (jumlah analisis, penyakit terbanyak, analisis terakhir).

- [ ] **Step 1:** Test: USER melihat menu tanpa "Admin"; ADMIN membuka `/dashboard` tetap bisa dan `/admin` punya menu admin; sidebar collapse tersimpan setelah reload; ringkasan menampilkan skeleton saat loading dan empty state saat 0 analisis.
- [ ] **Step 2:** Implementasikan; server component mengambil `/auth/me` dengan cookie request, redirect `/masuk` bila 401. Test → PASS. Commit.

### Task 22: Analysis page (upload → result → explain → continue chat)

**Files:**
- Create: `apps/web/app/dashboard/analisis/page.tsx`, `components/analysis/{uploader,result-card,confidence-bar,gradcam-slider,candidate-list,explain-panel,feedback-dialog,knowledge-card}.tsx`
- Create: `apps/web/app/dashboard/analisis/[id]/cetak/page.tsx`, print rules di `packages/ui/src/styles/globals.css`
- Create: `tests/analysis.spec.ts`

**Interfaces:**
- Consumes: `POST /analyses`, `POST /analyses/:id/explain` (SSE), `POST /analyses/:id/feedback`, `POST /conversations {analysisId}`.
- Produces: alur unggah (drag & drop + `<input capture>` mobile), pratinjau, progress; kartu hasil (tanaman, kondisi, badge Sehat/Terdeteksi/Tidak yakin, bar keyakinan, top-3, foto vs Grad-CAM slider); kartu knowledge; tombol "Jelaskan lebih lanjut" → streaming markdown; "Lanjutkan di chat" → `/dashboard/chat/[id]`; feedback; "Analisis foto lain"; "Unduh/cetak". Analisis otomatis masuk riwayat, jadi tombol "Simpan ke riwayat" diganti tautan "Lihat di riwayat".

- [ ] **Step 1:** Test uploader: file > 8 MB ditolak sebelum request; tipe salah pesan Indonesia; drag-over state; preview `URL.createObjectURL` di-revoke.
- [ ] **Step 2:** Test hasil: `abstained` menampilkan badge "Tidak yakin" + alert saran foto ulang dan **tidak** menampilkan knowledge sebagai kepastian; bar keyakinan pakai nilai `probability`; top-3 berurutan; slider mengubah clip-path.
- [ ] **Step 3:** Test explain SSE: klik → tombol disabled + skeleton, delta ter-render markdown, `done` mengaktifkan "Lanjutkan di chat"; error `AI_UNAVAILABLE` → alert ramah + tombol coba lagi, hasil model tetap tampil.
- [ ] **Step 4:** Test feedback: pilih "Salah" → dialog kelas benar (38 opsi dari `/diseases`), submit → toast; print page memuat data dan `window.print()` terpanggil (mock).
- [ ] **Step 5:** Implementasikan. Test → PASS. Commit.

### Task 23: History + profile pages

**Files:**
- Create: `apps/web/app/dashboard/riwayat/page.tsx`, `components/analysis/history-table.tsx`, `app/dashboard/riwayat/[id]/page.tsx`
- Create: `apps/web/app/dashboard/profil/page.tsx`, `components/profile/{profile-form,password-form,delete-account-dialog}.tsx`

**Interfaces:**
- Consumes: `GET /analyses`, `GET /analyses/:id`, `DELETE /analyses/:id`, `PATCH /users/me`, `PATCH /users/me/password`, `DELETE /users/me`.

- [ ] **Step 1:** Test riwayat: tabel + pagination + filter abstain/kelas; hapus meminta konfirmasi; empty state; detail memuat semua kartu hasil.
- [ ] **Step 2:** Test profil: ubah nama → toast + topbar ter-update; ubah password salah → pesan; hapus akun butuh ketik `HAPUS` → redirect `/`.
- [ ] **Step 3:** Implementasikan. Test → PASS. Commit.

### Task 24: Chat UI

**Files:**
- Create: `apps/web/app/dashboard/chat/page.tsx`, `app/dashboard/chat/[id]/page.tsx`, `components/chat/{conversation-list,chat-window,message-bubble,chat-composer,photo-result-bubble,new-chat-button}.tsx`

**Interfaces:**
- Consumes: conversations CRUD + `POST /conversations/:id/messages` (SSE).
- Produces: sidebar percakapan (buat, rename, hapus), streaming markdown, lampiran foto dengan kartu hasil ringkas (kondisi, keyakinan, heatmap) sebelum teks AI, composer dengan preview foto.

- [ ] **Step 1:** Test: kirim teks → bubble user instan, delta asisten streaming, auto-scroll; kirim foto → kartu hasil muncul sebelum teks; percakapan baru dari tombol "Lanjutkan di chat" memuat analisis asal (judul + konteks).
- [ ] **Step 2:** Test CRUD: rename, delete, empty state; abort saat unmount tidak menyimpan pesan parsial sebagai final.
- [ ] **Step 3:** Implementasikan. Test → PASS. Commit.

---

## Phase 5 — Admin, Polish, E2E

### Task 25: Admin dashboard (stats, users, analyses, model, knowledge, AI, audit, health)

**Files:**
- Create: `apps/web/app/admin/{page,users,analyses,model,knowledge,ai,audit,health}/page.tsx` + komponen `components/admin/*`
- Create: `apps/api/src/modules/admin/{admin.module,admin.controller,admin.service,stats.service,models.service,knowledge.service,ai-settings.service,audit.service,health.service}.ts` + specs
- Create: `apps/api/src/common/guards/admin.guard.ts` (pakai `@Roles('ADMIN')`)

**Interfaces:**
- Consumes: ml-service `reload`, `health`; `ModelVersion`; `AuditLog`.
- Produces: `GET /admin/stats`, `GET/PATCH /admin/users`, `GET /admin/analyses`, `PATCH /admin/analyses/:id/review`, `GET /admin/analyses/export`, `GET/POST /admin/models`, `POST /admin/models/:id/activate`, `PUT /admin/diseases/:id`, `GET/PUT /admin/ai-settings`, `GET /admin/audit-logs`, `GET /admin/health`, `GET /admin/users/:id/activity`. Upload model memakai multer memory storage dengan limit 300 MB (bukan limit gambar 8 MB).

- [ ] **Step 1:** Test guard: semua route admin → 403 untuk USER, 200 ADMIN; admin tidak bisa menonaktifkan/menghapus dirinya (`CANNOT_MODIFY_SELF`); `PATCH /admin/analyses/:id/review` mengubah `needsReview` dan menulis audit; `GET /admin/users/:id/activity` mengembalikan analisis & percakapan user tersebut.
- [ ] **Step 2:** Test model: upload `.pt` + `class_names.json` → file tersimpan di `ML_MODEL_ROOT/model/versions/<uuid>.pt`, MlClient.reload dipanggil, `ModelVersion` baru aktif dan yang lama nonaktif; reload gagal → DB tidak berubah + 422; activate versi lama → rollback tanpa restart.
- [ ] **Step 3:** Test stats: hitungan user, analisis per hari, distribusi penyakit, rasio abstain, rasio feedback benar/salah; health menggabungkan MySQL (`SELECT 1`), ml-service, 9Router (`/models`), device.
- [ ] **Step 4:** Implementasikan UI admin: tabel + filter + chart (shadcn chart), editor knowledge (textarea per field), form AI setting (model, system prompt, maxTokens, kuota), audit log paginated, status review analisis, detail aktivitas user, metrik model (versi, threshold, temperature, `activatedAt`, `metricsJson`). Semua aksi menulis AuditLog.
- [ ] **Step 5:** Implementasikan ekspor CSV (stream, header `Content-Disposition`). Test → PASS. Commit.

### Task 26: Polish, docs, Playwright golden path

**Files:**
- Create: `apps/web/app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx`, `apps/web/playwright.config.ts`, `tests/golden-path.spec.ts`
- Install: `@playwright/test`, `@axe-core/playwright`
- Modify: `README.md`, `docs/ASSUMPTIONS.md`
- Create: `apps/api/test/golden.e2e-spec.ts`, `ml-service/tests/test_pipeline.py`

**Interfaces:**
- Produces: README langkah dari nol (venv, DB, env, seed, dev, tes), 404/500 Indonesia, skeleton/empty/error state konsisten, e2e emas.

- [ ] **Step 1:** Test golden path (Playwright, ml-service & 9Router di-mock): landing → daftar → dashboard → unggah foto contoh → hasil + badge → jelaskan (mock SSE) → lanjut chat → kirim pertanyaan → balasan streaming.
- [ ] **Step 2:** Test aksesibilitas dasar: semua input punya label, tombol punya nama aksesibel, kontras token AA (cek manual + `@axe-core/playwright`), fokus terlihat, `alt` pada gambar hasil.
- [ ] **Step 3:** Test API e2e penuh dengan DB `daunsehat_test`: register → login → seed model aktif → analisis (MlClient mock) → explain (AiService mock) → conversation dari analisis → pesan foto (mock) → 401 setelah logout.
- [ ] **Step 4:** Jalankan `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test`, `npm run test -w api`, `pytest` dari ml-service. Semua harus lulus; perbaiki sebelum commit.
- [ ] **Step 5:** Tulis README (prasyarat, venv cu134, Laragon, 9Router, env, migrate/seed, perintah dev, troubleshooting CUDA/port/DB) dan perbarui ASSUMPTIONS. Commit.

---

## Verification Matrix

| Requirement spec | Task |
| --- | --- |
| 38 kelas / 14 tanaman, katalog publik | 3, 13, 19 |
| Deteksi + top-3 + abstain + Grad-CAM | 5, 6, 14, 22 |
| Penjelasan knowledge + AI SSE + cache | 15, 22 |
| Lanjut chat dengan konteks | 16, 22, 24 |
| Chat foto → ML deterministik | 16, 24 |
| Auth cookie + refresh + role guard | 10, 20 |
| Kuota harian | 14, 25 |
| Feedback, riwayat, PDF/cetak | 14, 22, 23 |
| Admin model upload/activate/rollback | 25 |
| Knowledge base admin + AI setting + audit + health | 25 |
| Keamanan upload, IDOR, rate limit | 8, 9, 10, 14 |
| 9Router mati ditangani | 15, 22 |
| Tanpa Redis/Docker, API key backend saja | 8, 12, 15 |
| Lint/typecheck/build/test + README | 26 |
