# DaunSehat — Design

**Date:** 2026-12-01
**Source spec:** `Prompt Pembuatan Web DaunSehat Deteksi Penyakit Tanaman.md`

## Intent

Web app deteksi penyakit daun dari foto. Model PyTorch `plantvillage_resnet50.pt` (38 kelas, 14 tanaman) menjadi satu-satunya sumber diagnosis. AI (9Router) hanya menjelaskan hasil model, tidak mendiagnosis sendiri. Pengguna dapat melanjutkan hasil analisis ke chat, dan chat dapat menerima foto baru yang tetap dianalisis model ML.

Nilai jual yang jujur: model dilatih pada PlantVillage (foto laboratorium). Akurasi 99,6% adalah batas atas dataset, bukan jaminan lapangan. UI wajib menampilkan keyakinan, top-3, status abstain (< 0,70), dan disclaimer "bukan diagnosis final".

## Goals

- Alur inti: unggah foto → prediksi top-3 + Grad-CAM → penjelasan basis pengetahuan → penjelasan AI streaming → lanjut chat dengan konteks.
- Chat multi-turn dengan lampiran foto; backend memanggil ML secara deterministik sebelum LLM.
- Katalog publik 38 kelas / 14 tanaman dari data seed.
- Auth cookie httpOnly + refresh rotation, role USER/ADMIN, admin dari seed.
- Dashboard pengguna dan admin (statistik, model aktif/rollback, basis pengetahuan, AI setting, audit, health).
- Semua lokal Windows: MySQL Laragon, tanpa Redis, tanpa Docker, tanpa layanan berbayar.

## Non-goals

- Bukan diagnosis final atau pengganti penyuluh pertanian.
- Tidak melayani tanaman di luar 38 kelas.
- Tidak ada rekomendasi dosis pestisida spesifik.
- Tidak ada vision LLM sebagai penentu penyakit.
- Tidak ada multi-tenant, billing, mobile app, atau deployment cloud.

## Anti-goals

- UI yang menampilkan angka akurasi laboratorium sebagai jaminan lapangan.
- AI yang membantah/mengarang diagnosis berbeda dari model.
- Frontend memegang API key atau mengakses MySQL langsung.
- Menambah Redis/Docker demi "arsitektur modern".

## Constraints (dari spec, verbatim nilai penting)

- Port: web 3000, api 4000, ml 8000, MySQL 3306, 9Router 20128.
- Endpoint `/api/v1`, envelope `{ success: true, data, meta? }` / `{ success: false, error: { code, message, details? } }`.
- Upload: JPG/PNG/WEBP, maks 8 MB, magic bytes, re-encode `sharp`, nama uuid.
- Model: ResNet50, `fc = Sequential(Dropout(0.3), Linear(2048, 38))`, input 224, mean/std ImageNet, `softmax(logits / temperature)`, `abstained` bila top-1 < threshold.
- Nilai dari checkpoint: `temperature = 1.2209801450016544`, `confidence_threshold = 0.7`, `img_size = 224`, `arch = resnet50`. Jangan hardcode di kode; baca dari checkpoint/ModelVersion.
- Teks UI dan pesan error: Bahasa Indonesia. Kode/endpoint: Bahasa Inggris.
- Tanpa Redis, tanpa Docker, tanpa cloud berbayar.

## Approaches considered

1. **Spec architecture (dipilih):** Next.js → NestJS → (MySQL/Prisma, ml-service FastAPI, 9Router). Model tetap PyTorch asli, preprocessing identik training, Grad-CAM mudah, GPU NVIDIA terpakai. Biaya: tiga proses + satu bahasa lagi.
2. **ONNX di Node saja:** satu backend, tanpa Python. Ditolak: Grad-CAM butuh hook layer4, konversi ONNX menambah risiko numerik, dan spec melarang tanpa alasan kuat.
3. **Next.js API routes + Prisma:** paling sedikit proses. Ditolak: spec mewajibkan NestJS, versioning, Swagger, guard role, dan pemisahan frontend/backend.

## Decisions (dibuat di sini, bukan dari spec)

- **Model path nyata** `ml-service/model/active/plantvillage_resnet50.pt` (spec menulis `models/active`).
- **Python 3.15.2 + torch 2.15.0+cu134 / torchvision 0.29.2+cu134**, GPU RTX 5060 (cc 12.0), venv `ml-service/.venv`. Fallback CPU didokumentasikan di requirements.
- **Argon2id** untuk password (bukan bcrypt).
- **`proxy.ts`** (bukan `middleware.ts`) untuk proteksi rute Next 16.4.6; proxy hanya cek keberadaan cookie, verifikasi sesungguhnya di Nest guard.
- **SSE lewat POST + fetch stream**, bukan EventSource, karena explain/chat mengirim body.
- **Kuota**: `AiSetting.dailyQuota` = batas permintaan AI per user/hari; `AiSetting.analysisDailyQuota` (default 20) = batas analisis per user/hari. Satu baris setting, bukan tabel baru.
- **PDF**: halaman cetak `/dashboard/analisis/[id]/cetak` + `window.print()` (browser simpan PDF). Tidak menambah puppeteer.
- **Model upload**: file disimpan di `ML_MODEL_ROOT` (`ml-service/model/versions`), `ModelVersion.filePath` relatif terhadap root itu; `/reload` menolak path traversal.
- **Penyimpanan**: `apps/api/storage/{uploads,heatmaps}` di disk, akses hanya via endpoint ber-guard.
- **Markdown chat** dirender dengan `react-markdown` + `remark-gfm`, tanpa `rehype-raw`.
- **Tambahan field admin**: `Analysis.needsReview`, `ModelVersion.activatedAt`, `ModelVersion.metricsJson`.
- **Riwayat otomatis**: analisis langsung tersimpan; tombol "Simpan ke riwayat" menjadi tautan "Lihat di riwayat".
- **Chat context** dipotong ke 20 pesan terakhir + ringkasan analisis terkait.
- **Tests**: Vitest (API), pytest (ML), Playwright (satu alur emas). ML & 9Router di-mock untuk e2e API.

## What is left to the builder

Isi teks Indonesia untuk 38 penyakit (deskripsi, gejala, penyebab, pencegahan, penanganan, keparahan) bertanda "Draf, perlu tinjauan pakar". Detail visual landing/hero mengikuti arah "ilmiah-organik" dan token desain yang ditetapkan di plan.
