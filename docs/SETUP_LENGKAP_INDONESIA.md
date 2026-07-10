# 📘 Panduan Lengkap Setup Claude Status untuk Pemula

> **Dokumen ini akan memandu Anda langkah demi langkah untuk menjalankan project Claude Status di komputer Anda.**
>
> Dibuat khusus untuk pemula — tidak perlu pengalaman coding sebelumnya!

---

## 📋 Daftar Isi

1. [Apa Itu Claude Status?](#1-apa-itu-claude-status)
2. [Persiapan — Apa Saja yang Dibutuhkan](#2-persiapan--apa-saja-yang-dibutuhkan)
3. [Cek Spesifikasi Komputer](#3-cek-spesifikasi-komputer)
4. [Install Node.js dan npm](#4-install-nodejs-dan-npm)
5. [Download Project Claude Status](#5-download-project-claude-status)
6. [Install Semua Dependency](#6-install-semua-dependency)
7. [Build Project](#7-build-project)
8. [Menjalankan Project](#8-menjalankan-project)
9. [Akses Dashboard](#9-akses-dashboard)
10. [Struktur Folder Project](#10-struktur-folder-project)
11. [Command Penting yang Perlu Diketahui](#11-command-penting-yang-perlu-diketahui)
12. [Cara Menggunakan CLI](#12-cara-menggunakan-cli)
13. [Tips dan Trik](#13-tips-dan-trik)
14. [Troubleshooting — Jika Ada Masalah](#14-troubleshooting--jika-ada-masalah)
15. [Glosarium — Istilah Penting](#15-glosarium--istilah-penting)

---

## 1. Apa Itu Claude Status?

**Claude Status** adalah aplikasi **monitoring** (pemantau) untuk **Claude Code**. Claude Code adalah asisten AI dari Anthropic yang membantu programmer menulis kode.

### Analogi Sederhana

Bayangkan Anda punya **dashboard mobil** yang menunjukkan:
- 🚗 Kecepatan kendaraan
- ⛽ Bensin tersisa
- 🌡️ Suhu mesin
- 🔧 Apakah ada yang rusak

**Claude Status** adalah **dashboard untuk Claude Code**. Ia memantau:
- ✅ **Provider AI** — Apakah API provider (Anthropic, OpenAI, dll) berfungsi normal?
- 🤖 **Kinerja Model** — Seberapa cepat model AI merespon?
- 💾 **Penyimpanan** — Berapa banyak data yang terpakai?
- 💰 **Token Usage** — Berapa banyak token yang digunakan? (token = unit yang dihitung AI)
- ⚠️ **Error** — Apakah ada error yang terjadi?
- ⏱️ **Latency** — Seberapa cepat respons AI?

### Keunggulan Claude Status

| Fitur | Keterangan |
|-------|-----------|
| 🔒 **Local-First** | Semua data tetap di komputer Anda. Tidak dikirim ke mana-mana |
| 🆓 **Gratis** | Open source dan gratis digunakan |
| 🎨 **Dashboard Keren** | Tampilan web yang modern dan interaktif |
| 📦 **Plugin** | Bisa ditambahkan fitur kustom |
| 🔌 **Integrasi** | Terhubung langsung dengan Claude Code |

---

## 2. Persiapan — Apa Saja yang Dibutuhkan

Sebelum memulai, pastikan Anda memiliki:

### Perangkat Lunak yang Dibutuhkan

| Software | Versi Minimal | Untuk Apa? |
|----------|---------------|------------|
| **Windows 10/11** | - | Sistem operasi (untuk pengguna Windows) |
| **Node.js** | ≥ 20.0.0 | Menjalankan kode JavaScript di komputer |
| **npm** | ≥ 10.0.0 | Mengelola package/dependency |
| **Git** | Versi terbaru | Download dan mengelola kode |
| **Code Editor** | - | Untuk melihat dan mengedit kode (VSCode recommended) |

### Rekomendasi Code Editor

- **[Visual Studio Code](https://code.visualstudio.com/)** — Gratis, paling populer
- **WebStorm** — Berbayar, lebih lengkap
- **Sublime Text** — Ringan dan cepat

> 💡 **Tips:** Jika Anda pemula, gunakan **Visual Studio Code (VSCode)** . Gratis dan banyak tutorialnya.

---

## 3. Cek Spesifikasi Komputer

Mari kita cek apakah komputer Anda sudah siap.

### Cara Membuka Terminal

**Windows:**
1. Tekan tombol **Windows** + **R**
2. Ketik `cmd` lalu tekan **Enter**
3. Atau klik Start → ketik `cmd` → klik **Command Prompt**

**PowerShell (lebih modern):**
1. Klik kanan tombol Start
2. Pilih **Windows Terminal** atau **PowerShell**

### Cek Node.js

Ketik perintah berikut di terminal:

```bash
node --version
```

**Hasil yang diharapkan:**
```
v20.11.0
```

Atau versi lainnya yang ≥ 20.0.0.

Jika muncul error `'node' is not recognized`, berarti Node.js belum terinstall.

### Cek npm

```bash
npm --version
```

**Hasil yang diharapkan:**
```
10.2.4
```

Atau versi lainnya yang ≥ 10.0.0.

### Cek Git

```bash
git --version
```

**Hasil yang diharapkan:**
```
git version 2.43.0
```

> ✅ **Centang checklist ini:**
> - [ ] Node.js terinstall (versi ≥ 20.0.0)
> - [ ] npm terinstall (versi ≥ 10.0.0)
> - [ ] Git terinstall

---

## 4. Install Node.js dan npm

Jika Node.js atau npm belum terinstall, ikuti langkah berikut:

### Cara Install Node.js (Termasuk npm)

**Langkah 1: Download Installer**

1. Buka [https://nodejs.org](https://nodejs.org)
2. Klik tombol **Download** (pilih versi LTS — disarankan untuk stabilitas)
   - LTS = Long Term Support (dukungan jangka panjang)
   - Versi saat artikel ini ditulis: **22.x LTS**

**Langkah 2: Jalankan Installer**

1. Klik file `.msi` yang sudah di-download
2. Klik **Next** terus hingga selesai
3. **PENTING:** Centang opsi **"Automatically install the necessary tools"**
4. Klik **Install**
5. Tunggu hingga selesai

**Langkah 3: Verifikasi Instalasi**

Buka terminal baru, lalu ketik:

```bash
node --version
npm --version
```

Keduanya harus menampilkan nomor versi.

### Cara Install Git (Opsional)

Jika ingin menggunakan Git untuk download project:

1. Buka [https://git-scm.com](https://git-scm.com)
2. Klik **Download for Windows**
3. Jalankan installer (klik Next terus)
4. Buka terminal dan ketik `git --version` untuk verifikasi

---

## 5. Download Project Claude Status

Ada dua cara untuk mendapatkan project Claude Status.

### Cara A: Download ZIP (Paling Mudah untuk Pemula)

1. Buka browser dan kunjungi: [https://github.com/qoidrifat/agent-status](https://github.com/qoidrifat/agent-status)
2. Klik tombol hijau **"Code"** 
3. Pilih **"Download ZIP"**
4. Ekstrak file ZIP ke folder `D:\Workspace\`
   - Klik kanan file ZIP → **Extract All**
   - Pilih folder tujuan: `D:\Workspace\claude-status`
5. Buka terminal dan masuk ke folder project:

```bash
cd D:\Workspace\claude-status
```

### Cara B: Clone dengan Git (Untuk Developer)

```bash
# Buka terminal, lalu ketik:
cd D:\Workspace
git clone https://github.com/qoidrifat/agent-status.git
cd claude-status
```

### Verifikasi Folder Project

Setelah berhasil, cek apakah file-file penting ada:

```bash
# Windows
dir

# Harusnya muncul file-file seperti:
# package.json
# README.md
# tsconfig.json
# turbo.json
# folder packages/
```

> ✅ **Centang checklist:**
> - [ ] Project sudah di-download
> - [ ] File `package.json` ada di folder utama
> - [ ] Folder `packages/` ada

---

## 6. Install Semua Dependency

**Dependency** adalah library/pustaka tambahan yang dibutuhkan project. Anggap saja seperti bahan-bahan masakan — project ini butuh banyak bahan sebelum bisa "dimasak".

### Jalankan Perintah Install

```bash
# Pastikan Anda berada di folder D:\Workspace\claude-status
npm install
```

Proses ini akan mengunduh semua dependency yang dibutuhkan. **Tunggu hingga selesai** (bisa 1-5 menit tergantung kecepatan internet).

### Yang Terjadi Saat Install

```
npm install
  │
  ├── 1. Membaca file package.json (daftar dependency)
  ├── 2. Mengunduh semua package dari internet
  ├── 3. Membuat folder node_modules/ (ribuan file!)
  ├── 4. Membuat file package-lock.json (versi akurat)
  └── 5. Selesai ✅
```

### Verifikasi Install

```bash
# Cek apakah folder node_modules ada
dir node_modules

# Cek jumlah package terinstall (akan sangat banyak)
dir node_modules | find /c "d"
```

### Jika Terjadi Error Saat Install

```bash
# Solusi 1: Bersihkan cache npm
npm cache clean --force

# Solusi 2: Hapus node_modules dan install ulang
rm -rf node_modules
rm package-lock.json
npm install
```

> 💡 **Tips:** Folder `node_modules` bisa berisi ribuan file. Wajar jika install memakan waktu.

> ✅ **Centang checklist:**
> - [ ] `npm install` selesai tanpa error
> - [ ] Folder `node_modules` ada
> - [ ] File `package-lock.json` ada

---

## 7. Build Project

**Build** adalah proses mengkompilasi kode TypeScript menjadi JavaScript yang bisa dijalankan komputer. Anggap saja seperti **menerjemahkan** kode dari bahasa TypeScript ke bahasa JavaScript.

### Jalankan Build

```bash
npm run build
```

### Yang Terjadi Saat Build

```
npm run build
  │
  ├── 1. Build package core
  ├── 2. Build package storage (database)
  ├── 3. Build package monitor
  ├── 4. Build package telemetry
  ├── 5. Build package plugins
  ├── 6. Build package api (server)
  ├── 7. Build package cli (command line)
  ├── 8. Build package dashboard (website)
  ├── 9. Build package integrations
  └── 10. Selesai ✅ Semua package berhasil di-build!
```

### Output yang Diharapkan

```
@claude-status/core@1.0.0 build
@claude-status/storage@1.0.0 build
@claude-status/monitor@1.0.0 build
@claude-status/telemetry@1.0.0 build
@claude-status/plugins@1.0.0 build
@claude-status/api@1.0.0 build
@claude-status/cli@1.0.0 build
@claude-status/dashboard@1.0.0 build
@claude-status/integrations@1.0.0 build
```

Semua harus menampilkan **"Build success"** atau **"⚡️ Build success"**.

### Jika Build Error

Project ini sudah dalam kondisi **clean build** (tidak ada error). Namun jika ada error, coba:

```bash
# Hapus semua hasil build sebelumnya
npm run clean

# Build ulang
npm run build
```

> ✅ **Centang checklist:**
> - [ ] Build berhasil — semua package ✅
> - [ ] Tidak ada error berwarna merah

---

## 8. Menjalankan Project

Ada beberapa cara untuk menjalankan project.

### Mode Development (Untuk Pengembangan)

Mode development cocok jika Anda ingin melihat perubahan kode secara langsung (auto-reload).

```bash
# Dari folder project (D:\Workspace\claude-status)
npm run dev
```

Perintah ini akan menjalankan semua service dengan mode **hot reload** — setiap perubahan kode akan otomatis terlihat tanpa perlu restart.

### Mode Production (Untuk Penggunaan)

```bash
# Step 1: Build dulu
npm run build

# Step 2: Jalankan API server (di terminal 1)
cd packages/api
npm start

# Step 3: Jalankan dashboard (di terminal 2 — baru)
cd packages/dashboard
npm start
```

### Cara Membuka Terminal Baru

**Windows:**
1. Tekan **Windows** + **R**
2. Ketik `cmd` lalu Enter
3. Atau klik kanan Start → **Windows Terminal**

### Yang Akan Terlihat

Setelah menjalankan `npm run dev`, terminal akan menampilkan:

```
> claude-status@1.0.0 dev
> npm run dev --workspaces --if-present

> @claude-status/api@1.0.0 dev
> Server running on http://localhost:3001

> @claude-status/dashboard@1.0.0 dev
> Ready on http://localhost:5678
```

Artinya:
- **API Server** berjalan di `http://localhost:3001`
- **Dashboard** berjalan di `http://localhost:5678`

> ✅ **Centang checklist:**
> - [ ] Server berjalan tanpa error
> - [ ] Ada tulisan "Server running on http://localhost:3001"
> - [ ] Ada tulisan "Ready on http://localhost:5678"

---

## 9. Akses Dashboard

### Buka Dashboard

1. Buka browser (Chrome, Edge, Firefox)
2. Ketik di address bar: **`http://localhost:5678`**
3. Tekan Enter

### Yang Akan Terlihat

Halaman dashboard akan menampilkan:

```
┌─────────────────────────────────────────────────┐
│  🔍 Claude Status                    🔔 ⚙️    │
│                                                    │
│  Dashboard Overview                                │
│  Real-time monitoring untuk Claude Code            │
│                                                    │
│  ┌─────────────────┐  ┌─────────────────┐         │
│  │ Health Score    │  │ API Providers   │         │
│  │ [████████░░] 85%│  │ 3 Healthy       │         │
│  └─────────────────┘  └─────────────────┘         │
│                                                    │
│  ┌─────────────────┐  ┌─────────────────┐         │
│  │ Model Perform.  │  │ Storage Usage   │         │
│  │ 5 models active │  │ 45% used        │         │
│  └─────────────────┘  └─────────────────┘         │
│                                                    │
│  ┌─────────────────┐  ┌─────────────────┐         │
│  │ Token Usage     │  │ Error Tracking  │         │
│  │ 1.2M tokens     │  │ 3 errors        │         │
│  └─────────────────┘  └─────────────────┘         │
└─────────────────────────────────────────────────┘
```

### Halaman-Halaman Dashboard

| Halaman | URL | Fungsi |
|---------|-----|--------|
| **Overview** | `http://localhost:5678` | Ringkasan semua metrik |
| **Providers** | `http://localhost:5678/providers` | Status API provider |
| **Models** | `http://localhost:5678/models` | Kinerja model AI |
| **Storage** | `http://localhost:5678/storage` | Penggunaan penyimpanan |
| **Tokens** | `http://localhost:5678/tokens` | Pemakaian token |
| **Latency** | `http://localhost:5678/latency` | Waktu respons |
| **Errors** | `http://localhost:5678/errors` | Error dan masalah |
| **Logs** | `http://localhost:5678/logs` | Catatan sistem |
| **Settings** | `http://localhost:5678/settings` | Pengaturan |
| **Alerts** | `http://localhost:5678/alerts` | Peringatan |
| **Events** | `http://localhost:5678/events` | Aktivitas sistem |
| **Plugins** | `http://localhost:5678/plugins` | Plugin |

### Cara Navigasi

Gunakan sidebar di sebelah kiri untuk berpindah halaman. Setiap ikon mewakili halaman yang berbeda.

> ✅ **Centang checklist:**
> - [ ] Dashboard terbuka di browser
> - [ ] Ada tampilan "Dashboard Overview"
> - [ ] Sidebar navigasi muncul di kiri

---

## 10. Struktur Folder Project

Berikut adalah penjelasan struktur folder project:

```
D:\Workspace\claude-status\          ← Folder utama project
│
├── 📁 packages\                      ← Semua kode utama ada di sini
│   │
│   ├── 📁 core\                      ← Jantung/logika bisnis aplikasi
│   │   └── 📁 src\
│   │       └── index.ts              ← Kode inti
│   │
│   ├── 📁 storage\                   ← Database (SQLite + Turso)
│   │   ├── 📁 src\
│   │   │   ├── database.ts           ← Koneksi SQLite lokal
│   │   │   ├── health.ts             ← Pengecekan kesehatan DB
│   │   │   ├── turso.ts              ← Koneksi Turso (cloud)
│   │   │   └── types.ts              ← Tipe data
│   │   └── package.json
│   │
│   ├── 📁 api\                       ← Server API (Express.js)
│   │   └── 📁 src\
│   │       └── index.ts              ← REST API + WebSocket
│   │
│   ├── 📁 dashboard\                 ← Website dashboard (Next.js)
│   │   ├── 📁 app\                   ← Halaman-halaman web
│   │   ├── 📁 components\            ← Komponen UI
│   │   ├── 📁 lib\                   ← Kode bantuan
│   │   └── 📁 components\ui\         ← Tombol, card, badge, dll.
│   │
│   ├── 📁 cli\                       ← Command Line Interface
│   │   └── 📁 src\
│   │       ├── cli.ts                ← Program CLI utama
│   │       └── index.ts              ← Ekspor CLI
│   │
│   ├── 📁 monitor\                   ← Mesin monitoring
│   ├── 📁 telemetry\                 ← Koleksi data telemetri
│   ├── 📁 plugins\                   ← Sistem plugin
│   └── 📁 integrations\              ← Integrasi dengan Claude Code
│
├── 📁 docs\                          ← Dokumentasi
│   └── TURSO_SETUP.md               ← Panduan Turso (Bahasa Indonesia)
│
├── 📄 package.json                   ← Daftar dependency & script
├── 📄 tsconfig.json                  ← Konfigurasi TypeScript
├── 📄 turbo.json                     ← Konfigurasi Turbo (build system)
├── 📄 README.md                      ← Dokumentasi utama (Inggris)
├── 📄 SETUP.md                       ← Panduan setup (Inggris)
└── 📄 ARCHITECTURE.md                ← Dokumentasi arsitektur
```

### Penjelasan Sederhana Setiap Package

| Package | Analogi | Fungsi |
|---------|---------|--------|
| `core` | 🧠 **Otak** | Logika utama, aturan bisnis |
| `storage` | 💾 **Lemari arsip** | Menyimpan dan mengambil data |
| `monitor` | 📡 **Radar** | Memantau semua aktivitas |
| `telemetry` | 📊 **Pencatat** | Mengumpulkan data statistik |
| `api` | 🚪 **Pintu** | Menghubungkan dashboard dengan data |
| `dashboard` | 🖥️ **Layar monitor** | Tampilan untuk user |
| `cli` | ⌨️ **Keyboard** | Perintah dari terminal |
| `plugins` | 🔌 **Colokan** | Fitur tambahan |
| `integrations` | 🔗 **Konektor** | Menghubungkan ke Claude Code |

---

## 11. Command Penting yang Perlu Diketahui

### Command dari Folder Utama

Berjalan dari `D:\Workspace\claude-status`:

| Perintah | Fungsi | Kapan Dipakai |
|----------|--------|---------------|
| `npm install` | Install semua dependency | Pertama kali clone project |
| `npm run build` | Build semua package | Setelah install, atau setelah ubah kode |
| `npm run dev` | Jalankan mode development | Saat ingin ngoding |
| `npm test` | Jalankan semua test | Untuk cek apakah kode berfungsi |
| `npm run lint` | Cek kualitas kode | Sebelum commit |
| `npm run clean` | Hapus semua hasil build | Jika build error |
| `npm run format` | Rapikan format kode | Agar kode rapi |

### Command per Package

| Perintah | Fungsi |
|----------|--------|
| `cd packages/core && npm run build` | Build package core saja |
| `cd packages/storage && npm run build` | Build package storage saja |
| `cd packages/dashboard && npm run dev` | Jalankan dashboard saja |
| `cd packages/api && npm start` | Jalankan API server saja |
| `cd packages/cli && npm run build` | Build CLI saja |

### Command Cek Kualitas

| Perintah | Fungsi |
|----------|--------|
| `npm run lint` | Cek error di kode (ESLint) |
| `npm run typecheck` | Cek error tipe data (TypeScript) |
| `npm run format` | Rapikan kode otomatis (Prettier) |

---

## 12. Cara Menggunakan CLI

CLI (Command Line Interface) adalah cara menggunakan Claude Status dari terminal.

### Melihat Semua Perintah

```bash
# Jika sudah di-link secara global
claude-status --help

# Atau jalankan langsung dari folder packages/cli
node packages/cli/dist/cli.js --help
```

### Perintah CLI yang Tersedia

#### Perintah Monitoring

```bash
# Cek status kesehatan
claude-status health

# Lihat daftar provider
claude-status providers

# Lihat model AI
claude-status models

# Cek penggunaan storage
claude-status storage

# Lihat pemakaian token
claude-status tokens

# Lihat error terbaru
claude-status errors
```

#### Perintah Service

```bash
# Mulai service
claude-status start

# Hentikan service
claude-status stop

# Restart service
claude-status restart

# Cek status service
claude-status status

# Lihat log
claude-status logs
```

#### Perintah Konfigurasi

```bash
# Lihat konfigurasi saat ini
claude-status config show

# Edit konfigurasi
claude-status config edit

# Reset ke pengaturan awal
claude-status config reset
```

#### Perintah Diagnostik

```bash
# Jalankan diagnosa
claude-status diagnose

# Audit konfigurasi
claude-status audit

# Buat laporan
claude-status report
```

---

## 13. Tips dan Trik

### Tips untuk Pemula

1. **Jangan takut error** — Error adalah hal wajar. Bacalah pesan error dengan teliti, biasanya sudah ada petunjuk cara memperbaikinya.

2. **Gunakan terminal yang sama** — Saat menjalankan `npm run dev`, biarkan terminal tersebut terbuka. Buka terminal baru untuk perintah lain.

3. **Simpan .env dengan aman** — File `.env` berisi konfigurasi rahasia. Jangan pernah di-commit ke GitHub!

4. **Commit sering** — Setelah membuat perubahan, segera commit. Gunakan pesan commit yang jelas seperti "Menambahkan fitur X" atau "Memperbaiki bug Y".

### Tips Performance

1. **Tutup aplikasi berat** — Saat build, tutup aplikasi berat seperti Photoshop atau browser dengan banyak tab.

2. **Gunakan terminal yang ringan** — Windows Terminal lebih ringan dari VSCode terminal.

3. **Matikan antivirus sementara** — Antivirus kadang memperlambat proses build.

### Tips Development

1. **Mode Development** — Gunakan `npm run dev` untuk hot reload. Setiap perubahan kode akan otomatis terlihat.

2. **Build per package** — Jika hanya mengubah satu package, build package itu saja. Lebih cepat dari build semua.

3. **Cek lint dulu** — Jalankan `npm run lint` sebelum build untuk menghemat waktu.

---

## 14. Troubleshooting — Jika Ada Masalah

### Error: 'node' is not recognized

**Artinya:** Node.js belum terinstall atau tidak terdeteksi.

**Solusi:**
1. Install Node.js dari [nodejs.org](https://nodejs.org)
2. Restart komputer
3. Buka terminal baru dan coba lagi

### Error: 'npm' is not recognized

**Artinya:** npm belum terinstall.

**Solusi:**
1. npm biasanya ikut terinstall dengan Node.js
2. Coba install ulang Node.js
3. Pastikan centang opsi "Add to PATH" saat install

### Error: npm install gagal

**Artinya:** Gagal mengunduh dependency.

**Solusi:**
```bash
# 1. Bersihkan cache
npm cache clean --force

# 2. Hapus node_modules
rm -rf node_modules
rm package-lock.json

# 3. Install ulang
npm install
```

### Error: Build failed

**Artinya:** Gagal mengkompilasi kode.

**Solusi:**
```bash
# 1. Hapus hasil build
npm run clean

# 2. Install ulang dependency
npm install

# 3. Build ulang
npm run build
```

### Error: Port already in use

**Artinya:** Port yang dibutuhkan sudah dipakai aplikasi lain.

**Solusi:**
```bash
# Cari aplikasi yang memakai port
netstat -ano | findstr :5678
netstat -ano | findstr :3001

# Hentikan aplikasi tersebut (ganti PID dengan angka dari atas)
taskkill /PID 1234 /F

# Atau ganti port di file .env
# PORT=5679
# NEXT_PUBLIC_API_URL=http://localhost:3002/api
```

### Dashboard Tidak Bisa Dibuka

**Artinya:** Dashboard gagal di-load.

**Solusi:**
1. Pastikan `npm run dev` masih berjalan
2. Cek URL: harus `http://localhost:5678` (bukan https)
3. Coba refresh browser (F5)
4. Restart server (Ctrl+C untuk stop, lalu `npm run dev` lagi)

### Error: Module not found

**Artinya:** File atau package yang dibutuhkan tidak ditemukan.

**Solusi:**
```bash
# Install ulang dependency
npm install

# Build ulang
npm run build
```

### Error: TypeScript Error

**Artinya:** Ada kesalahan tipe data di kode TypeScript.

**Solusi:**
1. Baca pesan error — biasanya sudah menunjukkan file dan baris yang error
2. Perbaiki tipe data yang salah
3. Jalankan `npx tsc --noEmit` untuk cek lagi
4. Jalankan `npm run build` untuk build ulang

### Checklist Masalah Umum

Jika ada masalah, cek hal-hal berikut:

- [ ] Apakah sudah menjalankan `npm install`?
- [ ] Apakah sudah menjalankan `npm run build`?
- [ ] Apakah terminal masih berjalan (tidak terstop)?
- [ ] Apakah URL yang diketik sudah benar?
- [ ] Apakah ada aplikasi lain yang menggunakan port yang sama?
- [ ] Apakah koneksi internet stabil?

---

## 15. Glosarium — Istilah Penting

| Istilah | Arti Sederhana | Penjelasan |
|---------|---------------|------------|
| **Build** | **Memasak** | Mengubah kode TypeScript menjadi JavaScript |
| **CLI** | **Keyboard ajaib** | Cara menggunakan program dari terminal |
| **Dashboard** | **Layar monitor** | Tampilan website untuk melihat data |
| **Dependency** | **Bahan masakan** | Library tambahan yang dibutuhkan project |
| **Dev** | **Mode latihan** | Mode pengembangan dengan auto-reload |
| **Endpoint** | **Pintu** | URL API yang bisa diakses |
| **ESLint** | **Korektor** | Alat untuk mengecek kualitas kode |
| **Git** | **Mesin waktu** | Alat untuk menyimpan riwayat perubahan kode |
| **Hot Reload** | **Auto-refresh** | Perubahan kode langsung terlihat tanpa restart |
| **Localhost** | **Komputer sendiri** | Alamat untuk akses lokal (127.0.0.1) |
| **LTS** | **Versi stabil** | Versi software yang didukung jangka panjang |
| **Middleware** | **Pos keamanan** | Kode yang memproses request sebelum sampai ke tujuan |
| **Monorepo** | **Rumah bersama** | Banyak package dalam satu project |
| **npm** | **Toko aplikasi** | Pengelola package JavaScript |
| **Package** | **Modul** | Bagian dari project yang punya fungsi spesifik |
| **Port** | **Pintu nomor** | Nomor yang digunakan aplikasi untuk berkomunikasi |
| **Provider** | **Penyedia** | Layanan AI (Anthropic, OpenAI, dll) |
| **Route** | **Jalan** | URL path yang bisa diakses |
| **SQLite** | **Lemari arsip lokal** | Database yang tersimpan di file |
| **Terminal** | **Layar hitam** | Antarmuka teks untuk menjalankan perintah |
| **Token** | **Kata sandi sementara** | Unit yang dihitung AI (input/output) |
| **TypeScript** | **JavaScript + alamat** | JavaScript dengan tipe data |
| **URL** | **Alamat website** | Alamat untuk mengakses sumber daya |

---

## 🎉 Selamat! Project Siap Digunakan

Anda telah berhasil melakukan setup Claude Status! Berikut ringkasan yang sudah Anda lakukan:

### Yang Sudah Dilakukan

| Langkah | Status | 
|---------|--------|
| ✅ Cek spesifikasi komputer | ✅ |
| ✅ Install Node.js & npm | ✅ |
| ✅ Download project | ✅ |
| ✅ Install dependency | ✅ |
| ✅ Build project | ✅ |
| ✅ Menjalankan project | ✅ |
| ✅ Akses dashboard | ✅ |

### Yang Bisa Dilakukan Selanjutnya

1. 🖥️ **Jelajahi dashboard** — Buka `http://localhost:5678`
2. 📖 **Baca dokumentasi lain** — Lihat file di folder `docs/`
3. 🔧 **Kustomisasi** — Sesuaikan pengaturan di dashboard
4. 💡 **Pelajari kode** — Mulai dari `packages/core` untuk yang paling sederhana
5. 🐛 **Laporkan bug** — Jika menemukan masalah, laporkan di GitHub Issues

### Perintah Cepat yang Sering Dipakai

```bash
# Dari folder D:\Workspace\claude-status

npm install        # Install dependency (pertama kali)
npm run build      # Build project
npm run dev        # Jalankan project
```

---

> **Dokumen ini dibuat khusus untuk pemula yang ingin memulai dengan Claude Status.**
>
> Jika ada yang kurang jelas, jangan ragu untuk bertanya atau mencari bantuan di komunitas.
>
> *Selamat belajar dan semoga sukses! 🚀*
