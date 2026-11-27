# TeritipLoka v2 — Wonderful Teritip

Prototipe interaktif *high-fidelity* website pariwisata **Kelurahan Teritip, Kecamatan Balikpapan Timur, Kota Balikpapan** (Tugas Akhir Mata Kuliah **Komputer dan Masyarakat**).

File prototipe baseline (`../teritiploka_prototipe_foto_user_carousel_interaktif.html`) dipertahankan utuh tanpa perubahan. Seluruh pengembangan baru berada pada folder `teritiploka-v2/` dengan arsitektur modular *frontend-only* (HTML5, CSS3, Vanilla JavaScript, Tailwind CSS CDN, SVG, dan LocalStorage).

## Struktur Folder

```text
teritiploka-v2/
├── index.html
├── assets/
│   ├── icons/
│   │   └── brand-mark.svg
│   ├── images/
│   │   ├── kolam-renang-teritip-user.jpg   # Foto pengguna diekstrak dari Base64 baseline
│   │   └── fallback-coastal.svg            # Fallback lokal apabila gambar eksternal gagal dimuat
│   └── videos/
│       └── README.txt                      # Catatan embed YouTube resmi
├── css/
│   └── style.css
├── js/
│   ├── qrcode.js                           # Generator QR Code standar ISO/IEC 18004 (offline, scannable)
│   ├── data.js                             # Data resmi terverifikasi + data simulasi berlabel jelas
│   ├── navigation.js                       # Hash router, navbar adaptif, dropdown & mobile drawer
│   ├── hero-slider.js                      # Cinematic fullscreen video hero (lazy active-only + fallback)
│   ├── reviews.js                          # Mesin ulasan & kesan tersinkronisasi (LocalStorage)
│   ├── booking.js                          # Reservasi terintegrasi, e-ticket QR, cetak & pembatalan
│   ├── destinations.js                     # Carousel 3D, daftar destinasi + filter, & halaman detail
│   └── app.js                              # Koordinator Beranda, Profil, Pustaka, modal & interaksi global
├── README.md
└── SOURCES.md
```

## Fitur Utama

1. **5 Menu Utama & Navigasi Adaptif**: `BERANDA`, `PROFIL` (dropdown 6 anchor), `DESTINASI` (dropdown Semua + 7 destinasi), `PUSTAKA` (dropdown 3 tab), dan `KESAN`, ditambah tombol sekunder `Tiket Saya` di kanan navbar. Navbar transparan di atas hero dan berubah putih saat di-scroll, lengkap dengan drawer accordion pada mobile dan dukungan keyboard (`Arrow`, `Enter`, `Escape`).
2. **Beranda Sinematik (`#beranda`)**: Cinematic fullscreen video hero 3 tema resmi Kelurahan Teritip (`Teritip`, `Alam`, `Budaya`) dengan kontrol prev/next, jeda/putar, swipe, `prefers-reduced-motion`, fallback poster & tautan YouTube asli, 3-layer SVG wave divider, serta 9 alur konten variatif termasuk galeri *Potret Teritip* (Lightbox) dan carousel 3D *Jelajahi Aktivitas*.
3. **Profil Kelurahan Teritip (`#profil/*`)**: 6 section anchor berbasis data resmi `teritip.balikpapan.go.id` (Infografis 2025/BPS 2024, Visi & 7 Misi resmi, Struktur Organisasi 2025, Potensi Unggulan, Ekonomi & Budaya termasuk **Tambak Soka Teritip** & **Sentra Industri Kecil Teritip**, serta Kontak & Peta).
4. **Destinasi, Reservasi & Ulasan Terintegrasi (`#destinasi` & `#destinasi/<slug>`)**: Pencarian, filter kategori, tarif, fasilitas, pengurutan, halaman detail 7 destinasi dengan tautan Google Maps asli, sticky booking card terintegrasi, e-ticket QR Code standar ISO/IEC 18004, fitur cetak, pembatalan, dan ulasan tersinkronisasi.
5. **Pustaka Digital (`#pustaka/*`)**: 3 tab (`E-Book & Panduan`, `Video Dokumentasi`, `Artikel & Blog`) dengan pencarian, filter kategori, pemutar video modal, dan modal baca artikel.
6. **Kesan Pengunjung (`#kesan`)**: Statistik rata-rata kepuasan, kebersihan, total ulasan, dan distribusi rating yang dihitung *real-time* dari dataset ulasan LocalStorage yang sama dengan halaman detail destinasi.

## Cara Menjalankan Prototipe

### Opsi 1 — Local Static Server (Direkomendasikan agar YouTube Embed & Routing berjalan optimal)

Jalankan salah satu perintah berikut dari folder `teritiploka-v2/`:

```powershell
# Menggunakan Python 3
python -m http.server 8080
```

Kemudian buka browser ke `http://localhost:8080/`.

### Opsi 2 — Langsung Membuka `index.html`

Buka file `teritiploka-v2/index.html` langsung melalui browser modern (Chrome, Edge, Firefox). Catatan: beberapa browser/kebijakan origin YouTube dapat membatasi pemutaran iframe pada protokol `file://`, namun poster fallback dan tombol **Tonton Video Asli** tetap berfungsi penuh.
