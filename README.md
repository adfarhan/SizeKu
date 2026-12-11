# SizeKu. — Simulasi & Rekomendasi Ukuran Pakaian

**SizeKu** adalah aplikasi web *virtual fitting room* interaktif yang membantu pengguna menemukan ukuran pakaian (`S` hingga `XXL`) yang paling pas sebelum berbelanja secara *online*. Pengguna cukup mengatur tinggi badan, berat badan, atau lingkar tubuh, lalu melihat secara langsung bagaimana pakaian jatuh pada **manekin 360°** yang mengikuti proporsi tubuh mereka.

---

## Kegunaan SizeKu

- **Mengurangi risiko salah pilih ukuran** saat belanja baju *online* sehingga meminimalkan kebutuhan retur/penukaran barang.
- **Visualisasi langsung di tubuh**, bukan sekadar menebak angka pada tabel ukuran (*size chart*) yang sering membingungkan.
- **Membandingkan ukuran `S`–`XXL` secara cepat** untuk melihat apakah sebuah potongan terasa sempit, ketat, pas, longgar, atau kebesaran.
- **Mencoba padu padan atasan dan bawahan sekaligus** serta mengetahui estimasi kenyamanan lingkar tubuh dan panjang pakaian (misalnya jatuhnya baju di pinggul atau panjang celana terhadap mata kaki).
- **Membantu pemilik toko *online*** memberikan panduan ukuran yang lebih jelas bagi calon pembeli.

---

## Fitur Utama

### 1. Manekin 360° Interaktif
- **Putar bebas 360°**: Geser/drag manekin ke kiri atau kanan, gunakan tombol sudut cepat (**Depan**, **Kanan**, **Belakang**, **Kiri**), tombol **Putar Otomatis**, atau tombol panah keyboard (`←`, `→`, `Home`).
- **Dua model tubuh**: Pilihan manekin **Perempuan** dan **Laki-laki** dengan proporsi anatomi dan skala tinggi (`50 cm` – `200 cm`) yang menyesuaikan ukuran pengguna secara *real-time*.

### 2. Pengaturan Ukuran Tubuh (Otomatis & Manual)
- **Input Tinggi & Berat Badan**: Slider tinggi badan (`140–200 cm`) dan berat badan (`35–130 kg`).
- **Estimasi Lingkar Tubuh Otomatis**: Menghitung perkiraan **Lingkar Dada** (`70–140 cm`), **Lingkar Pinggang** (`55–140 cm`), dan **Lingkar Pinggul** (`75–150 cm`) secara otomatis berdasarkan tinggi, berat, dan jenis model tubuh.
- **Penyesuaian Manual & Hitung Ulang**: Pengguna tetap dapat mengubah masing-masing lingkar tubuh secara manual, atau menekan tombol **Hitung ulang otomatis** untuk kembali ke estimasi awal.

### 3. Simulasi Atasan & Bawahan Sekaligus
Pengguna dapat mencoba atasan dan bawahan secara bersamaan (atau memilih mode **Tanpa atasan** / **Tanpa bawahan**):
- **Pilihan Atasan**:
  - **Kaos basic** (potongan regular)
  - **Kemeja panjang** (potongan rapi dengan detail kerah, kancing, dan saku dada)
  - **Hoodie oversized** (potongan longgar dengan detail tudung, tali, ribbing, dan saku kanguru)
- **Pilihan Bawahan**:
  - **Chino slim** (potongan ramping)
  - **Jeans lurus** (potongan lurus dengan detail jahitan kontras dan saku)
  - **Celana kulot** (lebar, longgar, dan berpinggang tinggi)

### 4. Perbandingan Ukuran (`S`–`XXL`) & Penyesuaian Kustom
- **5 pilihan ukuran standar**: `S`, `M`, `L`, `XL`, dan `XXL` lengkap dengan indikator titik warna kecocokan pada setiap tombol ukuran.
- **Penyesuaian ekstra (`-10 cm` s.d. `+10 cm`)**: Pengguna bisa menambah atau mengurangi ukuran lebar badan / lingkar pinggang-pinggul serta panjang pakaian sesuai selera, lengkap dengan tombol **Reset**.

### 5. Analisis Kecocokan & Rekomendasi Otomatis
- **5 Level Status Kecocokan**:
  - **Terlalu kecil**
  - **Ketat**
  - **Pas**
  - **Longgar**
  - **Kebesaran**
- **Dimensi Fisik Pakaian (`cm`)**:
  - Atasan: *Panjang Baju*, *Lingkar Dada*, dan *Lebar Dada (½)*.
  - Bawahan: *Panjang Celana*, *Lingkar Pinggang*, dan *Lingkar Pinggul*.
- **Analisis Deskriptif**: Penjelasan mendetail mengenai **Kenyamanan Tubuh** (selisih ruang gerak) dan **Panjang Pakaian** (proporsi terhadap pinggul atau mata kaki).
- **Rekomendasi Ukuran Terbaik**: Memberikan saran ukuran paling ideal secara otomatis beserta tombol cepat **Coba ukuran ...**.

### 6. Landing Page, Testimoni & Tema Terang/Gelap
- **Halaman Beranda (`/`) & Halaman Fitting (`/fitting`)**: Dilengkapi pengalihan `/mannequin` ke `/fitting` serta halaman 404.
- **Bagian Testimoni**: Carousel ulasan dengan filter kategori pakaian (*Semua*, *Kaos*, *Hoodie*, *Kemeja*, *Celana*) dan ringkasan rating.
- **Mode Terang & Mode Gelap (*Light / Dark Mode*)**: Mengikuti preferensi sistem dan menyimpan pilihan pengguna di `localStorage`.
- **Responsif & Aksesibel**: Mendukung tampilan desktop maupun perangkat mobile, navigasi keyboard, serta `prefers-reduced-motion`.

---

## Teknologi yang Digunakan

- **React 19** & **TypeScript**
- **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM v7**
- **Lucide React** (ikon antarmuka)

---

## Struktur Proyek

```text
├── public/                 # Aset statis (favicon, dll.)
├── src/
│   ├── components/
│   │   ├── ErrorBoundary.tsx
│   │   ├── Mannequin.tsx   # Komponen SVG manekin 360° & kontrol putar
│   │   └── ThemeToggle.tsx # Tombol pengubah tema terang/gelap
│   ├── page/
│   │   ├── LandingPage.tsx # Halaman utama
│   │   ├── FittingPage.tsx # Halaman simulasi fitting ukuran
│   │   ├── Testimonials.tsx# Bagian ulasan & filter kategori
│   │   └── NotFoundPage.tsx# Halaman 404
│   ├── ts/
│   │   ├── data.ts         # Tipe data & daftar atasan/bawahan
│   │   ├── fit.ts          # Rumus estimasi tubuh, evaluasi kecocokan & rekomendasi
│   │   └── useTheme.ts     # Hook pengelolaan tema
│   ├── App.tsx             # Konfigurasi routing aplikasi
│   └── main.tsx
├── index.html
├── package.json
└── vercel.json             # Konfigurasi rewrite SPA untuk deployment Vercel
```

---

## Cara Menjalankan Secara Lokal

1. **Clone repositori**
   ```bash
   git clone <url-repositori-anda>
   cd perReact
   ```

2. **Install dependensi**
   ```bash
   npm install
   ```

3. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```

4. **Perintah lainnya**
   ```bash
   npm run build    # Build TypeScript dan bundle produksi Vite
   npm run preview  # Pratinjau hasil build produksi
   npm run lint     # Menjalankan pemeriksaan ESLint
   ```

> **Catatan:** Data ukuran pakaian pada `src/ts/fit.ts` dan ulasan pada `src/page/Testimonials.tsx` saat ini menggunakan data contoh bawaan dan dapat disesuaikan dengan data toko atau ulasan asli sebelum dirilis ke produksi.
