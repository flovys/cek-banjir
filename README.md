# CekBan (Cek Banjir)

Aplikasi web pemantauan titik banjir dan genangan berbasis komunitas untuk membantu warga memeriksa kondisi jalan secara real-time sebelum melintas.

## Deskripsi Aplikasi

**CekBan** menghimpun laporan langsung dari warga di lapangan lengkap dengan kategori ketinggian air, deskripsi kondisi, foto ber-watermark waktu, serta titik koordinat GPS pada peta interaktif. Data laporan disimpan di Cloud Firestore (`flood_reports`) dan ditampilkan secara sinkron pada daftar laporan serta peta OpenStreetMap.

## Fitur Utama

- **Peta Interaktif & Default Lokasi GPS (`FloodMap`)**
  - Peta utama pada Halaman 1 otomatis mendeteksi dan mengikuti lokasi GPS pengguna saat pertama kali dibuka (dengan marker posisi GPS pengguna serta tombol **Lokasi Saya** untuk memusatkan ulang peta).
  - Menampilkan marker titik genangan menggunakan Leaflet + OpenStreetMap dengan warna pin sesuai tingkat bahaya:
    - **Hijau (`semata_kaki`)**: Kendaraan masih dapat melintas perlahan.
    - **Oranye (`selutut`)**: Motor berisiko mogok.
    - **Merah (`tidak_bisa_lewat`)**: Akses jalan terputus.
  - Dilengkapi popup detail lokasi, foto kondisi, timestamp, koordinat, serta tautan langsung rute alternatif di Google Maps.
- **Filter Ketinggian Air Real-Time (`Navbar`)**
  - Filter laporan berdasarkan status (`Semua`, `Semata Kaki`, `Selutut`, `Tidak Bisa Lewat`) dengan penghitung jumlah titik di tiap kategori.
- **Halaman 2: Lapor Titik Banjir Baru (`ReportPage`, `ReportForm` & `imageHelper`)**
  - Halaman khusus pengiriman laporan (`#/lapor`) yang dapat dibuka dari tombol **Lapor Banjir** di navbar atau tombol floating `+ Lapor` di mobile.
  - Kompresi otomatis gambar melalui HTML5 Canvas (maksimal lebar `800px`, kualitas JPEG `0.7`, dijamin `< 250KB` untuk penyimpanan Base64 di Firestore).
  - Menempelkan watermark timestamp WIB otomatis di pojok kiri bawah foto (contoh: `CekBan • 14 Des 2026 17:05 WIB`).
  - Pengisian koordinat otomatis via **Ambil Lokasi GPS Saya** (`navigator.geolocation.getCurrentPosition`) atau manual lewat **Peta Mini** klik/geser pin.
- **Edit, Hapus & Kedaluwarsa Otomatis 5 Jam (`ReportCard`, `ReportPage`, `reportService`)**
  - Setiap laporan pada **Laporan Terkini** memiliki tombol **Edit** (membuka halaman edit khusus `#/edit/<id>` dengan data terisi otomatis) dan **Hapus** (dengan konfirmasi inline sebelum menghapus dari Firestore).
  - Setiap laporan memiliki masa aktif **5 jam** (`expiresAt` / `createdAt + 5 jam`). Jika tidak dihapus manual selama 5 jam, laporan otomatis dihapus dari Firestore saat data dimuat maupun melalui pengecekan berkala di aplikasi (disarankan juga mengaktifkan kebijakan TTL Firestore pada field `expiresAt`).
- **Tata Letak Responsif**
  - **Mobile (`< 768px`)**: Peta tampil di bagian atas (`45vh`), daftar laporan di bawahnya, serta tombol floating `+ Lapor` di pojok kanan bawah menuju Halaman 2.
  - **Desktop (`>= 768px`)**: Layout split-screen dengan panel daftar laporan yang dapat di-scroll di sisi kiri dan peta interaktif penuh di sisi kanan.

## Tech Stack

- **Frontend Framework**: React 19 + Vite 6
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Peta Interaktif**: Leaflet (`leaflet`) + React Leaflet (`react-leaflet`) dengan tile OpenStreetMap
- **Backend / Database**: Firebase (`firebase/firestore`)
- **Ikon UI**: Lucide React (`lucide-react`)

## Cara Setup `.env.local` Firebase

1. Pastikan Node.js (v18+) sudah terpasang, lalu instal dependensi:

   ```bash
   npm install
   ```

2. Salin file `.env.example` menjadi `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   *(Di PowerShell Windows: `Copy-Item .env.example .env.local`)*

3. Isi variabel konfigurasi proyek Firebase Anda pada `.env.local`:

   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

4. Pastikan koleksi **`flood_reports`** tersedia di Cloud Firestore dengan aturan keamanan (Firestore Rules) yang mengizinkan read/write sesuai kebutuhan proyek Anda. Field dokumen yang digunakan:
   - `locationName` (`string`)
   - `waterLevel` (`'semata_kaki' | 'selutut' | 'tidak_bisa_lewat'`)
   - `description` (`string`)
   - `lat` (`number`)
   - `lng` (`number`)
   - `imageUrl` (`string` Base64 Data URL `< 250KB`)
   - `timestampText` (`string`)
   - `createdAt` (`serverTimestamp`)
   - `expiresAt` (`Timestamp`, otomatis diset 5 jam setelah laporan dibuat; opsional aktifkan Firestore TTL policy pada field ini)
   - `updatedAt` (`serverTimestamp`, diisi saat laporan diedit)

5. Jalankan server pengembangan atau build produksi:

   ```bash
   npm run dev
   npm run build
   ```

## Struktur Komponen & Folder

```text
src/
├── components/
│   ├── FloodMap.jsx        # Peta interaktif Leaflet, default GPS lokasi user, marker berwarna, dan legenda
│   ├── Navbar.jsx          # Header sticky, navigasi Halaman 1/2, dan filter ketinggian air
│   ├── ReportCard.jsx      # Kartu ringkasan laporan dengan foto, badge status, dan tombol fokus peta
│   ├── ReportForm.jsx      # Form laporan banjir reusable (GPS, peta mini, upload foto watermark)
│   ├── ReportList.jsx      # Daftar laporan beserta state loading, error, dan kosong
│   ├── ReportModal.jsx     # Wrapper modal opsional untuk ReportForm
│   ├── ReportPage.jsx      # Halaman 2 (#/lapor) & Halaman 3 (#/edit/:id) untuk tambah/edit laporan
│   └── StatusState.jsx     # Komponen skeleton loading, error state, dan empty state
├── constants/
│   └── waterLevels.js      # Metadata warna pin, badge, dan opsi filter ketinggian air
├── services/
│   ├── firebase.js         # Inisialisasi Firebase app & instance Firestore
│   └── reportService.js    # Fungsi fetchReports() dan createReport() ke koleksi flood_reports
├── utils/
│   ├── imageHelper.js      # Kompresi Canvas (< 250KB) & watermark timestamp WIB
│   ├── leafletSetup.js     # Konfigurasi asset ikon default Leaflet
│   └── reportHelpers.js    # Helper format timestamp dan resolusi URL foto laporan
├── App.jsx                 # State utama aplikasi dan layout responsif mobile/desktop
├── index.css               # Token tema Tailwind, tipografi, animasi, dan styling popup Leaflet
└── main.jsx                # Entry point React
```
