# SONORA — Backend (Laravel REST API)

Laravel 13 · PHP 8.4 · MariaDB/MySQL · Sanctum (SPA cookie auth) · YouTube Data API v3. Sesuai PRD v1.1 §8–§12.

## Menjalankan (development)

Prasyarat: PHP ≥ 8.3 dan Composer (dipasang via php.new di `~\.config\herd-lite\bin`), serta MariaDB/MySQL (XAMPP).

```powershell
# 1. Nyalakan MySQL/MariaDB (XAMPP Control Panel → MySQL → Start)
# 2. Sekali saja: buat database
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS sonora CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
# 3. Install, migrasi, seed
composer install
php artisan migrate:fresh --seed
# 4. Jalankan API di http://127.0.0.1:8000
php artisan serve --port=8000
```

Frontend (`../frontend`, `npm run dev`) mem-proxy `/api` dan `/sanctum` ke port 8000.

**Akun demo hasil seeder** (khusus development, kata sandi `password`): `admin@sonora.test` (admin) dan `user@sonora.test` (user).

## Tes

```powershell
php artisan test   # SQLite in-memory; YouTube di-mock dengan Http::fake
```

## YouTube

| `.env` | Fungsi |
|---|---|
| `YOUTUBE_DRIVER=fake` | Default. Katalog demo lokal (`config/demo_catalog.php`), tanpa API key |
| `YOUTUBE_DRIVER=youtube` + `YOUTUBE_API_KEY` | YouTube Data API v3 asli (`search.list` 100 unit, `videos.list` 1 unit) |

- API key hanya di server; tidak pernah dikirim ke klien. Batasi key di Google Cloud Console hanya untuk YouTube Data API v3.
- PHP harus punya CA bundle untuk HTTPS (`curl.cainfo` dan `openssl.cafile` di `php.ini`). Tanpanya, setiap panggilan gagal dengan `YT_NETWORK` (di log: "SSL peer certificate … was not OK"). Di komputer ini keduanya diarahkan ke CA bundle Git for Windows.
- Setiap panggilan dicatat di `api_usage_logs` (unit kuota, status, error) untuk dashboard admin.
- Hasil pencarian di-cache (`YOUTUBE_SEARCH_CACHE_MINUTES`). Metadata lagu tersimpan disegarkan bila lebih tua dari 30 hari.
- Video yang embed-nya dimatikan, privat, atau diblokir wilayah (`YOUTUBE_REGION_CODE`) ditandai `available: false` beserta alasannya.

## Autentikasi (SPA)

1. `GET /sanctum/csrf-cookie`
2. `POST /api/login` dengan header `X-XSRF-TOKEN` (nilai cookie `XSRF-TOKEN`)
3. Request berikutnya memakai cookie sesi + header `X-XSRF-TOKEN`.

Akun `suspended` tidak bisa masuk dan sesinya dicabut saat ditangguhkan.

## Endpoint

Semua di bawah `/api`, JSON, error berbentuk `{ message, code?, errors? }`.

| Area | Endpoint |
|---|---|
| Auth | `POST register` · `POST login` · `POST logout` · `POST password/forgot` · `POST password/reset` · `GET user` · `PUT user/profile` · `PUT user/password` · `DELETE user` |
| Cari | `GET search?q=&genre=&duration=&page_token=` · `GET search/suggestions?q=` · `GET/DELETE search/history` · `DELETE search/history/{id}` · `GET songs/{id}` |
| Beranda | `GET collections` · `GET recommendations` |
| Playlist | `GET/POST playlists` · `GET/PUT/DELETE playlists/{id}` · `POST playlists/{id}/songs {video_id}` · `DELETE playlists/{id}/songs/{songId}` · `PUT playlists/{id}/reorder {song_ids}` |
| Favorit | `GET favorites` · `POST favorites {video_id}` · `DELETE favorites/{songId}` |
| Riwayat | `GET history` · `POST history {video_id, listened_seconds}` · `DELETE history` · `DELETE history/{id}` · `GET stats` |
| Pengaturan | `GET/PUT settings` |
| Admin | `GET admin/overview?days=7\|30` · `GET admin/users` · `PUT admin/users/{id} {role,status}` · `GET admin/api-usage` · `GET admin/logs` |

## Aturan yang diterapkan

- **Kepemilikan:** playlist lewat `PlaylistPolicy`; favorit, riwayat, dan pencarian selalu di-query melalui user yang login. Admin pun tidak bisa membuka library pengguna lain.
- **Riwayat (§5.8):** dicatat bila didengar ≥ 30 detik (atau durasi − 1 detik bila lebih pendek). Putaran ulang lagu yang sama dalam 60 detik diabaikan. Pengaturan `historyEnabled=false` menghentikan pencatatan.
- **Admin:** hanya data agregat (`activity_events` tanpa isi konten). Perubahan peran/status dicatat di `admin_logs`. Admin tidak bisa mengubah akunnya sendiri, dan minimal harus ada satu admin aktif.
- **Rate limit:** API 120/menit, pencarian 30/menit, auth 10/menit per IP.
- **Hapus akun:** `DELETE /api/user` (konfirmasi kata sandi) menghapus playlist, favorit, riwayat, dan pengaturan (cascade).

## Catatan

- `duration_seconds` disimpan sebagai INT (detik), bukan VARCHAR seperti contoh PRD §9.2, agar mudah dijumlah/diurutkan.
- Tabel tambahan di luar PRD: `activity_events` (metrik agregat), `curated_collection_songs`. Kolom tambahan `users.status` dan `users.last_active_at`.
- Email reset kata sandi memakai mailer `log` di development (lihat `storage/logs/laravel.log`).
