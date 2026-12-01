# DaunSehat

Aplikasi web lokal untuk deteksi penyakit daun berbasis gambar (PlantVillage + ResNet50), dengan penjelasan AI melalui 9Router.

## Stack

- **Web**: Next.js 16 (App Router) + TypeScript + Tailwind v4 + shadcn/ui (`apps/web`, :3000)
- **API**: NestJS 12 REST `/api/v1` + Prisma 7 + MySQL (`apps/api`, :4000)
- **ML**: FastAPI + PyTorch ResNet50 (`ml-service`, :8000, internal)
- **AI**: 9Router OpenAI-compatible gateway (:20128, hanya dipanggil backend)

## Prasyarat

- Node.js >= 20.9
- npm >= 10
- MySQL (Laragon) aktif di `127.0.0.1:3306`
- Python 3.11+ untuk `ml-service`
- 9Router berjalan lokal (opsional untuk fitur AI explain/chat; analisis gambar tetap jalan)

## Setup

1. **Install dependensi Node**

   ```bash
   npm install
   ```

2. **Environment**

   Salin `.env.example` ke `.env` di root, lalu isi nilai rahasia/kunci:

   ```bash
   copy .env.example .env
   ```

   Pastikan `DATABASE_URL`, `JWT_*_SECRET`, `ML_INTERNAL_KEY`, `ML_MODEL_ROOT`, dan kredensial 9Router benar.

3. **Database**

   Buat database MySQL `daunsehat`, lalu jalankan migrasi dan seed:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. **ML service (Python venv)**

   ```bash
   cd ml-service
   python -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   ```

   Model aktif: `ml-service/model/active/plantvillage_resnet50.pt`.

5. **Jalankan development**

   Dari root:

   ```bash
   npm run dev
   ```

   Ini menjalankan web (:3000), API (:4000), dan ML (:8000) bersamaan.

## Perintah penting

```bash
npm run lint
npm run typecheck
npm run build
npm run test
npm run test --workspace=api
npm run test:e2e -w web
cd ml-service && .venv\Scripts\python.exe -m pytest -q
```

## Catatan keamanan/perilaku

- Frontend tidak pernah memanggil 9Router atau ML service secara langsung.
- Auth menggunakan JWT access + refresh rotation di cookie `httpOnly`, `SameSite=Lax`.
- Upload gambar: JPG/PNG/WEBP, max 8 MB, validasi magic bytes, re-encode `sharp`.
- Model dapat abstain (`Tidak yakin`) di bawah confidence threshold; UI menampilkan disclaimer bahwa akurasi PlantVillage lab bukan jaminan kondisi lapangan.

## Troubleshooting

- **Port bentrok**: pastikan 3000/4000/8000/3306/20128 sesuai kebutuhan.
- **DB gagal konek**: cek Laragon MySQL aktif dan `DATABASE_URL` benar.
- **ML CUDA error**: service akan fallback sesuai konfigurasi device; pastikan driver/PyTorch CUDA cocok jika ingin GPU.
- **9Router mati**: endpoint analisis gambar tetap bekerja; fitur explain/chat menampilkan pesan error ramah.
