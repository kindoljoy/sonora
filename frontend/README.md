# SONORA — Frontend (dummy data)

React + Vite + Tailwind CSS v4, sesuai PRD v1.1. Semua data masih dummy; belum ada backend.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

**Login demo:** email apa pun + kata sandi ≥ 6 karakter. Email yang diawali `user` masuk sebagai pengguna biasa (tanpa akses Admin).

## Struktur

| Path | Isi |
|---|---|
| `src/index.css` | Design tokens PRD §18 (CSS variables + `@theme` Tailwind) |
| `src/data/mock.js` | Lagu, playlist, favorit, riwayat, data admin (dummy) |
| `src/api/mockApi.js` | Tiruan endpoint Laravel `/api/*` dengan delay. Ganti isinya dengan `fetch()` saat backend siap |
| `src/store/` | State Zustand: `player` (antrean, shuffle, repeat, sleep timer), `library` (playlist, favorit, riwayat, settings), `auth`, `ui`, `toast` |
| `src/hooks/usePlayerEngine.js` | Mesin pemutar **mock**: memajukan posisi saat status `playing` |
| `src/components/player/VideoStage.jsx` | Placeholder untuk iframe YouTube resmi (min. 200×200, tidak ditutupi UI) |
| `src/pages/` | Beranda, Jelajahi, Now Playing, Library (Playlist/Favorit/Riwayat/Statistik), detail Playlist, Pengaturan, Admin, Auth |

## Skenario uji di data dummy

- Cari `error` di Jelajahi untuk melihat state error pencarian.
- "Halte Terakhir" dan "Velvet Morning" disimulasikan **tidak tersedia** (embed dinonaktifkan / dibatasi wilayah).
- Riwayat dicatat setelah lagu diputar 30 detik (aturan PRD §5.8 yang dipilih).
- State tersimpan di `localStorage`. Gunakan Pengaturan → "Reset data demo" untuk kembali ke awal.

## Langkah integrasi berikutnya

1. Ganti `mockApi.js` dengan client REST ke Laravel (auth Sanctum, `/api/search`, `/api/playlists`, dll.).
2. Ganti `useMockEngine` dengan adapter YouTube IFrame Player API: render iframe di `VideoStage`, teruskan `play/pause/seek/volume` ke player, dan laporkan `onStateChange`/`onError` ke `usePlayer`. Gunakan satu instance iframe yang dipindah antara sidebar, dock mobile, dan Now Playing.
3. Ganti `Artwork` (gradien) dengan `<img src={thumbnailUrl}>`.
