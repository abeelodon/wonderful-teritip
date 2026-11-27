# Sumber Data, Aset Visual, Video & Pemisahan Simulasi — TeritipLoka v2

Dokumen ini mencatat seluruh referensi desain, data resmi yang diverifikasi langsung dari portal Kelurahan Teritip, atribusi gambar dan video, serta batas tegas antara informasi terverifikasi dan data simulasi prototipe akademik.

---

## 1. Referensi Desain UI/UX (Benchmark)

- **Desa Wisata Punjulharjo** — `https://www.desawisatapunjulharjo.com/` (diobservasi langsung via browser pada desktop `1440×900` dan mobile `390×844` untuk rute `/`, `/tentang`, `/destinasi/pantai-karang-jahe`, `/destinasi/situs-perahu-kuno`, `/pustaka`, dan `/testimoni`). Digunakan murni sebagai benchmark arsitektur layout, hierarki visual, wave divider, navbar/dropdown, dan ritme storytelling tanpa menyalin kode sumber, logo, konten, ataupun asetnya.

---

## 2. Data Resmi Terverifikasi (`https://teritip.balikpapan.go.id/`)

Seluruh informasi berikut diverifikasi langsung dari halaman resmi Kelurahan Teritip:

| Kategori | Sumber URL Resmi | Keterangan |
|---|---|---|
| Infografis Kependudukan & Luas Wilayah (2025, acuan BPS 2024) | `https://teritip.balikpapan.go.id/halaman/infografis` | 19.158 jiwa (L: 9.784 / 51,1%, P: 9.374 / 48,9%), luas 44,84 km² (37,6% Kec. Balikpapan Timur, terluas dari 4 kelurahan), kepadatan ±427 jiwa/km², potensi unggulan: Pepaya Mini, Penangkaran Buaya, Kawasan Mangrove, Budidaya Rumput Laut. |
| Daftar RT | `https://teritip.balikpapan.go.id/halaman/daftar-rt` | 48 RT (RT 01 s.d. RT 48). |
| Publikasi & Potensi Kelurahan | `https://teritip.balikpapan.go.id/halaman/publikasi-dan-potensi-kelurahan` | 48 RT, 234 kios/petak Pasar Teritip, 80 PKL Pasar Teritip, 9 lokasi potensi wisata. |
| Desa Cantik | `https://teritip.balikpapan.go.id/halaman/desa-cantik` | Sertifikat Desa Cantik 2021 (BPS). |
| Visi & Misi Resmi | `https://teritip.balikpapan.go.id/halaman/visi-dan-misi` | Visi *"Teritip Maju Bersama..."* beserta 7 Misi resmi. |
| Struktur Pemerintahan 2025 | `https://teritip.balikpapan.go.id/halaman/struktur-organisasi` | Lurah (Sheli Seftiana Ningrum, S.STP), Sekretaris Lurah (Yogi Baskhara Gugus Yudha Satwika, S.IP), Kasi Pemerintahan & Pelayanan Publik (Ari Setiawan, S.Pd), Kasi Pemberdayaan Masyarakat (Said Abdullah, S.Pd), Kasi Ketentraman, Ketertiban & LH (Andi Mahmudan, A.Md). |
| Kontak & Peta Kelurahan | `https://teritip.balikpapan.go.id/kontak` | Alamat Jl. Mulawarman No. 1 RT. 29 Kel. Teritip, Kec. Balikpapan Timur, Kota Balikpapan 76118; email `kelurahanteritip01@gmail.com`; embed Google Maps wilayah Teritip; media sosial resmi (Instagram, Facebook, YouTube). |
| Pariwisata & 9 Lokasi Resmi | `https://teritip.balikpapan.go.id/halaman/pariwisata` & subhalaman `/halaman/<slug>` | Deskripsi resmi, tautan Google Maps asli, dan tautan video YouTube untuk 7 destinasi utama + Tambak Soka Teritip + Sentra Industri Kecil Teritip. |
| Dokumen & Pustaka Resmi | AnyFlip (`https://anyflip.com/yelik/mxuf/`), FlipHTML5 SIK (`https://online.fliphtml5.com/yzxvz/jfcp/`), PDF Jenis-jenis Mangrove, PDF Spesies Buaya Teritip, PDF Daftar Informasi Publik 2025, PDF Draft Renstra 2025–2029 | Ditautkan langsung ke dokumen asli pada halaman `#pustaka/ebook`. |

### Informasi yang Belum Tersedia pada Portal Resmi

- **Sejarah Kelurahan Teritip** & **batas wilayah administratif rinci**: halaman `https://teritip.balikpapan.go.id/halaman/tentang-kami` terverifikasi kosong saat inspeksi. Website menampilkan keterangan resmi bahwa informasi belum tersedia disertai tautan ke laman tersebut.
- **Nomor telepon & jam layanan resmi Kantor Kelurahan**: tidak tercantum secara terbuka pada halaman `/kontak` portal resmi. Website menampilkan catatan ketersediaan informasi secara transparan.

---

## 3. Daftar Video Resmi & Reel Hero Lokal

### A. Reel Video Hero Lokal (Hasil Pemotongan & Optimasi Web)

Dipotong dan dioptimasi (`1280×720`, 30fps, H.264 `+faststart`, *muted*, transisi *crossfade*, crop bersih tanpa subtitle) dari file video profil resmi yang disediakan pengguna (`VIDEO PROFILE KELURAHAN TERITIP _ KKNT 49 PAREKRAF UNIVERSITAS MULAWARMAN_1080p.mp4` / YouTube `82faAIb48kY`):

1. `assets/videos/hero-teritip.mp4` (`~13,8 detik`, `3,20 MB`) + poster `assets/images/hero-teritip-poster.jpg` — Drone lanskap Kelurahan Teritip, muara mangrove, & senja pesisir.
2. `assets/videos/hero-alam.mp4` (`~13,6 detik`, `3,79 MB`) + poster `assets/images/hero-alam-poster.jpg` — Drone Pantai Tanjung Bayur, jembatan ulin hutan bakau, & Pantai Mangrove Pendopo.
3. `assets/videos/hero-budaya.mp4` (`~13,6 detik`, `3,11 MB`) + poster `assets/images/hero-budaya-poster.jpg` — Arsitektur Rumah Lamin, drone Sentra Industri Kecil (SIK), & aktivitas produksi UMKM lokal.

### B. Tautan Video YouTube Resmi (Pustaka & Destinasi)

Seluruh ID video diambil langsung dari embed dan tautan pada `teritip.balikpapan.go.id`:

1. `82faAIb48kY` — Video Profil Kelurahan Teritip (Slide Hero 1 & Pustaka Video).
2. `cS0b99R0ZWc` — Pantai Mangrove Pendopo (Slide Hero 2, Detail Mangrove Pendopo, & Pustaka Video).
3. `iCsR4Edj0MQ` — Pasar Tumpah Pringgondani (Slide Hero 3, Detail Pasar Pringgondani, & Pustaka Video).
4. `90lThhgtobM` — Pantai Tanjung Bayur.
5. `OHeYaQxUpo4` — Penangkaran Buaya Teritip.
6. `qlBSrc_jE7E` — Kolam Renang Teritip.
7. `uuq9Zdv9GKU` — Pemancingan Pondok Nipah.
8. `ZSLtOxfcgl8` — Pantai Madani Teritip.
9. `iXDpRSE3nvM` — Tambak Soka Teritip (Profil → Ekonomi & Budaya).
10. `1Pjs8ijtOso` — Sentra Industri Kecil Teritip (Profil → Ekonomi & Budaya).

*Catatan verifikasi:* Permintaan izin navigasi browser ke `www.youtube.com` sempat mengalami timeout saat observasi, sehingga metadata rinci halaman YouTube (seperti durasi detik pasti) belum diverifikasi langsung via browser. Sebagai mitigasi, seluruh pemutar video menggunakan poster fallback dan menyediakan tautan langsung ke YouTube.

---

## 4. Atribusi Aset Gambar

| File / URL | Destinasi / Penggunaan | Sumber / Keterangan |
|---|---|---|
| `assets/images/kolam-renang-teritip-user.jpg` | Kolam Renang Teritip & Potret Teritip | Foto yang diberikan pengguna pada prototipe baseline (`teritiploka_prototipe_foto_user_carousel_interaktif.html`), diekstrak dari Base64 JPEG (571 KB) menjadi aset lokal tanpa penurunan kualitas. |
| `assets/images/fallback-coastal.svg` | Fallback global lokal | Ilustrasi vektor SVG lokal buatan proyek untuk mencegah gambar rusak saat offline. |
| `assets/icons/brand-mark.svg` | Logo TeritipLoka | Ikon vektor SVG orisinal TeritipLoka (kompas & ombak pesisir). |
| Foto Pantai Tanjung Bayur | `asset-2.tstatic.net` & `image.idntimes.com` | Dipertahankan dari baseline prototipe (kredit: Balikpapan TV / Villa Lembayung & IDN Times). |
| Foto Pantai Mangrove Pendopo | `ruangcerita.blog` & `image.idntimes.com` | Dipertahankan dari baseline prototipe (kredit: Ruang Cerita & IDN Times). |
| Foto Pasar Tumpah Pringgondani | `asset.mediaindonesia.com` & `cdn.idntimes.com` | Dipertahankan dari baseline prototipe (kredit: Media Indonesia & IDN Times). |
| Foto Pemancingan Pondok Nipah | `lh5.googleusercontent.com` | Dipertahankan dari baseline prototipe (foto Google Maps Pondok Nipah). |
| Thumbnail Penangkaran Buaya, Pantai Madani, Tambak Soka, SIK | `img.youtube.com/vi/<videoId>/hqdefault.jpg` | Thumbnail publik dari tautan video resmi destinasi pada `teritip.balikpapan.go.id/halaman/pariwisata`. |

---

## 5. Pemisahan Data Simulasi Prototipe

Elemen berikut **bukan fakta resmi pemerintah** dan diberi label eksplisit di antarmuka:

- Nominal estimasi tiket masuk, tarif parkir, dan paket layanan tambahan (sewa gazebo, pelampung, alat pancing, bibit mangrove, pakan atraksi).
- Estimasi jam buka pada destinasi yang jam bukanya tidak dipublikasikan di portal resmi (kecuali Pasar Tumpah Pringgondani dan Pemancingan Pondok Nipah yang jam bukanya tercantum di portal resmi).
- Seluruh proses reservasi, kode booking `TRT-2026-XXXX`, E-Ticket QR, dan pembatalan tiket (disimpan lokal pada `localStorage` browser; tidak ada pembayaran maupun transaksi nyata).
- Ulasan pengunjung bawaan (`isSample: true`) dan statistik awal pada halaman Detail Destinasi & Kesan. Menggunakan avatar inisial tanpa foto wajah atau data pribadi warga asli.
