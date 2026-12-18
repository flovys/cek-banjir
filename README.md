# CekBan (Cek Banjir)

Aplikasi web pemantauan titik banjir dan genangan berbasis komunitas untuk membantu warga memeriksa kondisi jalan secara real-time sebelum melintas.

## Deskripsi Aplikasi

**CekBan** menghimpun laporan langsung dari warga di lapangan lengkap dengan kategori ketinggian air, deskripsi kondisi, identitas pelapor, foto ber-watermark waktu, serta titik koordinat GPS pada peta interaktif. Data laporan disimpan di Cloud Firestore (`flood_reports`) dan ditampilkan secara sinkron pada daftar laporan serta peta OpenStreetMap.

## Fitur Utama

- **Peta Interaktif & Default Lokasi GPS (`FloodMap`)**
  - Peta utama pada Halaman 1 otomatis mendeteksi dan memusatkan tampilan ke lokasi GPS pengguna saat pertama kali dibuka (dengan fallback area awal Tangerang Selatan & Ciledug), dilengkapi marker posisi GPS pengguna serta tombol **Lokasi Saya** untuk memusatkan ulang peta.
  - Menampilkan marker pin SVG berwarna pada Leaflet + OpenStreetMap sesuai tingkat ketinggian air:
    - **Hijau (`semata_kaki`)**: Kendaraan masih dapat melintas perlahan.
    - **Oranye (`selutut`)**: Motor berisiko mogok, hindari jalur.
    - **Merah (`tidak_bisa_lewat`)**: Akses jalan terputus, cari rute alternatif.
  - Dilengkapi legenda di sudut peta dan popup detail (nama lokasi, badge ketinggian air, foto kondisi, deskripsi, timestamp, koordinat, serta tautan **Buka Rute Alternatif di Google Maps**).
- **Filter Ketinggian Air Real-Time (`Navbar`)**
  - Filter laporan berdasarkan status (`Semua`, `Semata Kaki`, `Selutut`, `Tidak Bisa Lewat`) lengkap dengan penghitung jumlah titik aktif di tiap kategori.
- **Autentikasi Google & Hak Akses Pemilik / Admin (`Navbar`, `App`, `ReportPage`, `ReportCard`)**
  - Mendukung login dan logout menggunakan akun Google (`firebase/auth`) langsung dari navbar.
  - Pengiriman laporan baru (`#/lapor`), pengeditan (`#/edit/<id>`), dan penghapusan laporan mewajibkan pengguna login dengan akun Google.
  - Setiap laporan menyimpan identitas pelapor (`userId`, `userName`, `userEmail`) dan menampilkan nama pelapor di kartu laporan (`Pelapor: ...`).
  - Tombol serta akses **Edit** dan **Hapus** dibatasi hanya untuk **pemilik laporan asli** atau **Admin** yang terdaftar pada variabel `VITE_ADMIN_EMAILS` (ditandai dengan badge **Admin** di navbar).
- **Halaman 2 & 3: Lapor & Edit Titik Banjir (`ReportPage`, `ReportForm` & `imageHelper`)**
  - Routing berbasis hash: `#/` untuk peta & daftar laporan, `#/lapor` untuk membuat laporan baru (dapat dibuka dari tombol **Lapor Banjir** di navbar atau tombol floating `+ Lapor` di mobile), dan `#/edit/<id>` untuk mengedit laporan.
  - Kompresi otomatis gambar melalui HTML5 Canvas (maksimal lebar `800px`, kualitas JPEG awal `0.7` turun adaptif hingga `0.4`, dijamin `< 250KB` untuk penyimpanan Base64 Data URL di Firestore).
  - Menempelkan watermark timestamp WIB otomatis di pojok kiri bawah foto (contoh: `CekBan • 14 Des 2026 17:05 WIB`).
  - Pengisian koordinat otomatis via **Ambil Lokasi GPS Saya** (`navigator.geolocation.getCurrentPosition`) atau manual lewat **Peta Mini** klik/geser pin.
- **Preview Foto Lightbox (`ImagePreviewModal` & `ReportCard`)**
  - Klik foto pada kartu laporan (ditandai badge **Perbesar**) untuk membuka modal preview ukuran penuh tanpa terpotong, lengkap dengan detail status, timestamp, deskripsi, koordinat, tombol **Lihat di Peta**, serta dukungan tutup via tombol `Escape` atau klik area luar modal.
- **Kedaluwarsa Otomatis 5 Jam (`ReportCard`, `reportService` & `reportHelpers`)**
  - Setiap laporan menampilkan hitung mundur sisa masa aktif (`Tersisa ...`) dengan batas **5 jam** (`expiresAt` / `createdAt + 5 jam`).
  - Laporan yang sudah melewati 5 jam otomatis dihapus dari Firestore saat data dimuat maupun melalui pengecekan berkala setiap 30 detik di aplikasi (disarankan juga mengaktifkan kebijakan TTL Firestore pada field `expiresAt`).
- **Tata Letak Responsif & Target Sentuh Optimal**
  - **Mobile (`< 768px`)**: Peta tampil di bagian atas (`45vh`), daftar laporan di bawahnya, serta tombol floating `+ Lapor` di pojok kanan bawah.
  - **Desktop (`>= 768px`)**: Layout split-screen dengan panel daftar laporan yang dapat di-scroll di sisi kiri dan peta interaktif penuh di sisi kanan.
  - Kontrol interaktif (tombol navbar, kartu laporan, form, modal, dan kontrol peta) dirancang dengan ukuran area sentuh minimal `44px`.

## Tech Stack

- **Frontend Framework**: React 19 + Vite 6
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Peta Interaktif**: Leaflet (`leaflet`) + React Leaflet (`react-leaflet`) dengan tile OpenStreetMap
- **Backend, Auth & Database**: Firebase (`firebase/firestore` & `firebase/auth` Google Sign-In)
- **Ikon UI**: Lucide React (`lucide-react`)

## Cara Setup Firebase & `.env.local`

1. Pastikan Node.js (v18+) sudah terpasang, lalu instal dependensi:

   ```bash
   npm install
   ```

2. Salin file `.env.example` menjadi `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   *(Di PowerShell Windows: `Copy-Item .env.example .env.local`)*

3. Isi variabel konfigurasi proyek Firebase dan daftar email admin (opsional) pada `.env.local`:

   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
   VITE_ADMIN_EMAILS=admin1@example.com,admin2@example.com
   ```

   - `VITE_ADMIN_EMAILS` bersifat opsional; pisahkan dengan tanda koma (`,`) untuk memberikan hak akses edit/hapus semua laporan kepada email admin (pencocokan bersifat *case-insensitive*).

4. Konfigurasi layanan di Firebase Console:
   - **Authentication**: Aktifkan provider **Google** di menu *Authentication > Sign-in method* (pastikan domain localhost/deploy sudah terdaftar di *Authorized domains*).
   - **Cloud Firestore**: Pastikan koleksi **`flood_reports`** tersedia dengan Firestore Rules yang mengizinkan read/write sesuai kebutuhan proyek Anda. Field dokumen yang digunakan:
     - `locationName` (`string`)
     - `waterLevel` (`'semata_kaki' | 'selutut' | 'tidak_bisa_lewat'`)
     - `description` (`string`)
     - `lat` (`number`)
     - `lng` (`number`)
     - `imageUrl` (`string` Base64 Data URL `< 250KB`)
     - `timestampText` (`string`)
     - `userId` (`string` UID akun Google pelapor)
     - `userName` (`string` nama tampilan pelapor)
     - `userEmail` (`string` email pelapor)
     - `createdAt` (`serverTimestamp`)
     - `expiresAt` (`Timestamp`, otomatis diset 5 jam setelah laporan dibuat; opsional aktifkan Firestore TTL policy pada field ini)
     - `updatedAt` (`serverTimestamp`, diisi saat laporan diedit tanpa menimpa pemilik asli)

5. Jalankan server pengembangan, build produksi, atau preview build:

   ```bash
   npm run dev
   npm run build
   npm run preview
   ```

## Struktur Proyek

```text
├── public/
│   └── favicon.png                 # Ikon aplikasi Cek-Banjir
├── src/
│   ├── components/
│   │   ├── FloodMap.jsx            # Peta interaktif Leaflet, default GPS user, marker berwarna, popup & legenda
│   │   ├── ImagePreviewModal.jsx   # Modal lightbox preview foto laporan ukuran penuh & aksi fokus peta
│   │   ├── Navbar.jsx              # Header sticky, login/logout Google, badge Admin, navigasi & filter air
│   │   ├── ReportCard.jsx          # Kartu laporan (foto klik-perbesar, pelapor, countdown 5 jam, edit/hapus)
│   │   ├── ReportForm.jsx          # Form laporan banjir reusable (GPS, peta mini, upload foto watermark)
│   │   ├── ReportList.jsx          # Daftar laporan beserta state loading, error, dan kosong
│   │   ├── ReportModal.jsx         # Wrapper modal opsional untuk ReportForm
│   │   ├── ReportPage.jsx          # Halaman 2 (#/lapor) & Halaman 3 (#/edit/:id) dengan guard login & akses
│   │   └── StatusState.jsx         # Komponen skeleton loading, error state, dan empty state
│   ├── constants/
│   │   └── waterLevels.js          # Metadata warna pin, badge, dan opsi filter ketinggian air
│   ├── services/
│   │   ├── firebase.js             # Inisialisasi Firebase app, instance Firestore, Auth & GoogleAuthProvider
│   │   └── reportService.js        # Operasi CRUD & pembersihan kedaluwarsa (fetch/create/update/delete/purge)
│   ├── utils/
│   │   ├── imageHelper.js          # Kompresi Canvas (< 250KB) & watermark timestamp WIB
│   │   ├── leafletSetup.js         # Konfigurasi asset ikon default Leaflet
│   │   └── reportHelpers.js        # Helper TTL 5 jam, format waktu, URL foto, dan izin kelola (canManageReport)
│   ├── App.jsx                     # State utama, hash routing, auth Google, peran admin & layout responsif
│   ├── index.css                   # Token tema Tailwind, tipografi, animasi, dan styling popup/kontrol Leaflet
│   └── main.jsx                    # Entry point React
├── .env.example                    # Template variabel lingkungan Firebase & Admin
├── index.html                      # Dokumen HTML utama & font JetBrains Mono
├── package.json                    # Daftar dependensi dan script npm
├── vercel.json                     # Konfigurasi rewrite SPA untuk deployment Vercel
└── vite.config.js                  # Konfigurasi Vite + React + Tailwind CSS v4
```
