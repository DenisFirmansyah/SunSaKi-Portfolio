# Panduan Penggunaan & Pengelolaan Portofolio **SunSaKi (Denis Firmansyah)**

Selamat datang di dokumentasi resmi website portofolio **SunSaKi** (*Denis Firmansyah*). Website ini dibangun dengan **React, TypeScript, Vite, Tailwind CSS, dan Three.js**, serta dirancang khusus agar dapat di-hosting **100% gratis di GitHub Pages** tanpa memerlukan server backend atau database berbayar.

---

## 1. Rekomendasi Terbaik Pengeditan Data untuk Deploy GitHub Pages

Anda menanyakan mana yang lebih baik untuk mengatur isi portofolio yang hanya di-deploy di GitHub Pages: **menggunakan akun owner untuk login dan edit di web**, atau **mengedit di mode developer**?

### Jawaban & Analisis
Karena **GitHub Pages adalah layanan *static hosting*** (tidak memiliki server/database untuk menyimpan perubahan user), berikut perbandingan dua opsi tersebut:

| Aspek | Mode Developer (File JSON Terstruktur + Auto-Deploy GitHub) | Akun Login Owner di Website |
| :--- | :--- | :--- |
| **Keamanan** | **Sangat Aman** — tidak ada password atau token yang tertanam di kode publik | Berisiko jika password diletakkan di kode frontend (mudah terbaca publik di GitHub/Inspect Element) |
| **Ketahanan Data** | **Permanen & Terversi (Git History)** — setiap edit tersimpan rapi di repositori | Perubahan di web hanya tersimpan di browser lokal (`localStorage`), kecuali memakai token GitHub API |
| **Kemudahan Edit** | Cukup edit file JSON di VS Code atau langsung di browser via `github.com` / `github.dev` | Nyaman untuk form visual, tetapi tetap butuh GitHub Personal Access Token untuk simpan permanen |
| **Biaya & Infrastruktur** | Rp 0 — murni GitHub Pages + GitHub Actions | Rp 0 jika pakai GitHub API, atau butuh layanan eksternal (Firebase/Supabase) |

### Kesimpulan Rekomendasi
1. **Utama & Terbaik: Mode Developer Berbasis File JSON (`src/data/*.json`)** yang dipadukan dengan **GitHub Actions Auto-Deploy** (`.github/workflows/deploy.yml`). Begitu Anda mengedit file JSON dan melakukan *push* (atau edit langsung di web `github.com` lalu klik *Commit changes*), website otomatis membangun ulang dan tayang dalam ±1–2 menit.
2. **Alat Bantu Lokal: `Studio Data Owner` (`#/editor`)**. Tombol dan rute **Studio Data Owner** **otomatis disembunyikan & dinonaktifkan pada build produksi (GitHub Pages)** agar tidak bisa dilihat atau dibuka oleh pengunjung. Studio hanya aktif saat Anda menjalankan proyek secara lokal (`npm run dev`), atau jika secara sadar mengaktifkan variabel lingkungan `VITE_ENABLE_STUDIO=true`.

---

## 2. Struktur Folder Proyek

```text
portfolio/
├── .github/workflows/
│   └── deploy.yml              # Otomatis build & deploy ke GitHub Pages saat push ke main
├── public/                     # Aset statis (gambar, model 3D, build game HTML5)
│   ├── games/                  # Folder game versi browser (HTML5/WebGL)
│   │   ├── aether-drift/index.html
│   │   ├── chrono-grid/index.html
│   │   └── starlight-dodger/index.html
│   ├── images/                 # Thumbnail, logo game, ilustrasi 2D, dan sampul novel
│   │   ├── 2d/
│   │   ├── 3d/
│   │   ├── games/
│   │   ├── novels/
│   │   └── websites/
│   └── models/                 # File model 3D (.glb / .gltf / .obj)
│       ├── aether-pedestal.glb
│       ├── mecha-sentinel.glb
│       └── shrine-lantern.glb
├── scripts/
│   └── generate-sample-glb.mjs # Script generator contoh model 3D .glb
├── src/
│   ├── data/                   # PUSAT DATA PORTOFOLIO (edit bagian ini!)
│   │   ├── settings.json       # Toggle aktif/nonaktif Showcase & Pencapaian per kategori
│   │   ├── profile.json        # Nama, bio, kontak footer, & skill per bidang
│   │   ├── achievements.json   # Daftar pencapaian per kategori
│   │   ├── websites.json       # Library karya Website
│   │   ├── models3d.json       # Library karya 3D
│   │   ├── artworks2d.json     # Library karya 2D
│   │   ├── games.json          # Library karya Game & halaman player
│   │   └── novels.json         # Library karya Novel & isi chapter
│   ├── components/             # Komponen UI (Navbar, Footer, Hero, Skills, Library, Modal)
│   └── pages/                  # Halaman Home, Detail Game, Detail Novel, Baca Chapter, Editor
└── PANDUAN_PENGGUNAAN.md       # File panduan ini
```

> **Penting tentang path aset:** Untuk file yang Anda simpan di folder `public/`, tuliskan path relatif tanpa tanda `/` di depan (contoh: `"models/karakter.glb"`, `"images/2d/ilustrasi.png"`, atau `"games/game-saya/index.html"`). Website otomatis menyesuaikannya agar tetap bekerja baik di `localhost` maupun di URL subpath GitHub Pages (`https://username.github.io/nama-repo/`).

---

## 3. Cara Mengedit Isi Portofolio per Kategori

### A. Mengedit Perkenalan Singkat, Nama, Skill, & Kontak (`src/data/profile.json`)
- **`penName`**: Nama pena untuk header & judul tab (`"SunSaKi"`).
- **`fullName`**: Nama asli di bagian perkenalan (`"Denis Firmansyah"`).
- **`bio`**: Array paragraf perkenalan singkat Anda. Tambah/ubah teks di dalam kurung siku `[ "..." , "..." ]`.
- **`contacts`**: Berisi `email`, `whatsappNumber`, `instagramHandle`, `linkedinName`, dan `linkedinUrl`.
  - **Tips:** Pastikan mengganti `linkedinUrl` ke URL profil LinkedIn Anda yang sebenarnya jika berbeda dari contoh bawaan (`https://www.linkedin.com/in/denis-firmansyah`).
- **`skillGroups`**: Daftar keahlian per bidang (`Web Development`, `3D Artist`, `2D Artist`, `Game Developer`, `Novelis & Penulis Fiksi`, serta `Pengurusan Dokumen & Administrasi`). Anda bebas menambah atau mengurangi item pada array `skills`.

### B. Mengedit Pencapaian (`src/data/achievements.json`)
Setiap item pencapaian memiliki:
- `category`: pilih salah satu dari `"website"`, `"3d"`, `"2d"`, `"game"`, `"novel"`, atau `"dokumen"`.
- `title`, `year`, `organizer`, `description`, serta `credentialUrl` (opsional, hapus jika tidak ada).

### C. Menambah / Mengedit Website (`src/data/websites.json`)
- Di kartu library, hanya **Nama Website** (`name`) dan **Deskripsi** (`description`) yang tampil di bawah thumbnail.
- Saat kartu diklik, modal menampilkan pratinjau gambar, deskripsi, *tech stack*, tombol **Kunjungi Website** (`liveUrl`), dan **Source Code** (`repoUrl` opsional).
- Jika website target mengizinkan embed iframe, set `"allowIframePreview": true`. Jika website memblokir iframe (header `X-Frame-Options`), biarkan `false`.

### D. Menambah / Mengedit Model 3D (`src/data/models3d.json`)
- Di kartu library, di bawah thumbnail **hanya ditampilkan Nama Model** (`name`).
- Saat kartu diklik, modal 3D interaktif Three.js akan memuat file dari `modelUrl` dan mengizinkan pengunjung melakukan **rotasi, zoom, geser (pan), reset kamera, auto-putar, wireframe, grid, dan ganti pencahayaan**.
- Field detail yang wajib diisi:
  - `name`: Nama Model
  - `createdAt`: Tanggal Dibuat (contoh: `"14 November 2025"`)
  - `creator`: Kontributor / Creator
  - `ownership`: Hak Kepemilikan
  - `software`: Array software yang digunakan (contoh: `["Blender 4.2", "Substance Painter"]`)
  - `backgroundHint`: Opsional (`"studio"`, `"warm"`, atau `"dramatic"`)

#### Tips Export Model 3D dari Blender ke `.glb`
1. Di Blender, pilih objek yang ingin diekspor lalu klik **File → Export → glTF 2.0 (.glb/.gltf)**.
2. Pada panel kanan:
   - **Format**: pilih **glTF Binary (.glb)** (satu file ringkas berisi mesh, material, dan tekstur).
   - Centang **Apply Modifiers** dan **Include → Selected Objects** (jika hanya mengekspor objek terpilih).
   - Aktifkan kompresi tekstur atau jaga resolusi tekstur maksimal `2048x2048` agar ukuran file ringan (idealnya `< 15 MB`) saat dimuat di web.
3. Simpan file `.glb` ke folder `public/models/`, lalu masukkan path-nya ke `modelUrl` di `src/data/models3d.json`.

### E. Menambah / Mengedit Karya 2D (`src/data/artworks2d.json`)
- Di kartu library, di bawah thumbnail **hanya ditampilkan Nama Gambar** (`name`).
- Saat kartu diklik, modal memuat gambar penuh (`fullImage`) dengan kontrol **Zoom In/Out, Reset, dan Geser**, serta menampilkan detail: `name`, `createdAt`, `creator`, `ownership`, dan `software`.
- Anda bisa menaruh file `.png`, `.jpg`, `.webp`, atau `.svg` di folder `public/images/2d/`.

### F. Menambah / Mengedit Game (`src/data/games.json`)
- Di kartu library, ditampilkan **Nama Game** (`title`), **Genre** (`genres`), dan **Kategori Pembuatan Game** (`creationCategory`, misalnya `"Game Jam"`, `"Bootcamp"`, atau `"Keisengan Sendiri"`).
- Saat diklik, pengunjung diarahkan ke halaman `#/game/<slug>` yang memuat pemutar game versi browser dan seluruh detailnya:
  - `playableUrl`: URL ke game HTML5/WebGL (misalnya `"games/nama-game/index.html"` atau URL embed eksternal seperti link embed itch.io).
  - `logo`: Logo yang tampil bersebelahan dengan nama game.
  - `isPublished`:
    - Jika `true`: bagian Informasi Publikasi tampil, termasuk `publisher` (opsional — jika `publisher.url` diisi maka nama publisher otomatis menjadi hyperlink), `releaseDate`, dan `publishLinks` (multilink, boleh diisi 1, 2, atau lebih platform seperti itch.io, Steam, Google Play, dll.).
    - Jika `false`: bagian publisher, tanggal rilis, dan link publish disembunyikan otomatis.
  - `platformAvailability` (disarankan): daftar platform yang mendukung beserta ikon dan spesifikasi minimal ringkas per platform (`minSpecs`: `os`, `processor`, `memory`, `graphics`, `storage`, `notes`). Ditampilkan pada bagian **Ketersediaan Platform** tepat di bawah nama tiap platform lengkap dengan ikon penjelas.
  - `platforms` & `specs`: tetap disimpan sebagai cadangan (*fallback*) apabila `platformAvailability` tidak diisi.
  - `about` & `features`: deskripsi Tentang Game dan sorotan fitur.

#### Cara Memasukkan Build Game Godot / Unity ke `public/games/`
1. Ekspor game Anda sebagai **HTML5 / WebGL** (pastikan menghasilkan file `index.html` sebagai pintu masuk).
2. Buat folder baru di `public/games/nama-game-anda/` dan salin seluruh hasil export ke dalamnya.
3. **Catatan khusus Unity WebGL untuk GitHub Pages:** Saat export di Unity (*Player Settings → Publishing Settings*), atur **Compression Format** menjadi **Disabled** atau aktifkan **Decompression Fallback**, karena GitHub Pages tidak mengirim header kompresi `.br`/`.gz` kustom secara default.
4. Pada `src/data/games.json`, isi `"playableUrl": "games/nama-game-anda/index.html"`.

### G. Menambah / Mengedit Novel & Chapter (`src/data/novels.json`)
- Di kartu library, ditampilkan **Judul** (`title`) dan **Genre** (`genres`).
- Saat diklik, pengunjung diarahkan ke halaman `#/novel/<slug>` yang menampilkan **Sampul, Judul, Genre, Tahun Terbit, dan Sinopsis**.
- **Pengaturan Akses Baca (`isReadable`):**
  - `"isReadable": true`: menampilkan **Daftar Chapter** (nomor & judul chapter) yang bisa diklik untuk membaca isi cerita lengkap di halaman pembaca (`#/novel/<slug>/chapter/<nomor>`).
  - `"isReadable": false`: **menyembunyikan daftar chapter sepenuhnya** (bahkan jika URL chapter dibuka langsung) dan menggantinya dengan tombol **Minta Akses Baca** yang mengarahkan calon pembaca ke WhatsApp atau Email Anda dengan pesan otomatis.

#### Menggunakan Editor Novel (Word Mode) di Studio (`#/editor`)
Untuk memudahkan penulisan maupun revisi episode panjang (hingga ratusan episode) tanpa mengedit JSON secara manual:
1. Klik **Studio Data Owner** di footer, lalu buka tab **Editor Novel (Word Mode)**.
2. Di panel kiri, cari episode berdasarkan nomor/judul, klik **Episode Baru**, atau pilih episode yang ingin disunting.
3. Toolbar formatting (**Undo/Redo, Paragraf, H2/H3, Bold, Italic, Underline, Strikethrough, Perataan, Kutipan, Daftar Poin/Nomor, Pemisah Adegan, Bersihkan Format, dan Cari & Ganti**) dirancang dengan **overflow internal** sehingga selalu terlihat dan dapat dioperasikan meski Anda sedang menggulir di bagian paling bawah naskah.
4. Gunakan `Ctrl+S` atau tombol **Simpan Episode** untuk menyimpan ke pratinjau lokal. Hasil formatting disimpan pada field `contentHtml` (disanitasi aman saat dirender di halaman baca).
5. Klik **Unduh JSON** (`novels.json`) untuk novel linear, atau **Unduh Episode** + **Unduh Manifest** untuk novel bercabang berbasis split-file.

#### Novel Bercabang & Arsitektur Split-File (`High's Dream`)
Untuk novel bercabang dengan banyak episode agar waktu muat GitHub Pages tetap ringan:
- **`public/novels/<slug>/manifest.json`**: berisi `startNodeId`, daftar kode karakter (`characters`), serta daftar metadata episode ringan (`id`, `number`, `title`, `routeLabel`, `episodeFile`, `nextNodeId`, `isEnding`, dan `choices` tanpa teks panjang).
- **`public/novels/<slug>/episodes/<nodeId>.json`**: berisi isi cerita per episode (`content`, `contentHtml`, `choicePrompt`, `choices[].responseHtml`, dan `afterChoiceHtml`) yang baru dimuat (*lazy load*) saat pembaca membuka episode tersebut.
- Pada `src/data/novels.json`, set `"storyMode": "branching"`, `"startNodeId"`, dan `"manifestUrl": "novels/<slug>/manifest.json"` (dengan `"chapters": []`).
- **Fitur Pembaca Bercabang**:
  - Pilihan interaktif menampilkan teks respons khusus (`responseHtml`) dan teks lanjutan (`afterChoiceHtml`), lalu membuka tombol *Episode Berikutnya* sesuai rute yang dipilih.
  - Progres, pilihan, dan ending yang sudah dibuka disimpan otomatis di `localStorage` pembaca (`sunsaki.novel.progress.v1`).
  - Daftar episode & tab **Peta Rute** bersifat **anti-spoiler**: hanya menampilkan episode yang sudah pernah dikunjungi.
- **Mengedit Percabangan di Studio Lokal**:
  - Buka `npm run dev` → **Studio Data Owner → Editor Novel (Word Mode)**.
  - Ubah mode ke **Bercabang**, gunakan tab **Naskah Utama**, **Percabangan & Opsi**, dan **Lanjutan Setelah Pilihan**.
  - Klik tombol **Validasi** untuk mendeteksi ID duplikat, `nextNodeId` putus, atau node yang tidak terjangkau dari episode awal.
  - Klik **Episode** (`<id>.json`) untuk menyimpan ke `public/novels/<slug>/episodes/`, dan **Manifest** (`manifest.json`) untuk memperbarui `public/novels/<slug>/manifest.json`.

### H. Mengaktifkan / Menonaktifkan Showcase & Pencapaian per Kategori (`src/data/settings.json`)
Buka **Studio Data Owner → Visibilitas & Ringkasan** untuk menyalakan atau mematikan tampilan tiap kategori secara independen:
- **Showcase Karya**: `website`, `3d`, `2d`, `game`, `novel`. Jika seluruh kategori dimatikan, menu *Karya* dan seksi Library disembunyikan otomatis.
- **Pencapaian Karya**: `website`, `3d`, `2d`, `game`, `novel`, `dokumen`. Jika seluruh kategori dimatikan, menu *Pencapaian* dan seksi Pencapaian disembunyikan otomatis.
- Klik **Unduh `settings.json`** lalu perbarui `src/data/settings.json` di repositori GitHub agar pengaturan aktif bagi semua pengunjung.

---

## 4. Menjalankan Secara Lokal di Komputer

Pastikan **Node.js (versi 20 atau lebih baru)** sudah terpasang. Buka terminal di folder proyek `portfolio/`, lalu jalankan:

```bash
# 1. Install dependensi (cukup sekali di awal)
npm install

# 2. Jalankan server pengembangan (live reload)
npm run dev

# 3. Cek TypeScript & buat build produksi ke folder dist/
npm run build

# 4. Pratinjau hasil build produksi secara lokal
npm run preview
```

---

## 5. Cara Deploy Gratis ke GitHub Pages

Proyek ini sudah dilengkapi workflow otomatis di `.github/workflows/deploy.yml`.

### Langkah Pertama Kali (Setup Awal)
1. Buat repositori baru di akun GitHub Anda (misalnya `portfolio`).
2. Hubungkan folder proyek ini ke GitHub dan push ke branch `main`:
   ```bash
   git init
   git add .
   git commit -m "feat: rilis awal portofolio SunSaKi"
   git branch -M main
   git remote add origin https://github.com/USERNAME_ANDA/NAMA_REPO.git
   git push -u origin main
   ```
3. Buka repositori Anda di **GitHub → Settings → Pages**.
4. Pada bagian **Build and deployment → Source**, ubah dari *Deploy from a branch* menjadi **GitHub Actions**.
5. Buka tab **Actions** di repositori Anda, tunggu workflow **Deploy Portofolio SunSaKi ke GitHub Pages** selesai (centang hijau). Website Anda akan langsung online di `https://USERNAME_ANDA.github.io/NAMA_REPO/`.

### Cara Update Data Harian Tanpa Buka Terminal
1. Buka repositori Anda di `github.com` (atau tekan tombol titik `.` di keyboard saat membuka halaman repo untuk masuk ke editor `github.dev`).
2. Buka file yang ingin diubah di folder `src/data/` (misalnya `src/data/novels.json`).
3. Edit isinya, lalu klik **Commit changes** ke branch `main`.
4. GitHub Actions otomatis men-deploy versi terbaru dalam ±1–2 menit.

---

## 6. Troubleshooting Umum

1. **Gambar atau Model 3D tidak muncul setelah deploy ke GitHub Pages:**
   - Pastikan file sudah berada di folder `public/...` dan path di JSON **tidak** memakai slash di awal (benar: `"models/model.glb"`, salah: `"/models/model.glb"`).
   - Pastikan huruf besar/kecil nama file di JSON sama persis dengan nama file di folder `public/` (server Linux GitHub Pages bersifat *case-sensitive*).
2. **Pratinjau Live (Iframe) pada kategori Website tampil blank/menolak koneksi:**
   - Banyak situs eksternal (seperti GitHub atau LinkedIn) mengirim header keamanan `X-Frame-Options: DENY` yang melarang situs mereka dimuat di dalam iframe. Gunakan `"allowIframePreview": false` pada `websites.json` agar modal menampilkan screenshot thumbnail yang rapi beserta tombol **Kunjungi Website**.
3. **File `.glb` terlalu lambat dimuat:**
   - Kompres ukuran tekstur di Blender sebelum export agar total ukuran `.glb` tetap di bawah 10–15 MB.
