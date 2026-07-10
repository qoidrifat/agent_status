# Panduan Setup Turso Database untuk Claude Status

> **Dokumen ini menjelaskan cara mengintegrasikan Turso Database ke dalam Claude Status secara lengkap dan mudah dipahami.**

---

## 1. Pendahuluan

### Apa Itu Turso?

Turso adalah platform database SQLite yang terdistribusi dan dapat diakses dari jarak jauh (remote). Turso dibangun di atas **libSQL**, yaitu fork open-source dari SQLite yang dikembangkan oleh Turso. Dengan Turso, Anda bisa menyimpan data SQLite Anda di cloud dan mengaksesnya dari mana saja.

### Mengapa Claude Status Menggunakan Turso?

Claude Status bersifat **local-first**, artinya data utama disimpan secara lokal menggunakan SQLite bawaan Node.js (`node:sqlite`). Namun, Turso ditambahkan sebagai lapisan opsional yang memberikan beberapa keuntungan:

| Fitur | SQLite Lokal | SQLite Lokal + Turso |
|-------|-------------|----------------------|
| **Kecepatan** | Sangat cepat (lokal) | Tetap cepat, dengan opsi remote |
| **Akses Remote** | ❌ Tidak bisa | ✅ Bisa dari perangkat lain |
| **Backup Otomatis** | ❌ Manual | ✅ Otomatis di cloud |
| **Replikasi** | ❌ Tidak ada | ✅ Multi-region |
| **Ketahanan Data** | 👍 Baik | ✅ Lebih baik (cloud backup) |
| **Privasi** | ✅ Data lokal 100% | ✅ Data tetap aman |

> **PENTING:** Turso bersifat **opsional**. Claude Status tetap berjalan sempurna tanpa Turso. Jika Anda tidak mengkonfigurasi Turso, semua data tetap tersimpan aman di komputer lokal Anda.

### Keuntungan Menggunakan Turso

1. **Sinkronisasi Multi-Perangkat** — Akses data monitoring dari laptop, server, atau perangkat lain
2. **Backup Otomatis** — Data Anda tetap aman meskipun hard drive rusak
3. **Replikasi Global** — Database direplikasi ke beberapa region untuk ketersediaan tinggi
4. **Monitoring Jarak Jauh** — Dashboard Claude Status bisa diakses dari mana saja
5. **Skalabilitas** — Turso mendukung hingga jutaan baris data tanpa penurunan performa

---

## 2. Arsitektur Sistem

Berikut adalah diagram arsitektur Claude Status setelah integrasi Turso:

```
┌─────────────────────────────────────────────────┐
│           Claude Status Dashboard               │
│           (Next.js - Port 5678)                 │
│                                                   │
│  ┌───────────────────────────────────────────┐   │
│  │  Database Status Card                     │   │
│  │  ├─ Health: Healthy / Degraded / Down     │   │
│  │  ├─ Connection: Connected / Disconnected  │   │
│  │  ├─ Local SQLite → Online / Offline       │   │
│  │  └─ Turso (Remote) → Online / Offline     │   │
│  └───────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────┘
                       │ HTTP / WebSocket
                       ▼
┌─────────────────────────────────────────────────┐
│              Backend API Server                 │
│           (Express.js - Port 3001)              │
│                                                   │
│  ┌─────────────────┐  ┌──────────────────────┐  │
│  │  REST API       │  │  WebSocket Server    │  │
│  │  /api/*         │  │  /ws                 │  │
│  └────────┬────────┘  └──────────┬───────────┘  │
│           │                      │               │
│           └──────────┬───────────┘               │
│                      ▼                           │
│  ┌──────────────────────────────────────────┐    │
│  │         Storage Layer                   │    │
│  │  ┌─────────────────┐ ┌────────────────┐ │    │
│  │  │  Local SQLite   │ │  Turso (libSQL)│ │    │
│  │  │  (node:sqlite)  │ │  (opsional)    │ │    │
│  │  └────────┬────────┘ └───────┬────────┘ │    │
│  └───────────┼──────────────────┼───────────┘    │
└──────────────┼──────────────────┼────────────────┘
               │                  │
               ▼                  ▼
    ┌──────────────────┐  ┌──────────────────┐
    │  ~/.claude-status│  │   Turso Cloud    │
    │  /claude-status  │  │   (libSQL Server)│
    │  .db (file lokal)│  │                  │
    └──────────────────┘  └──────────────────┘
```

### Alur Data Secara Sederhana

1. **Dashboard** (Next.js) menampilkan data monitoring di browser
2. **Backend API** (Express.js) menyediakan data melalui REST API dan WebSocket
3. **Storage Layer** mengelola dua database:
   - **Local SQLite**: Database utama, selalu aktif, menyimpan data di file lokal
   - **Turso**: Database remote opsional, digunakan jika dikonfigurasi
4. **Turso Cloud**: Menyimpan replika database di cloud untuk akses jarak jauh

> **Catatan:** Jika Turso tidak dikonfigurasi, seluruh sistem tetap berjalan normal menggunakan SQLite lokal saja.

---

## 3. Prasyarat

Sebelum memulai, pastikan sistem Anda memenuhi persyaratan berikut:

### Kebutuhan Minimum

| Komponen | Versi Minimum | Cara Cek |
|----------|---------------|----------|
| **Node.js** | ≥ 20.0.0 | `node --version` |
| **npm** | ≥ 10.0.0 | `npm --version` |
| **Git** | Versi terbaru | `git --version` |
| **Akun Turso** | - | Dibuat di [turso.tech](https://turso.tech) |
| **Turso CLI** | Versi terbaru | `turso --version` |

### Cara Cek Prasyarat

Buka terminal atau command prompt, lalu jalankan perintah berikut:

```bash
# Cek Node.js
node --version
# Output contoh: v20.11.0

# Cek npm
npm --version
# Output contoh: 10.2.4

# Cek Git
git --version
# Output contoh: git version 2.43.0
```

---

## 4. Membuat Akun Turso

### Langkah 1: Registrasi

1. Buka browser dan kunjungi **[https://turso.tech](https://turso.tech)**
2. Klik tombol **"Get Started"** atau **"Sign Up"** di pojok kanan atas
3. Pilih metode registrasi:
   - **GitHub**: Direkomendasikan, paling cepat
   - **Google**: Alternatif jika lebih nyaman
   - **Email**: Gunakan alamat email dan password

> 💡 **Tips:** Registrasi menggunakan GitHub lebih cepat karena tidak perlu verifikasi email tambahan.

### Langkah 2: Verifikasi Email (Jika menggunakan Email)

1. Cek kotak masuk email Anda
2. Klik tautan verifikasi yang dikirim oleh Turso
3. Login ke dashboard Turso

### Langkah 3: Dashboard Turso

Setelah berhasil login, Anda akan melihat halaman dashboard Turso yang berisi:

```
┌─────────────────────────────────────────────┐
│  Turso Dashboard                            │
│                                             │
│  ├── Databases      → (Daftar database)    │
│  ├── Organizations  → (Pengaturan tim)     │
│  ├── Billing        → (Informasi harga)    │
│  └── Settings       → (Pengaturan akun)    │
│                                             │
│  [Create Database]  ← Tombol untuk membuat  │
│                       database baru          │
└─────────────────────────────────────────────┘
```

---

## 5. Install Turso CLI

Turso CLI adalah alat baris perintah yang digunakan untuk mengelola database Turso dari terminal.

### Windows

**Metode 1: Install via npm (Direkomendasikan)**

```bash
npm install -g @turso/cli
```

**Metode 2: Install via PowerShell (Scoop)**

```powershell
scoop bucket add turso https://github.com/turso-dev/scoop-turso.git
scoop install turso
```

**Metode 3: Download Binary**

1. Buka [halaman rilis Turso CLI](https://github.com/turso-dev/cli/releases)
2. Cari file `turso-windows-amd64.exe` atau `turso-windows-amd64.zip`
3. Download dan ekstrak ke folder `C:\Program Files\turso`
4. Tambahkan folder tersebut ke PATH Windows

### macOS

**Menggunakan Homebrew (Direkomendasikan)**

```bash
brew install turso
```

### Linux

**Menggunakan Script Instalasi**

```bash
curl -sSfL https://get.turso.tech/install.sh | bash
```

Atau jika Anda menggunakan **npm**:

```bash
npm install -g @turso/cli
```

### Verifikasi Instalasi

Setelah selesai menginstall, verifikasi bahwa Turso CLI terinstall dengan benar:

```bash
turso --version
```

**Output yang diharapkan:**

```
turso version v0.96.0
```

> **Catatan:** Versi yang terinstall mungkin berbeda. Yang penting, perintah ini tidak mengembalikan error.

---

## 6. Login ke Turso

Sebelum bisa menggunakan Turso CLI, Anda harus login terlebih dahulu.

### Perintah Login

```bash
turso auth login
```

### Yang Terjadi

1. Browser akan terbuka secara otomatis
2. Halaman login Turso akan muncul
3. Login dengan akun yang sudah Anda buat sebelumnya
4. Setelah berhasil login, browser akan menampilkan pesan sukses
5. Kembali ke terminal

### Output yang Diharapkan

```
$ turso auth login
Press any key to open the browser for login or q to exit.
✔ Waiting for login...
✔ Login successful as your-email@example.com
```

### Verifikasi Login

Untuk memastikan login berhasil:

```bash
turso auth whoami
```

**Output:**

```
You are logged in as your-email@example.com (organization: personal)
```

---

## 7. Membuat Database

Setelah login berhasil, langkah selanjutnya adalah membuat database Turso.

### Perintah Membuat Database

```bash
turso db create claude-status
```

### Output yang Diharapkan

```
$ turso db create claude-status
Created database claude-status at https://claude-status-username.turso.io

Database claude-status created successfully

Name:           claude-status
URL:            libsql://claude-status-username.turso.io
Location:       us-east-1
Instance:       us-east-1
```

### Penjelasan Output

| Field | Keterangan |
|-------|-----------|
| **Name** | Nama database yang Anda buat |
| **URL** | Alamat koneksi database (digunakan untuk konfigurasi) |
| **Location** | Region server tempat database dibuat |
| **Instance** | Instance spesifik database |

### Melihat Daftar Database

```bash
turso db list
```

**Output:**

```
$ turso db list
Name              URL                                              Location    Status
──────            ─────                                             ────────    ──────
claude-status     libsql://claude-status-username.turso.io         us-east-1   available
```

---

## 8. Membuat Token

Token digunakan untuk autentikasi saat aplikasi Anda terhubung ke database Turso.

### Perintah Membuat Token

```bash
turso db tokens create claude-status
```

### Output yang Diharapkan

```
$ turso db tokens create claude-status
Token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJ0dXJzbyIsInN1YiI6ImNsYXVkZS1zdGF0dXMiLCJpYXQiOjE3MTc3MjU4ODF9.example_token_value_here
```

> ⚠️ **PENTING:** Token ini bersifat rahasia! Jangan pernah membagikannya atau menyimpannya di repositori publik. Token ini memberikan akses penuh ke database Anda.

### Fungsi Token

Token digunakan untuk:
- **Autentikasi**: Membuktikan bahwa aplikasi Anda berhak mengakses database
- **Otorisasi**: Mengontrol akses ke database tertentu
- **Keamanan**: Memastikan hanya aplikasi yang sah yang bisa terhubung

### Membuat Token dengan Masa Berlaku (Opsional)

```bash
# Token berlaku 30 hari
turso db tokens create claude-status --expiration 30d

# Token berlaku 1 tahun
turso db tokens create claude-status --expiration 365d
```

---

## 9. Konfigurasi Environment

Setelah database dan token berhasil dibuat, langkah selanjutnya adalah mengkonfigurasi environment variables.

### Mendapatkan URL Database

```bash
turso db show claude-status --url
```

**Output:**

```
libsql://claude-status-username.turso.io
```

### Membuat File .env

Buat file `.env` di direktori utama proyek (`D:\Workspace\claude-status`):

```bash
# Dari terminal (Windows - CMD)
copy .env.example .env

# Atau dari terminal (PowerShell)
Copy-Item .env.example .env

# Atau dari terminal (Git Bash / WSL)
cp .env.example .env
```

### Mengisi Konfigurasi Turso

Buka file `.env` dengan text editor, lalu isi konfigurasi Turso:

```env
# --- Turso (opsional - database remote) ---
# URL Database: Dapatkan dari perintah: turso db show claude-status --url
TURSO_DATABASE_URL=libsql://claude-status-username.turso.io

# Auth Token: Dapatkan dari perintah: turso db tokens create claude-status
TURSO_AUTH_TOKEN=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# --- Konfigurasi Lokal (opsional) ---
# CLAUDE_STATUS_DB=C:\Users\Anda\.claude-status\claude-status.db

# --- API Server ---
# PORT=3001

# --- Dashboard ---
# NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### Penjelasan Setiap Variabel

| Variabel | Wajib? | Deskripsi |
|----------|--------|-----------|
| `TURSO_DATABASE_URL` | ✅ Ya | URL koneksi ke database Turso (format: `libsql://...`) |
| `TURSO_AUTH_TOKEN` | ✅ Ya | Token autentikasi untuk akses database |
| `CLAUDE_STATUS_DB` | ❌ Opsional | Lokasi file database SQLite lokal (default: `~/.claude-status/claude-status.db`) |
| `PORT` | ❌ Opsional | Port untuk API server (default: 3001) |
| `NEXT_PUBLIC_API_URL` | ❌ Opsional | URL API untuk dashboard (default: `http://localhost:3001/api`) |

> 💡 **Tips:** Jika Anda tidak ingin menggunakan Turso, cukup biarkan `TURSO_DATABASE_URL` dan `TURSO_AUTH_TOKEN` kosong. Claude Status akan berjalan normal menggunakan SQLite lokal.

---

## 10. Struktur Folder

Setelah integrasi Turso, berikut adalah struktur folder yang relevan:

```
claude-status/
│
├── packages/
│   ├── storage/                    # Package storage (database layer)
│   │   ├── src/
│   │   │   ├── index.ts           # Ekspor publik (termasuk fungsi Turso)
│   │   │   ├── database.ts        # Koneksi SQLite lokal (node:sqlite)
│   │   │   ├── health.ts          # Health check database (lokal + Turso)
│   │   │   ├── repository.ts      # Repository pattern untuk akses data
│   │   │   ├── schema.ts          # DDL schema SQLite
│   │   │   ├── seed.ts            # Data seeding untuk development
│   │   │   ├── turso.ts           # ❗ INTI: Integrasi Turso (libSQL client)
│   │   │   ├── types.ts           # Tipe data (termasuk DatabaseStatus)
│   │   │   └── util.ts            # Fungsi utilitas
│   │   └── package.json           # Dependency: @libsql/client
│   │
│   ├── api/                        # Package API server
│   │   └── src/
│   │       └── index.ts           # REST API + WebSocket (endpoint /api/database/status)
│   │
│   └── dashboard/                  # Package dashboard Next.js
│       ├── app/
│       │   └── page.tsx           # Halaman utama (menampilkan Database Status Card)
│       ├── components/
│       │   ├── database-status-card.tsx  # ❗ UI: Kartu status database
│       │   └── ...                # Komponen lainnya
│       └── lib/
│           ├── api.ts             # API client (fungsi getDatabaseStatus)
│           └── store.ts           # Zustand store
│
├── .env.example                    # ❗ Contoh konfigurasi environment
├── docs/
│   └── TURSO_SETUP.md             # ❗ Dokumen ini
│
└── README.md                       # Dokumentasi utama proyek
```

### File Kunci Turso Integration

| File | Fungsi |
|------|--------|
| `packages/storage/src/turso.ts` | **Inti integrasi**: Membuat client, health check, konfigurasi Turso |
| `packages/storage/src/health.ts` | **Health check**: Menggabungkan status SQLite lokal + Turso |
| `packages/storage/src/types.ts` | **Tipe data**: `DatabaseStatus`, `TursoHealth`, `TursoConfig` |
| `packages/storage/src/index.ts` | **Ekspor**: Mengekspor semua fungsi Turso |
| `packages/api/src/index.ts` | **API endpoint**: `/api/database/status` |
| `packages/dashboard/lib/api.ts` | **API client**: Fungsi `getDatabaseStatus()` |
| `packages/dashboard/components/database-status-card.tsx` | **UI**: Kartu status database di dashboard |
| `packages/dashboard/app/page.tsx` | **Halaman**: Menampilkan Database Status Card di overview |

---

## 11. Database Client

File `packages/storage/src/turso.ts` adalah inti dari integrasi Turso. Berikut penjelasan setiap bagian kode:

### 1. Konfigurasi Turso (`getTursoConfig`)

```typescript
export function getTursoConfig(): TursoConfig | null {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (!url) return null;
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  return { url, authToken: authToken || undefined };
}
```

**Penjelasan:**
- Membaca konfigurasi dari environment variables
- Mengembalikan `null` jika `TURSO_DATABASE_URL` tidak diisi
- Menggunakan **trim()** untuk menghapus spasi yang tidak sengaja

### 2. Cek Konfigurasi (`isTursoConfigured`)

```typescript
export function isTursoConfigured(): boolean {
  return getTursoConfig() !== null;
}
```

**Penjelasan:**
- Mengecek apakah Turso sudah dikonfigurasi
- Mengembalikan `true` jika `TURSO_DATABASE_URL` terisi

### 3. Membuat Client Turso (`createTursoClient`)

```typescript
export async function createTursoClient(): Promise<TursoClient | null> {
  if (cachedClient) return cachedClient;

  const config = getTursoConfig();
  if (!config) return null;

  try {
    const mod = await import('@libsql/client');
    cachedClient = mod.createClient({
      url: config.url,
      authToken: config.authToken,
    });
    return cachedClient;
  } catch (err) {
    console.warn('[storage] Turso configured but @libsql/client could not be loaded:', err);
    return null;
  }
}
```

**Penjelasan:**
- **Lazy loading**: `@libsql/client` di-import secara dinamis, bukan static import
- **Caching**: Client disimpan di cache setelah dibuat pertama kali
- **Error handling**: Jika `@libsql/client` gagal di-load, fungsi mengembalikan `null`
- **Keamanan**: Tidak ada error fatal — aplikasi tetap berjalan tanpa Turso

### 4. Health Check Turso (`checkTursoHealth`)

```typescript
export async function checkTursoHealth(): Promise<TursoHealth> {
  const configured = isTursoConfigured();

  if (!configured) {
    return { configured: false, connected: false, latencyMs: null, error: null, checkedAt };
  }

  try {
    const client = await createTursoClient();
    if (!client) {
      return {
        configured: true, connected: false, latencyMs: null,
        error: '@libsql/client not available', checkedAt,
      };
    }
    const start = Date.now();
    await client.execute('SELECT 1');
    return {
      configured: true, connected: true,
      latencyMs: Date.now() - start, error: null, checkedAt,
    };
  } catch (err) {
    return {
      configured: true, connected: false, latencyMs: null,
      error: err instanceof Error ? err.message : String(err), checkedAt,
    };
  }
}
```

**Penjelasan:**
- **Ping database**: Mengeksekusi query `SELECT 1` untuk memastikan koneksi berfungsi
- **Latency**: Mengukur waktu respons dalam milidetik
- **Error handling**: Semua error ditangkap dan dikembalikan sebagai informasi, bukan crash
- **Graceful degradation**: Jika Turso tidak dikonfigurasi, fungsi mengembalikan status normal

### 5. Menutup Client (`closeTursoClient`)

```typescript
export function closeTursoClient(): void {
  if (cachedClient) {
    try { cachedClient.close(); } catch { /* ignore */ }
    cachedClient = null;
  }
}
```

**Penjelasan:**
- Dipanggil saat aplikasi dimatikan (shutdown)
- Membersihkan koneksi database yang masih terbuka
- **Error handling**: Error saat close diabaikan (tidak penting saat shutdown)

---

## 12. Database Health Check

### Tujuan Health Check

Health check database bertujuan untuk:
1. **Memastikan ketersediaan** — Database lokal dan remote berfungsi
2. **Mengukur performa** — Waktu respons query
3. **Mendeteksi masalah** — Error atau degradasi performa
4. **Memberi peringatan** — Menampilkan status di dashboard

### Cara Kerja

File `packages/storage/src/health.ts` berisi fungsi `getDatabaseStatus()`. Berikut alur kerjanya:

```
getDatabaseStatus(db, dbPath)
  │
  ├── 1. Cek SQLite Lokal
  │     ├── Query: SELECT 1 FROM config LIMIT 1
  │     ├── Ukur latency (ms)
  │     ├── Cek ukuran file database (bytes)
  │     └── Hasil: connected / error
  │
  ├── 2. Cek Turso Remote
  │     ├── Jika tidak dikonfigurasi → skipped
  │     ├── Jika dikonfigurasi → checkTursoHealth()
  │     └── Hasil: connected / error + latency
  │
  └── 3. Aggregate Status
        ├── Jika primary (Turso jika dikonfigurasi) connected → healthy
        ├── Jika primary disconnected → down
        ├── Jika Turso disconnect tapi lokal OK → degraded
        └── Return DatabaseStatus object
```

### Logika Penentuan Health

| Kondisi | Health Status | Penjelasan |
|---------|---------------|------------|
| Turso dikonfigurasi ✅ & terhubung ✅ | **Healthy** | Semua berjalan normal |
| Turso tidak dikonfigurasi & SQLite OK | **Healthy** | Mode lokal berfungsi |
| Turso dikonfigurasi ❌ & SQLite OK | **Degraded** | Remote down, lokal masih jalan |
| SQLite error | **Degraded** atau **Down** | Masalah pada database lokal |
| Semua error | **Down** | Sistem tidak bisa mengakses data |

### Cara Pengujian

#### Tes 1: Status tanpa Turso

```bash
# Pastikan TURSO_DATABASE_URL tidak diset
# Jalankan smoke test
cd packages/storage
node scripts/smoke-test.js
```

**Hasil yang diharapkan:** Database status menampilkan `provider: "sqlite"`, `turso.configured: false`

#### Tes 2: Status dengan Turso (jika dikonfigurasi)

Jalankan API server, lalu cek endpoint:

```bash
curl http://localhost:3001/api/database/status
```

**Hasil yang diharapkan:**

```json
{
  "health": "healthy",
  "provider": "turso",
  "connection": "connected",
  "query": "ok",
  "local": {
    "connected": true,
    "path": "C:\\Users\\...\\.claude-status\\claude-status.db",
    "sizeBytes": 123456,
    "latencyMs": 0
  },
  "turso": {
    "configured": true,
    "connected": true,
    "latencyMs": 45,
    "error": null
  }
}
```

---

## 13. Dashboard Monitoring

Komponen **Database Status Card** di dashboard menampilkan informasi status database secara real-time.

### Database Status Card

Kartu ini muncul di halaman utama dashboard (Overview) dan menampilkan:

```
┌──────────────────────────────────────────────┐
│  🔷 Database Status                    ✅ Healthy │
│                                              │
│  ┌──────────────┐  ┌──────────────┐         │
│  │ 🔌 Connection │  │ 📊 Query     │         │
│  │ turso         │  │ Probe SELECT │         │
│  │ ✅ Connected  │  │ ✅ OK        │         │
│  └──────────────┘  └──────────────┘         │
│                                              │
│  🔄 Last Sync: 28/06/2026, 14:30:22          │
│                                              │
│  Backends:                                   │
│  ┌────────────────────────────────┐          │
│  │ 💾 Local SQLite        ✅ Online│          │
│  │ 156.78 KB · 2 ms                │          │
│  └────────────────────────────────┘          │
│  ┌────────────────────────────────┐          │
│  │ ☁️ Turso (Remote)     ✅ Online │          │
│  │ 45 ms                              │          │
│  └────────────────────────────────┘          │
└──────────────────────────────────────────────┘
```

### Informasi yang Ditampilkan

| Bagian | Informasi | Deskripsi |
|--------|-----------|-----------|
| **Health Badge** | ✅ Healthy / ⚠️ Degraded / 🚨 Down | Status kesehatan keseluruhan |
| **Connection** | Provider (sqlite/turso) + status | Jenis database yang digunakan |
| **Query** | ✅ OK / ❌ Error | Hasil query probe terakhir |
| **Last Sync** | Timestamp | Waktu pengecekan terakhir (untuk Turso) |
| **Local SQLite** | Ukuran, latency, status | Informasi database lokal |
| **Turso** | Latency, status | Informasi database remote |
| **Error Alert** | Detail error | Muncul jika ada masalah koneksi |

### Cara Kerja Monitoring

1. **Dashboard memanggil** API endpoint `/api/database/status` setiap kali halaman di-refresh
2. **Backend memanggil** `getDatabaseStatus()` yang mengecek SQLite lokal dan Turso
3. **Status dikembalikan** dalam format JSON
4. **Dashboard merender** Database Status Card dengan informasi yang diterima

---

## 14. Verifikasi Instalasi

Gunakan checklist berikut untuk memverifikasi bahwa integrasi Turso berhasil:

### ✅ Checklist Verifikasi

#### 1. Database Berhasil Dibuat

```bash
turso db list
```

- [ ] Database `claude-status` muncul dalam daftar
- [ ] Status menunjukkan `available`

#### 2. Token Berhasil Dibuat

```bash
turso db tokens list claude-status
```

- [ ] Token muncul dalam daftar (atau Anda memiliki token dari langkah sebelumnya)

> **Catatan:** Token hanya ditampilkan sekali saat dibuat. Simpan token tersebut dengan aman.

#### 3. Environment Berhasil Dikonfigurasi

- [ ] File `.env` sudah ada di root proyek
- [ ] `TURSO_DATABASE_URL` terisi dengan URL database Turso
- [ ] `TURSO_AUTH_TOKEN` terisi dengan token yang valid

#### 4. Build Berhasil

```bash
cd packages/storage && npm run build
```

- [ ] Build selesai tanpa error
- [ ] File `dist/index.js` dan `dist/index.d.ts` berhasil dibuat

#### 5. API Server Berjalan

```bash
cd packages/api && npm start
# Atau: npm run dev dari root
```

- [ ] API server berjalan di port 3001
- [ ] Endpoint `/api/database/status` merespons

#### 6. Dashboard Menampilkan Status Database

- [ ] Dashboard berjalan di `http://localhost:5678`
- [ ] Halaman utama menampilkan **Database Status Card**
- [ ] Status menunjukkan **Healthy** (atau sesuai dengan konfigurasi)
- [ ] Informasi Turso (latency, koneksi) muncul dengan benar

### Tes Cepat Menggunakan Curl

```bash
# Tes endpoint database status
curl http://localhost:3001/api/database/status

# Output yang diharapkan (contoh):
# {"health":"healthy","provider":"turso","connection":"connected","query":"ok",...}
```

---

## 15. Troubleshooting

### Gagal Login ke Turso

**Gejala:** Perintah `turso auth login` gagal atau browser tidak terbuka

**Solusi:**

1. **Coba login manual dengan token browser:**
   ```bash
   turso auth login --headless
   ```
   Ikuti instruksi di terminal untuk membuka URL secara manual

2. **Cek koneksi internet:**
   ```bash
   ping turso.tech
   ```
   Pastikan Anda bisa mengakses turso.tech

3. **Hapus session lama:**
   ```bash
   # Windows
   del %USERPROFILE%\.turso\credentials.json
   
   # macOS / Linux
   rm ~/.turso/credentials.json
   ```
   Login ulang setelahnya

4. **Update Turso CLI:**
   ```bash
   npm update -g @turso/cli
   ```

### Token Invalid

**Gejala:** Error "invalid token" atau "unauthorized" saat mencoba connect

**Solusi:**

1. **Buat token baru:**
   ```bash
   turso db tokens create claude-status
   ```
   Copy token baru ke file `.env`

2. **Cek format token di .env:**
   ```env
   # ✓ Benar
   TURSO_AUTH_TOKEN=eyJhbGciOiJIUzI1NiI...
   
   # ✗ Salah (jangan ada spasi atau tanda kutip)
   TURSO_AUTH_TOKEN= "eyJhbGci..."
   ```

3. **Cek masa berlaku token:**
   Token mungkin sudah expired. Buat token baru tanpa masa berlaku atau dengan masa berlaku yang lebih panjang.

### Database Tidak Terkoneksi

**Gejala:** Status dashboard menampilkan "Disconnected" untuk Turso

**Solusi:**

1. **Verifikasi URL database:**
   ```bash
   turso db show claude-status --url
   ```
   Bandingkan dengan yang ada di file `.env`

2. **Cek apakah database aktif:**
   ```bash
   turso db list
   ```
   Pastikan status database `available` (bukan `deleted` atau `suspended`)

3. **Cek dari browser:**
   Buka URL database di browser untuk memastikan server merespons

4. **Restart database (jika perlu):**
   ```bash
   # Hapus dan buat ulang database
   turso db destroy claude-status
   turso db create claude-status
   turso db tokens create claude-status
   ```
   > ⚠️ **Peringatan:** Operasi ini akan menghapus semua data di Turso!

5. **Cek koneksi jaringan:**
   Pastikan tidak ada firewall yang memblokir koneksi ke Turso

### Environment Variable Tidak Terbaca

**Gejala:** Turso tidak terdeteksi meskipun sudah dikonfigurasi di `.env`

**Solusi:**

1. **Verifikasi file .env:**
   ```bash
   # Cek apakah file .env ada
   dir .env
   
   # Cek isi file (pastikan tidak ada typo)
   type .env
   ```

2. **Cek format:**
   ```env
   # ✓ Benar (tanpa spasi di sekitar =)
   TURSO_DATABASE_URL=libsql://claude-status-username.turso.io
   
   # ✗ Salah (spasi menyebabkan error)
   TURSO_DATABASE_URL = libsql://claude-status-username.turso.io
   ```

3. **Restart API server:**
   Environment variables hanya dibaca saat aplikasi dimulai. Restart server setelah mengubah `.env`.

4. **Load .env secara manual:**
   Jika menggunakan terminal, pastikan Anda menjalankan aplikasi dari direktori yang sama dengan file `.env`

### Turso CLI Tidak Dikenali

**Gejala:** Perintah `turso` mengembalikan error "'turso' is not recognized"

**Solusi:**

1. **Verifikasi instalasi:**
   ```bash
   npm list -g @turso/cli
   ```

2. **Install ulang:**
   ```bash
   npm uninstall -g @turso/cli
   npm install -g @turso/cli
   ```

3. **Cek PATH (Windows):**
   Pastikan folder npm global (`%APPDATA%\npm`) ada di PATH:
   ```powershell
   # Cek PATH
   echo $env:Path
   
   # Tambahkan npm global ke PATH
   [Environment]::SetEnvironmentVariable("Path", "$env:Path;$env:APPDATA\npm", "User")
   ```

4. **Gunakan npx (alternatif):**
   ```bash
   npx @turso/cli db list
   ```

### Build Error dengan @libsql/client

**Gejala:** Error `Cannot find module '@libsql/client'` saat build

**Solusi:**

1. **Install dependency:**
   ```bash
   cd packages/storage
   npm install
   ```

2. **Bersihkan cache npm:**
   ```bash
   npm cache clean --force
   npm install
   ```

3. **Cek package.json:**
   Pastikan `@libsql/client` ada di `dependencies` (bukan `devDependencies`):
   ```json
   {
     "dependencies": {
       "@libsql/client": "^0.14.0"
     }
   }
   ```

4. **Workspace link (monorepo):**
   Jalankan dari root proyek:
   ```bash
   cd D:\Workspace\claude-status
   npm install
   ```

---

## 16. Ringkasan

Selamat! Anda telah berhasil mengintegrasikan Turso Database ke dalam Claude Status.

### Yang Telah Anda Capai

| Langkah | Status | Keterangan |
|---------|--------|------------|
| ✅ Membuat akun Turso | ✅ | Akun siap digunakan |
| ✅ Install Turso CLI | ✅ | CLI terinstall dan berfungsi |
| ✅ Login ke Turso | ✅ | Terautentikasi dengan akun |
| ✅ Membuat database | ✅ | Database `claude-status` siap |
| ✅ Membuat token | ✅ | Token autentikasi tersimpan aman |
| ✅ Konfigurasi .env | ✅ | Environment variables terisi |
| ✅ Build sukses | ✅ | Kode terkompilasi tanpa error |
| ✅ Dashboard monitoring | ✅ | Status database tampil di dashboard |

### Arsitektur Akhir

```
Claude Status Anda sekarang memiliki:
├── 🖥️ Local SQLite Database (selalu aktif)
└── ☁️ Turso Remote Database (opsional, untuk akses jarak jauh)

✅ Local-first: Semua data tetap aman di komputer Anda
✅ Cloud-optional: Turso hanya sebagai lapisan tambahan jika diperlukan
✅ Graceful degradation: Sistem tetap berjalan tanpa Turso
✅ Real-time monitoring: Dashboard menampilkan status kedua database
```

### Manfaat yang Diperoleh

1. **Data lebih aman** — Backup otomatis di cloud Turso
2. **Akses lebih fleksibel** — Bisa mengakses monitoring dari mana saja
3. **Monitoring lebih baik** — Dashboard menampilkan status real-time
4. **Skalabilitas** — Database siap untuk penggunaan jangka panjang
5. **Privasi tetap terjaga** — Data tetap dienkripsi dan aman

### Langkah Selanjutnya

Setelah setup selesai, Anda bisa:

1. **Mulai menggunakan dashboard** — Buka `http://localhost:5678`
2. **Jalankan smoke test** — `cd packages/storage && node scripts/smoke-test.js`
3. **Explore fitur lainnya** — Lihat dokumentasi di folder `docs/`
4. **Kustomisasi konfigurasi** — Sesuaikan setting di file konfigurasi

---

> **Dokumen ini dibuat untuk membantu pemula mengintegrasikan Turso Database ke dalam Claude Status.**
>
> Jika ada pertanyaan atau masalah, silakan buka issue di repositori GitHub Claude Status.
>
> *Selamat coding! 🚀*
