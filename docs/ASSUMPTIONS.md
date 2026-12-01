# ASSUMPTIONS

Catatan keputusan saat implementasi. Ditinjau pemilik proyek/pakar bila perlu.

## Environment (terverifikasi 2026-12-01)

- Windows, Node.js 26.13.0, npm 12.2.0, Next.js 16.4.6, React 19.3.1, NestJS 12.
- Python 3.15.2, venv `ml-service/.venv`, torch 2.15.0+cu134, torchvision 0.29.2+cu134.
- GPU NVIDIA RTX 5060 8 GB, compute capability 12.0, driver 621.40, cuDNN 92600.
- MySQL Laragon 8.4.3 (`D:\laragon\bin\mysql\mysql-8.4.3-winx64`), port 3306, user `root` tanpa password. Database `daunsehat` dibuat (utf8mb4).
- 9Router aktif di `http://localhost:20128` (HTTP 200 pada `/v1/models`).
- Model: `ml-service/model/active/plantvillage_resnet50.pt` (94,7 MB). Checkpoint `dict` berisi `state_dict`, `class_names`, `img_size` (224), `arch` (resnet50), `temperature` (1.2209801450016544), `confidence_threshold` (0.7). `fc.1.weight` = [38, 2048]. Forward GPU bf16 ± 300 ms termasuk warmup.

## Keputusan

1. **Path model**: spec menyebut `ml-service/models/active`; aktual `ml-service/model/active`. Ikuti aktual.
2. **Versi Python**: 3.15.2 dipakai karena tersedia; wheel cu134 cp315 ada. Bila mesin lain tidak punya, gunakan 3.12/3.13 dan sesuaikan `requirements.txt`.
3. **Nama kelas mengandung spasi dan karakter khusus** (`Corn___Cercospora_leaf_spot Gray_leaf_spot`, `Pepper,_bell___Bacterial_spot`). Parsing memakai pemisah `___`; slug tanaman = lowercase, koma dibuang, spasi → `-` (contoh `pepper-bell`).
4. **Kuota**: `AiSetting.dailyQuota` untuk permintaan AI; `AiSetting.analysisDailyQuota` (default 20) untuk analisis. Dihitung dari tabel `Analysis`/`Message` per hari, bukan Redis.
5. **PDF**: cetak halaman (`window.print()`), bukan library PDF. Spec mengizinkan "PDF atau cetak".
6. **Proteksi rute Next**: `proxy.ts` (Next 16 menggantikan `middleware.ts`); hanya memeriksa cookie, otorisasi di Nest.
7. **Refresh token**: nilai acak 64 byte, disimpan sebagai SHA-256; rotasi setiap refresh; token lama dicabut. Cookie `ds_access` (15 menit) dan `ds_refresh` (30 hari), `httpOnly`, `SameSite=Lax`, `Secure` hanya di produksi.
8. **Model upload admin**: file `.pt` + `class_names.json` divalidasi di ml-service saat reload (jumlah kelas cocok, forward dummy sukses). `ModelVersion.filePath` relatif ke `ML_MODEL_ROOT`; traversal ditolak.
9. **Grad-CAM**: hook `layer4` (7×7×2048), hitung fp32, buang gradien, normalisasi 0–1, upsample 224, colormap, overlay pada foto asli. Disimpan PNG di `apps/api/storage/heatmaps`.
10. **Re-encode gambar**: `sharp.rotate().resize(..., fit: 'inside', withoutEnlargement: true).jpeg({ quality: 90 })` atau webp sesuai input; EXIF/GPS hilang.
11. **Basis pengetahuan**: teks Indonesia awal adalah draf otomatis, ditandai di UI admin "Draf — perlu tinjauan pakar".
12. **Tema**: krem hangat + hijau daun; heading Fraunces, body Plus Jakarta Sans, angka JetBrains Mono via `next/font/google`.
13. **9Router**: SDK `openai` dengan `baseURL` env; model default diambil dari `NINEROUTER_MODEL`; API key tidak pernah ke klien/log.
14. **Abstain**: ambang dari checkpoint, bukan env. UI menampilkan badge "Tidak yakin" dan saran foto ulang; penjelasan AI tetap boleh diminta tetapi wajib menyebut ketidakpastian.
15. **Seed admin**: dari `ADMIN_EMAIL`/`ADMIN_PASSWORD`; bila kosong, seed gagal dengan pesan jelas (tidak membuat password default).
16. **Riwayat otomatis**: setiap `POST /analyses` langsung tersimpan dan tampil di riwayat; tombol "Simpan ke riwayat" pada spec diganti tautan "Lihat di riwayat".
17. **Tambahan field untuk kebutuhan admin**: `Analysis.needsReview` (tandai review), `ModelVersion.activatedAt` dan `metricsJson` (metrik model). Tidak mengubah alur inti.
18. **Notifikasi in-app tidak dibuat** karena spec menyebutnya opsional; toast (sonner) dipakai untuk umpan balik aksi.

## Update implementasi (2026-12-01)

- Task 1-25 selesai bertahap dengan commit per task. Task 26 (polish/e2e penuh) dikerjakan parsial: halaman 404/error/global-error ditambahkan, README diperbarui, checks utama dijalankan.
- Admin API/web ditambahkan secara pragmatis; beberapa pengujian e2e admin detail dari plan belum ditulis.
- Verifikasi yang dijalankan saat ini: `npm run typecheck --workspace=api` PASS, `npm run test --workspace=api` 64/64 PASS, `npm run typecheck -w web` PASS, `npm run lint -w web` PASS, `npm run build -w web` PASS.
- Belum dijalankan penuh di sesi ini: `npm run test:e2e -w web` penuh, `npm run test:e2e --workspace=api` (e2e), `pytest` ml-service, golden path Playwright sesuai Task 26.
