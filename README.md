# Wonderful Teritip

Prototipe interaktif *high-fidelity* website pariwisata **Kelurahan Teritip, Kecamatan Balikpapan Timur, Kota Balikpapan** (Tugas Akhir Mata Kuliah **Komputer dan Masyarakat**).

Frontend memakai HTML, CSS, JavaScript, dan Tailwind CSS via CDN (dipin ke versi 3.4.17). Reservasi simulasi, e-ticket QR, dan ulasan pengunjung kini disimpan terpusat pada backend **Node.js + Express + SQLite** di folder `server/`, lengkap dengan dashboard admin. Lihat [SOURCES.md](SOURCES.md) untuk sumber data dan atribusi aset.

## Fitur Utama

1. **5 Menu Utama & Navigasi Adaptif**: `BERANDA`, `PROFIL` (dropdown 6 anchor), `DESTINASI` (dropdown Semua + 9 destinasi), `PUSTAKA` (dropdown 3 tab), dan `KESAN`, ditambah tombol sekunder `Tiket Saya` di kanan navbar. Navbar transparan di atas hero dan berubah putih saat di-scroll, lengkap dengan drawer accordion pada mobile dan dukungan keyboard (`Arrow`, `Enter`, `Escape`).
2. **Beranda Sinematik (`#beranda`)**: Cinematic fullscreen video hero 3 tema resmi Kelurahan Teritip (`Teritip`, `Alam`, `Budaya`) dengan kontrol prev/next, jeda/putar, swipe, `prefers-reduced-motion`, fallback poster & tautan YouTube asli, 3-layer SVG wave divider, serta 9 alur konten variatif termasuk galeri *Potret Teritip* (Lightbox) dan carousel 3D *Jelajahi Aktivitas*.
3. **Profil Kelurahan Teritip (`#profil/*`)**: 6 section anchor berbasis data resmi `teritip.balikpapan.go.id` (Infografis 2025/BPS 2024, Visi & 7 Misi resmi, Struktur Organisasi 2025, Potensi Unggulan, Ekonomi & Budaya termasuk **Tambak Soka Teritip** & **Sentra Industri Kecil Teritip**, serta Kontak & Peta).
4. **Destinasi, Reservasi & Ulasan Terintegrasi (`#destinasi` & `#destinasi/<slug>`)**: Pencarian, filter kategori, tarif, fasilitas, pengurutan, halaman detail 9 destinasi dengan tautan Google Maps asli, sticky booking card terintegrasi, e-ticket QR Code standar ISO/IEC 18004, fitur cetak, pembatalan, dan ulasan tersinkronisasi melalui API.
5. **Pustaka Digital (`#pustaka/*`)**: 3 tab (`E-Book & Panduan`, `Video Dokumentasi`, `Artikel & Blog`) dengan pencarian, filter kategori, pemutar video modal, dan modal baca artikel.
6. **Kesan Pengunjung (`#kesan`)**: Statistik rata-rata kepuasan, kebersihan, total ulasan, dan distribusi rating yang dihitung *real-time* dari gabungan ulasan contoh dan ulasan pengunjung di server.
7. **Dashboard Admin (`/admin/`)**: Login admin, ringkasan booking & rating, pencarian/filter booking, pembatalan dengan catatan, serta moderasi ulasan (tampilkan, sembunyikan, hapus).

## Arsitektur

```text
Browser ──► http://localhost:3000
              ├── /              → frontend statis
              ├── /admin         → dashboard admin
              └── /api           → Express API
                                     └── SQLite: server/data/teritip.db
```

- Express menyajikan frontend, dashboard, dan API dari origin yang sama.
- Data destinasi tetap statis di `js/data.js`. Server menyimpan salinan tarif di `server/src/catalog.js` untuk menghitung ulang total agar nominal dari client tidak dipercaya.
- Booking & ulasan pengunjung tersimpan di SQLite; ulasan contoh (`isSample: true`) tetap berada di `js/data.js`.
- "Tiket Saya" memakai ID pengunjung anonim di `localStorage` untuk mengambil booking milik browser tersebut. Jika data browser dibersihkan, tiket tetap ada di server dan dapat dilihat admin, tetapi pengguna kehilangan akses cepat dari browser itu.

## Struktur Folder

```text
wonderful-teritip/
├── index.html
├── assets/                          # Gambar, ikon, video hero
├── css/style.css
├── js/
│   ├── qrcode.js                    # Generator QR Code ISO/IEC 18004 (offline)
│   ├── data.js                      # Data resmi + data simulasi + ulasan contoh
│   ├── api.js                       # Wrapper fetch, visitor ID, error handling
│   ├── navigation.js                # Hash router, navbar, dropdown, drawer
│   ├── hero-slider.js               # Video hero sinematik
│   ├── reviews.js                   # Ulasan & kesan (API + ulasan contoh)
│   ├── booking.js                   # Booking, e-ticket QR, cetak, pembatalan
│   ├── destinations.js              # Carousel 3D, listing, halaman detail
│   └── app.js                       # Koordinator halaman & interaksi global
├── admin/
│   ├── index.html                   # Login + dashboard admin
│   ├── admin.css
│   └── admin.js
├── server/
│   ├── package.json
│   ├── .env.example                 # Template konfigurasi
│   ├── src/
│   │   ├── index.js                 # Entry point server
│   │   ├── app.js                   # Express app, static, session
│   │   ├── config.js                # PORT, secret, kredensial admin, path DB
│   │   ├── db.js                    # Koneksi SQLite, migrasi, seed admin
│   │   ├── catalog.js               # Tarif 9 destinasi untuk validasi server
│   │   ├── validators.js            # Skema Zod
│   │   ├── utils.js                 # Formatter & mapper response
│   │   ├── middleware/
│   │   └── routes/
│   ├── tests/api.test.js            # Integration test API
│   └── data/                        # Dibuat otomatis (gitignored)
├── README.md
└── SOURCES.md
```

## Menjalankan Proyek

**Prasyarat:** Node.js 20 atau lebih baru (disarankan Node 24) dan koneksi internet untuk Tailwind CDN, Google Fonts, serta video YouTube.

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Buka `server/.env`, lalu sesuaikan:

- `SESSION_SECRET` — wajib minimal 32 karakter dan tidak boleh memakai nilai contoh.
- `ADMIN_USERNAME` dan `ADMIN_PASSWORD` — password minimal 12 karakter.
- `HOST` — default `127.0.0.1` (hanya bisa diakses dari laptop sendiri).
- `TRUST_PROXY` — biarkan `false` untuk lokal; isi jumlah hop proxy jika di-deploy di belakang reverse proxy.

Setelah itu:

```powershell
npm start
```

Buka:

- Website: `http://localhost:3000/`
- Admin: `http://localhost:3000/admin/`
- Health check: `http://localhost:3000/api/health`

Saat pertama kali dijalankan, server membuat database `server/data/teritip.db` dan akun admin dari isi `.env`.

### Mengganti password admin

```powershell
cd server
npm run set-password -- "PasswordBaruYangKuat!"
```

Perintah ini memperbarui hash di database tanpa menghapus data. Mengubah `ADMIN_PASSWORD` di `.env` setelah database dibuat **tidak** otomatis mengubah password; gunakan perintah di atas.

### Mode pengembangan

```powershell
cd server
npm run dev
```

`npm run dev` memakai `node --watch`, sehingga server restart otomatis ketika kode backend berubah.

### Menjalankan test

```powershell
cd server
npm test
```

Test memakai database sementara di folder temp dan tidak menyentuh database demo. Saat ini ada 21 integration test untuk booking, ulasan, admin, keamanan static, dan validasi input.

### Akses dari perangkat lain (opsional)

Untuk demo lewat Wi-Fi/LAN, ubah `HOST=0.0.0.0` di `server/.env`, lalu buka `http://<IP-laptop>:3000/`. Hanya lakukan ini di jaringan tepercaya dan pastikan password admin kuat.

## Keamanan

- Password admin di-hash dengan bcrypt (12 rounds); session memakai cookie `httpOnly`, `SameSite=Strict`, dan `secure` saat `NODE_ENV=production`.
- Login memakai `session.regenerate` untuk mencegah session fixation; endpoint admin dilindungi middleware dan rate limit.
- Semua input divalidasi dengan Zod, termasuk tanggal kalender yang benar-benar valid dan batas maksimal satu tahun ke depan.
- Harga dihitung ulang di server; total dari client tidak dipercaya.
- SQL memakai prepared statement; tidak ada string SQL yang disusun dari input pengguna.
- Static server memakai allowlist path. Varian URL ter-encode seperti `/%73erver/data/teritip.db` diuji dan tetap diblokir.
- Respons API memakai `Cache-Control: no-store`; CSP aktif dengan Tailwind CDN yang dipin ke versi `3.4.17`.
- Catatan admin tidak pernah dikirim ke response publik `/api/bookings/mine`.

**Sebelum deploy publik**, masih perlu: HTTPS, `NODE_ENV=production`, session store persisten (bukan MemoryStore), rate limit store bersama, backup database, dan kebijakan retensi data pribadi. Untuk demo lokal, konfigurasi saat ini sudah memadai.

## Catatan Prototipe

- Reservasi, kode booking `TRT-2026-XXXXXX`, e-ticket QR, dan pembatalan adalah **simulasi akademik**; tidak ada pembayaran atau transaksi nyata.
- Dashboard admin memakai session cookie `httpOnly`. Untuk demo lokal, session disimpan di memori server sehingga restart membuat admin perlu login ulang.
- Rate limit aktif untuk booking, ulasan, dan login admin. Limiter berbasis memori sehingga cocok untuk satu proses lokal.
- Tailwind CSS dimuat via CDN yang dipin, jadi tampilan membutuhkan internet. Data booking/ulasan tetap tersimpan lokal di SQLite.
- Jangan commit `server/.env` atau `server/data/*.db`; keduanya sudah masuk `.gitignore`.
