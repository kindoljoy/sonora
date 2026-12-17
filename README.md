---
title: SONORA
emoji: 🎵
colorFrom: yellow
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
short_description: Your Personal Music Space
---

# SONORA — Your Personal Music Space

Pemutar musik web berbasis YouTube Data API v3 dan YouTube IFrame Player API (lihat `SONORA_PRD_v1.1.md`).

| Folder | Isi |
|---|---|
| `frontend/` | React 19 + Vite + Tailwind v4 (SPA) |
| `backend/` | Laravel 13 REST API + Sanctum (cookie SPA) + MySQL/MariaDB — lihat [backend/README.md](backend/README.md) |
| `deploy/` | Konfigurasi Nginx dan script deploy untuk server |

## Development

```powershell
# Terminal 1 — API (butuh MySQL/MariaDB menyala)
cd backend; php artisan serve --port=8000
# Terminal 2 — SPA dengan hot reload (proxy /api dan /sanctum ke port 8000)
cd frontend; npm run dev
```

Buka http://localhost:5173.

## Production (gratis, tanpa kartu): Hugging Face Spaces + TiDB Cloud

Satu image Docker (`Dockerfile`) berisi Laravel **dan** hasil build React, jadi API dan SPA satu domain (cookie sesi Sanctum tanpa CORS). Header YAML di atas README ini adalah konfigurasi Space (`sdk: docker`, port 7860).

1. **TiDB Cloud** → cluster *Starter* (batas pengeluaran $0) → database `sonora`.
2. **Hugging Face** → *New Space* → SDK **Docker** (Blank), hardware *CPU basic* (gratis), **Public**.
3. *Settings → Variables and secrets* pada Space:
   - Variables: `DB_HOST`, `DB_USERNAME`, `SONORA_ADMIN_EMAIL`
   - Secrets: `DB_PASSWORD`, `YOUTUBE_API_KEY` (opsional `APP_KEY`; tanpa itu kunci diturunkan dari `DB_PASSWORD`)
4. Push repo ini ke Space: `git push space main` (password = access token HF dengan izin *write*).
5. Buka `https://<user>-<space>.hf.space` langsung (bukan lewat halaman huggingface.co), **daftar** dengan email `SONORA_ADMIN_EMAIL`, lalu *Restart Space*: akun itu jadi admin.

Space gratis tidur setelah ±48 jam tanpa pengunjung dan bangun lagi saat dibuka.

## Production (gratis): Render + TiDB Cloud

Satu image Docker (`Dockerfile`) berisi Laravel **dan** hasil build React, jadi API dan SPA satu domain (cookie sesi Sanctum tanpa CORS). Layanan gratis Render tidur setelah 15 menit sepi; kunjungan berikutnya butuh ±1 menit untuk bangun.

1. **TiDB Cloud** (tidbcloud.com) → buat cluster *Starter* (gratis) → buat database `sonora` → catat host, user, password (port 4000).
2. **GitHub** → push repo ini.
3. **Render** (render.com, login dengan GitHub) → *New → Blueprint* → pilih repo → `render.yaml` terbaca otomatis → isi nilai rahasia:
   - `DB_USERNAME`, `DB_PASSWORD` — dari TiDB (`DB_HOST` sudah ada di render.yaml; `APP_KEY` dibuat otomatis)
   - `YOUTUBE_API_KEY`
   - `SONORA_ADMIN_EMAIL` — email yang akan kamu daftarkan sebagai admin
4. Setelah deploy, buka URL `*.onrender.com`, **daftar** dengan email di atas, lalu *Manual Deploy → Restart* di Render: akun itu otomatis jadi admin.

Migrasi berjalan otomatis setiap container start (`docker/entrypoint.sh`). Seeder demo tidak pernah dijalankan di production.

## Production (VPS)

Untuk server sendiri (Nginx + PHP 8.4-FPM + MySQL): lihat `deploy/nginx.conf`, `deploy/deploy.sh`, dan `backend/.env.production.example`. Buat admin dengan `php artisan sonora:create-admin`.
