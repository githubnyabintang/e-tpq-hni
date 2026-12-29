# e-tpq-hni

## Pengembang

Sistem ini dikembangkan oleh:

- **Mahabintang Pallawabonang** — [@githubnyabintang](https://github.com/githubnyabintang)
- **Sri Wahyuli** — [@sriwahyuli010103yuli](https://github.com/sriwahyuli010103yuli)

---

## Tentang Sistem

**e-TPQ HNI** adalah sistem informasi berbasis web (*Progressive Web App* / PWA) untuk **TPQ Masjid Hidayatullah Nurul Ilahi** yang dirancang untuk membantu ustadz/pengelola dan orang tua dalam mengelola sesi mengaji, antrean belajar, presensi, progres Iqra dan materi keislaman, serta rekap laporan bulanan secara *real-time* dan *offline-first*.

---

## Fitur Utama

- **Dashboard Ringkas (`Beranda`)**: Menampilkan ringkasan aktivitas harian TPQ, sesi aktif dengan acuan waktu WITA (UTC+8), dan akses cepat ke seluruh modul.
- **Sesi Mengaji & Antrean 3 Zona**: Mengatur alur belajar santri melalui 3 zona (*Zona Misi*, *Zona Siap*, dan *Zona Setor*), pencatatan presensi 5 status (`Hadir`, `Terlambat`, `Izin`, `Sakit`, `Alpa`), pencatatan setoran Iqra (jilid, halaman, baris), penilaian non-punitif (`Mulai Dikenalkan`, `Sedang Dimantapkan`, `Lancar & Lanjut`), bintang adab, serta catatan ustadz.
- **Mode Kios Antrean**: Tampilan layar antrean khusus ruang belajar/masjid yang menampilkan panggilan nama santri secara jelas.
- **Manajemen Santri**: Pengelolaan data santri, klaster jilid (*Dasar*, *Menengah*, *Lanjut*), target harian, serta data kontak wali santri.
- **Majelis & Katalog Materi**: Pengelolaan kelas/majelis, jadwal rutin, ustadz pengampu, serta katalog dan progres materi (`Doa`, `Surah`, `Shalat`, `Adab`).
- **Portal Orang Tua *Real-Time***: Memungkinkan wali santri memantau perkembangan mengaji, kehadiran, bintang adab, dan ketuntasan materi anak secara langsung.
- **Rekap Laporan PDF A4 & WhatsApp**: Menyusun rekap bulanan santri (kehadiran, progres Iqra awal–akhir, total bintang, dan materi tuntas) dalam format siap cetak A4 serta tautan ringkasan ke WhatsApp wali santri.
- **Dukungan Offline-First & PWA**: Dilengkapi *service worker* dan *persistent local cache* Firestore sehingga tetap andal digunakan saat koneksi internet tidak stabil, serta dapat diinstal sebagai aplikasi di perangkat desktop maupun mobile.

---

## Teknologi yang Digunakan

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Backend & Database**: Firebase Authentication (Google Sign-In) & Cloud Firestore (*offline-first persistence* dengan `firestore.rules`)
- **PWA**: `vite-plugin-pwa` (Workbox)

---

## Menjalankan Secara Lokal

### Prasyarat
- Node.js dan npm

### Langkah Instalasi

1. Install seluruh dependensi:
   ```bash
   npm install
   ```
2. Jika menggunakan variabel lingkungan tambahan, salin `.env.example` menjadi `.env` atau `.env.local` dan sesuaikan isinya (`GEMINI_API_KEY`, `APP_URL`), serta pastikan konfigurasi Firebase di `firebase-applet-config.json` sudah sesuai.
3. Jalankan server development:
   ```bash
   npm run dev
   ```
   Aplikasi akan berjalan di `http://localhost:3000/`.

### Script Lainnya

- `npm run lint` — Pengecekan tipe TypeScript (`tsc --noEmit`)
- `npm run build` — Build aplikasi produksi dan aset PWA ke folder `dist/`
- `npx tsx --test src/utils/tpqLogic.test.ts` — Menjalankan unit test logika TPQ
