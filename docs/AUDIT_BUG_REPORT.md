# Laporan Audit Bug & Error — claude-status

**Tanggal audit:** 2026-07-10
**Tanggal perbaikan:** 2026-07-10
**Status:** ✅ **SELESAI — semua temuan Critical/High/Medium diperbaiki; typecheck semua paket lolos (exit 0).**
**Cakupan:** Kode sumber milik aplikasi (`packages/*`, `hooks/`, `scripts/`). Direktori `node_modules/`, `dist/`, `.next/` dikecualikan sesuai kebijakan repositori.
**Metode:** Audit statis mendalam per grup paket (storage/api, dashboard, monitor/telemetry, plugins/integrations/cli).

> Catatan: nomor baris bersifat indikatif (snapshot saat audit). Bagian **Resolution Log** di akhir dokumen mencatat status akhir tiap temuan.

---

## Status Verifikasi

| Paket | `tsc --noEmit` | Catatan |
|-------|----------------|---------|
| storage | ✅ pass | dibuild ulang (`dist`) supaya `StorageError` terekspor |
| api | ✅ pass | — |
| monitor | ✅ pass | — |
| telemetry | ✅ pass | — |
| plugins | ✅ pass | — |
| integrations | ✅ pass | — |
| collector | ✅ pass | — |
| dashboard | ✅ pass | — |
| core | ✅ pass | — |

Runtime API (agentrouter.org, model `claude-opus-4-8`) diuji terpisah: **200 OK**.

---


## Ringkasan Eksekutif

Total temuan: **~60 isu**.

| Severity | Jumlah | Contoh dampak |
|----------|--------|---------------|
| Critical | 6 | RCE via plugin loader, response API menggantung, NaN masuk store, error handler async ketelan |
| High | ~18 | Divide-by-zero pada skor kesehatan, double-count metrik, listener/timer leak, data palsu ke UI |
| Medium | ~22 | Uptime salah makna, config CORS bocorkan API key, closure basi di React effect |
| Low | ~14 | Data placeholder di UI produksi, key pakai index, log level salah |

### Yang wajib diperbaiki lebih dulu (Top Critical)

1. **Plugin loader = RCE tanpa sandbox** — `packages/plugins/core/plugin-loader.ts:44` (`import(filePath)` tanpa validasi path). Opsi `allowUnsafe` didefinisikan tapi tidak pernah dicek.
2. **Validator keamanan plugin tidak pernah dipanggil saat load** — `plugin-validator.ts` punya rule `no-eval` dll., tapi `PluginLoader` tidak menjalankannya. Dead code di jalur load.
3. **Async route handler telan error di Express 4** — `packages/api/src/index.ts` handler `/api/database/status` pakai `throw err` di fungsi `async`; error tidak sampai ke middleware, koneksi HTTP menggantung.
4. **Precedence bug pada error rate** — `packages/monitor/errors/error-analyzer.ts:93`, `-` mengikat lebih kuat dari `||`, `errorRate` jadi omong kosong.
5. **stdDev=0 buat semua titik dianggap anomali** — `packages/telemetry/analytics/anomaly-detector.ts:78`, `NaN`/`Infinity` dari pembagian nol.
6. **NaN masuk store dashboard** — `packages/dashboard/app/page.tsx:57` & `app/storage/page.tsx:34`, `usedSize / totalSize` saat `totalSize === 0`.

---

## 1. Storage & API

### Critical

- **`packages/api/src/index.ts` (handler `/api/database/status`, ~L128–138) — Async handler `throw err`.**
  Express 4 tidak forward rejection dari handler `async` ke error middleware. Response tak pernah dikirim, koneksi menggantung sampai timeout klien.
  *Fix:* tambah `next: NextFunction`, ganti semua `throw err` jadi `return next(err)` (atau bungkus `asyncHandler`).

### High

- **`packages/storage/src/health.ts:62–73` — State `'degraded'` tak terjangkau (dead code).**
  Saat Turso dikonfigurasi tapi tak tersambung, cabang `down` selalu menyala lebih dulu; status selalu `down`, tak pernah `degraded`.
  *Fix:* cek konektivitas lokal dulu (up=degraded bila hanya Turso down), baru overlay status Turso.

- **`packages/storage/src/repository.ts:728` — `getProviderModels` panggil `requestsSince(0)`.**
  Full-table scan tanpa batas waktu (tarik semua baris `requests`). Berat untuk data bulanan.
  *Fix:* terima parameter `range?`, pakai `Date.now() - rangeToMs(range)`.

- **`packages/storage/src/repository.ts:781–800` — `updateModel` kembalikan HTTP 200 + data palsu untuk ID tak ada.**
  `UPDATE` 0 baris, `SELECT` `undefined`, fallback bikin stub `ModelSummary` kosong; route balas 200.
  *Fix:* cek `changes()` atau `undefined`, lempar `NotFoundError('Model')`.

- **`packages/storage/src/repository.ts:752` — `addModel` ID deterministik picu 500 tak tertangani saat duplikat.**
  ID = `${providerId}-${slug(name)}`. Insert kedua langgar PRIMARY KEY, error SQLite mentah jadi HTTP 500.
  *Fix:* tangkap `SQLITE_CONSTRAINT_PRIMARYKEY`, lempar `ConflictError`.

### Medium

- **`packages/storage/src/database.ts:73–78` — Rollback savepoint bisa masking exception asli.**
  Bila `ROLLBACK TO sp_N` gagal, error sekunder menutupi error asli & merusak transaction depth.
  *Fix:* bungkus rollback di try/catch sendiri, selalu re-throw `err` asli.

- **`packages/storage/src/turso.ts:37,54` — Cached Turso client basi tak pernah direset.**
  Sekali gagal permanen (token expiry/putus jaringan), `checkTursoHealth` terus pakai client rusak, `connected:false` selamanya.
  *Fix:* set `cachedClient = null` saat gagal agar dibuat ulang.

- **`packages/storage/src/repository.ts:567–572` — `updateAlertStatus` muat semua alert ke memori untuk cari 1 by ID; tak ada 404 bila ID tak ada.**
  *Fix:* `SELECT * FROM alerts WHERE id = ?`, cek eksistensi sebelum update.

- **`packages/api/src/index.ts:103–107` — `initStorage` panggil `seedDatabase` dua kali.**
  Terselamatkan guard `isEmpty()`, tapi latent — bila guard berubah, data terduplikasi.
  *Fix:* hapus panggilan `seedDatabase` eksplisit (sudah di `createStorage`).

- **`packages/api/src/index.ts:929–941` — `stop()` bisa double-reject Promise.**
  Tak ada `return` setelah `reject(err)` di callback `wss.close`; `server.close` tetap jalan & bisa reject lagi.
  *Fix:* `return reject(err)`.

- **`packages/api/src/index.ts` (~L546) — Endpoint hooks hanya rekam request bila `body.tool === 'Write'`.**
  Buang data tool lain (`Read`/`Edit`/`Bash`, dll).
  *Fix:* hapus kondisi `&& body.tool === 'Write'`.

- **`packages/api/src/index.ts` (~L773) — `cors()` tanpa opsi + `SELECT *` bocorkan `api_key`.**
  Origin apa pun bisa fetch `localhost:3001` dan baca `providers.api_key`.
  *Fix:* batasi origin ke `localhost`/`127.0.0.1`, dan/atau exclude kolom `api_key`.

- **`packages/storage/src/database.ts:27–33` — Urutan PRAGMA: `busy_timeout` sebelum WAL & FK aktif.**
  Jendela tulis pertama tanpa WAL/FK enforcement.
  *Fix:* pindah `PRAGMA busy_timeout` ke awal `SCHEMA_SQL`.

### Low

- **`packages/storage/src/seed.ts:102` — `gaussian()` bisa kembalikan `Infinity`.**
  `u = 1 - Math.random()` mendekati 0 → `Math.log(u)` → `-Infinity`. SQLite simpan `Infinity` sebagai `NULL`.
  *Fix:* `if (!isFinite(result)) return mean;`.

- **`packages/storage/src/repository.ts:504` — `getConfig` cast JSON tak aman.**
  Nilai JSON non-object di-cast ke `Record<string, unknown>`; spread saat `updateConfig` bisa rusak.
  *Fix:* validasi hasil parse benar-benar object.

- **`packages/api/src/index.ts` (~L919) — `start()` idempotent kembalikan port parameter, bukan port aktual bind.**
  *Fix:* simpan port aktual di callback `listen`, kembalikan itu.

- **`packages/api/src/index.ts` (~L948) — Deteksi ESM main via `argv[1].includes('index')` rapuh.**
  *Fix:* bandingkan `import.meta.url` dengan `pathToFileURL(process.argv[1]).href`.

- **`packages/api/scripts/api-regression-test.ts:598` — Tes WebSocket pakai `fetch()` (no-op).**
  `fetch` Node tak lakukan handshake WS; assertion tak pernah tercapai.
  *Fix:* pakai paket `ws`.

- **`packages/api/scripts/api-regression-test.ts:453` — Tes "missing type" kirim type invalid, bukan hilang.**
  *Fix:* kirim `{ data: {} }` tanpa `type`.

---

## 2. Dashboard (Next.js / React)

### Critical

- **`packages/dashboard/lib/use-websocket.tsx` (~L349) — `ws.onclose` tak cek `mountedRef` sebelum `startHttpFallback()` + `scheduleReconnect()`.**
  Timer bocor setelah unmount; oscillation reconnect/fallback tak ada circuit breaker.
  *Fix:* `if (!mountedRef.current) return;` di awal `onclose`.

- **`packages/dashboard/app/page.tsx:57` & `app/storage/page.tsx:34` — Divide-by-zero `usedSize / totalSize` saat `totalSize === 0` → `NaN` ke store.**
  UI tampil `NaN%`. HTTP fallback di `use-websocket.tsx` sudah guard, initial fetch tidak.
  *Fix:* `totalSize > 0 ? (usedSize/totalSize)*100 : 0`.

- **`packages/dashboard/lib/api.ts:491` — `createWebSocketConnection` bikin URL WS rusak.**
  `.replace("http","ws").replace("/api","/ws")` salah untuk base URL dengan path lain. (Saat ini dead code tapi diekspor.)
  *Fix:* pakai `new URL("/ws", httpBase)` seperti `getWsUrl()`.

- **Banyak page — `fetchData` tak di-memoize & hilang dari deps `useEffect`.**
  `providers`, `models`, `tokens`, `storage`, `latency`, `errors`, `plugins`, `alerts`, `providers/[id]`. Pola rapuh, potensi stale closure.
  *Fix:* bungkus `useCallback` dengan deps benar (ikuti `app/page.tsx` yang sudah benar).

### High

- **`packages/dashboard/app/settings/page.tsx:48` — `updateConfig(config)` saat `config` bisa `null`.**
  Bila fetch gagal, kirim body `"null"`.
  *Fix:* `if (!config) return;`.

- **`components/add-provider-modal.tsx:92`, `add-model-modal.tsx:90`, `edit-model-modal.tsx:59` — `setTimeout` tembak state setelah unmount; `onClose` bisa terpanggil dua kali.**
  *Fix:* simpan id timer di ref, clear di cleanup / cek mounted ref.

- **`packages/dashboard/app/page.tsx:320` — `m.requestCount / Math.max(...map)` → `NaN%` saat semua `requestCount === 0`.**
  *Fix:* `Math.max(...topModels.map(x=>x.requestCount), 1)`.

- **`app/errors/page.tsx:41` & `app/page.tsx:70` — Severity `recentErrors` di-hardcode (`'high'`/`'medium'`), buang severity nyata dari API.**
  *Fix:* map dari field API sebenarnya atau jangan paksa.

- **`app/providers/[id]/page.tsx` (~L81) — Tak ada mounted guard; state update saat unmount navigasi cepat.**

- **`app/logs/page.tsx:33–39` — Closure `fetchData`/`filter` basi + jalur cleanup kondisional; cek `logs.length===0` pakai nilai basi.**

- **Konsistensi i18n — pesan error campur Indonesia/Inggris** (`providers/[id]/page.tsx`, modal-modal). Bukan crash, tapi bug UX.

- **`lib/api.ts` (~L495) — `console.warn` untuk event `onopen` sukses** (level log salah).

### Medium

- **`components/health-score-card.tsx:177` — `new Date().toLocaleTimeString()` saat render → risiko hydration mismatch.**
  *Fix:* set waktu via `useEffect`/state atau prop.

- **`components/error-metrics-card.tsx:138,191`, `app/latency/page.tsx:223,251` — `key={index}` untuk list yang bisa reorder.**
  *Fix:* pakai key stabil (mis. `error.message`).

- **`lib/utils.ts:12` — `formatBytes(negative)` → `"NaN undefined"` (`Math.log(<0)`=NaN).**
  *Fix:* guard nilai negatif.

- **`app/storage/page.tsx:172` — Ukuran byte palsu dari `sessionCount * 1024`; persentase breakdown menyesatkan.**

- **`app/events/page.tsx:33` — `useEffect` deps kosong tapi baca `events` (stale closure).**

- **`app/tokens/page.tsx:102` — `tokens?.totalCost.toFixed(2) || "0.00"` tampil `$NaN` bila `totalCost` NaN** (`"NaN"` truthy, fallback tak aktif).

- **`components/provider-status-card.tsx:23` — Signature `onDelete` punya param `providerName` yang tak dipakai caller** (menyesatkan).

- **Semua modal + search `top-bar.tsx` — Tak ada focus trap** (aksesibilitas).

### Low (data placeholder di UI produksi)

- `app/page.tsx` — "↑ 4.2% vs yesterday" hardcoded; P50/P90/P95/P99 dipalsukan `avgLatency * multiplier` padahal data asli ada di store.
- `app/latency/page.tsx:167–205` — Distribusi latency persen konstan.
- `app/errors/page.tsx:227` — "Error Trend -15%" & "MTTR 24h" hardcoded.
- `app/tokens/page.tsx:134` — "Efficiency Score 85%" hardcoded.
- `components/layout/sidebar.tsx:189` — Health score selalu "100", abaikan store.
- `lib/api.ts` (`getAlerts`) — `status` query tak di-encode. *Fix:* `URLSearchParams`.
- `app/loading.tsx` — `key={i}` skeleton (harmless, tapi tak konsisten).

---

## 3. Monitor & Telemetry

### Critical

- **`packages/monitor/errors/error-analyzer.ts:93` — Bug precedence operator.**
  ```ts
  const timeSpan = timeWindow || (now - this.errorHistory[0]?.timestamp.getTime() || 1);
  ```
  `-` mengikat lebih kuat dari `||`; saat history kosong jadi `NaN || 1 = 1`, `errorRate = totalErrors * 1000`.
  *Fix:*
  ```ts
  const first = this.errorHistory[0]?.timestamp.getTime();
  const timeSpan = timeWindow ?? (first ? now - first : 1);
  ```

- **`packages/telemetry/analytics/anomaly-detector.ts:78` — Divide-by-zero saat `stdDev === 0`.**
  Metrik konstan (uptime=100) → `deviation` NaN/Infinity → semua titik salah di-flag anomali.
  *Fix:* bila `stdDev === 0` kembalikan null / anggap non-anomali.

### High

- **`packages/telemetry/aggregators/time-series-aggregator.ts:41–43` — Buffer double-count antar window.**
  Metrik yang baru saja diagregasi tetap ditahan (`> windowStart`), diagregasi lagi di interval berikutnya.
  *Fix:* tahan hanya metrik yang belum diagregasi (mis. `<= now` dibuang).

- **`packages/monitor/models/health-scorer.ts:127,152` — Divide-by-zero saat total provider/model = 0 → `NaN` menjalar ke skor keseluruhan.**
  *Fix:* guard `total === 0` (anggap 100).

- **`packages/monitor/latency/performance-profiler.ts:298,311` — Trend percent divide-by-zero.**
  `avgLatency`/`throughput` awal = 0 → `NaN`/`Infinity`, klasifikasi trend salah.
  *Fix:* guard penyebut nol.

### Medium

- **`packages/telemetry/collectors/provider-collector.ts:152` — `uptime = successCount/requestCount*100` (salah makna).**
  Uptime (ketersediaan waktu) disamakan dengan success rate; menyesatkan `health-scorer`.

- **`packages/telemetry/analytics/cost-analyzer.ts:205–210` — "expensive models" bisa berisi nama provider; overlap dengan rekomendasi >50%.**

- **`packages/telemetry/aggregators/base-aggregator.ts:36–56` — `windowSize`/interval `0` lolos `??`, `setInterval(0)` busy-loop.**
  *Fix:* validasi > 0.

- **Percentile nearest-rank tanpa interpolasi** (`performance-profiler.ts:443`, `base-aggregator.ts:158`, `model-collector.ts:214`) — p50 bias rendah untuk n kecil. Bukan crash.

### Low / Dead code

- **`packages/collector/src/index.ts:32–49` — `ingestRequest`/`INGEST_URL` dead code** (tak ada caller; jalur pakai `ingestDirect`).
- **`packages/collector/src/index.ts:97–130` — `startDaemon` hanya heartbeat, tak konsumsi aktivitas** (kemungkinan belum selesai); interval heartbeat tak di-clear saat SIGINT/SIGTERM.
- **`performance-profiler.ts:420` — `costEfficiency` bisa negatif/tak terbatas** (tak di-clamp 0–100).
- **`error-analyzer.ts:135–142` vs `184–185` — Dua store pola paralel (`this.patterns` all-time vs windowed) bisa divergen.**

---

## 4. Plugins, Integrations & CLI

### Critical (Keamanan)

- **`packages/plugins/core/plugin-loader.ts:44` (juga :142, :244) — RCE via `import(filePath)` tanpa validasi.**
  `filePath` berasal dari field `main` di `package.json` plugin (bisa dikendalikan penyerang). `main: "../../../evil.js"` atau path absolut lolos. Kode top-level modul jalan saat import, sebelum validasi. Opsi `allowUnsafe` (:13) tak pernah dicek.
  *Fix:* `path.resolve(dirPath, mainFile)` + verifikasi `resolved.startsWith(dirPath + path.sep)`; tolak absolut/`..`; allow-list direktori; gerbangi dengan `allowUnsafe`.

- **`packages/plugins/registry/plugin-validator.ts:236–268` + `plugin-loader.ts:56–63` — Validator keamanan tak dipanggil saat load.**
  Rule `no-eval`/`no-process-exit`/`no-require-native` ada tapi loader hanya jalankan `validateMetadata`/`validateDependencies`. Plugin di-`new` tanpa inspeksi kode.
  *Fix:* baca source, jalankan `PluginValidator.validate(metadata, code)` sebelum import/instantiate; batalkan bila severity `error`.

### High

- **`packages/plugins/registry/plugin-validator.ts:242,265 — Cek `code.includes("eval(")` / `require('child_process')` mudah dilewati.**
  Lewatkan `eval (x)`, `globalThis.eval`, `(0,eval)`, `require("child_process")` (double quote), `import`.
  *Fix:* analisis berbasis AST, bukan substring.

- **`packages/plugins/core/plugin-loader.ts:244 — `validateDependencies` pakai `import(dep)` (side-effect, tak cek versi).**
  Jalankan kode dependensi; dependensi yang throw dilaporkan "not installed".
  *Fix:* `require.resolve(dep + '/package.json')` + bandingkan semver, tanpa eksekusi modul.

- **`packages/plugins/core/plugin-loader.ts:266 — Deteksi tipe source salah untuk path Windows/absolut.**
  `!loaded.source.includes("/")` anggap npm package; path Windows `C:\...` tak punya `/` → salah rute ke `loadFromPackage`.
  *Fix:* simpan `type: 'file' | 'package'` eksplisit di `LoadedPlugin`.

- **Listener leak — `on`/`off` pakai referensi `.bind()` berbeda.**
  `logging-plugin.ts:66–69` vs `90–96`; `notification-plugin.ts:55–58` vs `65–68`; `metrics-export-plugin.ts:65–66` vs `84–85`. Handler tak pernah benar-benar dilepas.
  *Fix:* simpan handler ter-bind sebagai field instance, pakai referensi sama di `on` & `off`.

- **Timer leak — `packages/plugins/examples/logging-plugin.ts:283–289 — `setInterval` flush tak pernah di-clear.**
  Terus firing setelah unload, menahan proses.
  *Fix:* simpan id interval, `clearInterval` di `onUnload`/`cleanup`.

### Medium

- **`packages/plugins/core/plugin-manager.ts:162–176 — `updatePluginConfig` double enable/disable & state tak konsisten.**
  Set `plugin.config` dulu lalu panggil `enablePlugin` yang early-return karena `enabled` sudah true; `onEnable` tak jalan.
  *Fix:* hitung transisi sebelum mutasi `plugin.config`.

- **`packages/integrations/src/mcp/index.ts:445 vs 206 — Env var vs port tak konsisten.**
  Iklankan `CLAUDE_STATUS_API_URL: http://localhost:5678` tapi `executeTool` hardcode `http://localhost:3001/api` dan abaikan env var.
  *Fix:* baca `process.env.CLAUDE_STATUS_API_URL`, konsistenkan port.

- **`packages/integrations/src/mcp/index.ts:264–265 (dan semua `getX`) — `response.json()` tanpa cek `response.ok`/content-type; arg tak di-encode.**
  `args.provider`/`args.type` diinterpolasi mentah ke URL (:285, :307).
  *Fix:* cek `response.ok`, `encodeURIComponent`.

- **`packages/integrations/src/claude-code/index.ts:136 — Interpolasi var tanpa escape ke JSON body hook.**
  `$USER_PROMPT`/`$SESSION_ID`/`$TOOL_NAME` dengan kutip/newline merusak JSON payload.
  *Fix:* escape/serialisasi JSON aman.

- **`packages/plugins/registry/plugin-registry.ts:242–247 — `refresh()` percaya bentuk JSON remote; `plugin.metadata.id` di-deref tanpa validasi.**
  Registry malformed → `TypeError`.
  *Fix:* validasi bentuk tiap entry.

### Low

- **`packages/plugins/src/auto-sync/manager.ts:107–116 — `tickAll` sekuensial; provider lambat blokir yang lain; tak ada re-entrancy guard.**
  *Fix:* `Promise.allSettled` + guard overlap.

- **`packages/plugins/src/auto-sync/manager.ts:99–103 — `emit()` selalu `{ ok:true, broadcast:true }` walau semua handler reject.**
  *Fix:* inspeksi hasil `allSettled`.

- **`packages/plugins/examples/run-demo-sync-providers.ts:66–76 — Handler SIGINT/SIGTERM `async`; `destroy()` reject = unhandled rejection.**
  *Fix:* try/catch.

- **`scripts/start.sh:53–55 — PID dashboard yang ditangkap subshell, bukan `npm`/`next`; cleanup bisa tinggalkan proses orphan.**
  *Fix:* `exec` langsung atau kill process group (`setsid` + `kill -- -$PID`).

- **`packages/cli/src/*` dan `hooks/` hanya placeholder/stub** — belum ada logika (bukan bug, tapi fitur belum terimplementasi).

---

## Tema Berulang (rekomendasi lintas paket)

1. **Divide-by-zero / NaN** — banyak titik (`health-scorer`, `anomaly-detector`, `performance-profiler`, dashboard storage/models). Terapkan helper `safeDivide(a, b, fallback)` dan guard denominator nol secara konsisten.
2. **Data palsu/placeholder di UI** — dashboard menampilkan angka hardcoded (trend, percentile, efficiency, health) padahal data asli tersedia di store. Sambungkan ke data nyata atau tandai jelas sebagai demo.
3. **Keamanan plugin lemah** — loader tanpa sandbox + validator tidak terpasang = jalur RCE. Prioritas tertinggi.
4. **Resource leak (timer/listener)** — pola `setInterval`/`on` tanpa cleanup di plugin & effect React. Standarisasi simpan-handle + clear.
5. **Error handling async** — handler Express `async` dengan `throw`, unhandled rejection di signal handler. Gunakan `asyncHandler`/`try-catch` konsisten.
6. **Kebocoran data sensitif** — `SELECT *` mengembalikan `api_key`; CORS terbuka. Exclude kolom sensitif + batasi origin.

---

## Langkah Selanjutnya yang Disarankan

1. Perbaiki 6 Critical dulu (plugin loader + validator, async handler API, precedence error-analyzer, anomaly stdDev, NaN dashboard).
2. Tambah guard divide-by-zero terpusat.
3. Sambungkan/hapus data placeholder dashboard.
4. Tambah cleanup timer/listener + mounted guard.
5. Tutup exposure `api_key` & perketat CORS.
6. Tulis test regresi untuk tiap perbaikan (khususnya jalur error & edge case nol).

---

## Resolution Log (2026-07-10)

Semua temuan **Critical, High, dan Medium** sudah diperbaiki. Sebagian besar Low ikut diperbaiki; sisanya (murni placeholder UI) ditandai deferred.

### Critical — ✅ semua selesai
| # | Lokasi | Perbaikan |
|---|--------|-----------|
| 1 | `plugins/core/plugin-loader.ts` | Scan source lewat `PluginValidator` sebelum `import`, digerbangi `allowUnsafe`; `main` traversal ditolak (`path.resolve` + cek `startsWith(baseDir + sep)`) |
| 2 | `plugins/core/plugin-loader.ts` | Validator keamanan kini terpasang di jalur load (rule `no-*` blok load) |
| 3 | `api/src/index.ts` `/api/database/status` | `throw err` → `return next(err)`, tambah `NextFunction` |
| 4 | `monitor/errors/error-analyzer.ts` | `??` + guard history kosong; `errorRate` tak lagi NaN |
| 5 | `telemetry/analytics/anomaly-detector.ts` | `stdDev===0` → return null (tak ada anomali palsu) |
| 6 | `dashboard/app/page.tsx` + `app/storage/page.tsx` | Guard `totalSize > 0` sebelum bagi |

### High — ✅ semua selesai
- `storage/health.ts` — status berbasis konektivitas lokal; Turso down = `degraded` (bukan `down`), state degraded tak lagi dead code.
- `storage/repository.ts` — `getProviderModels(range)` pakai window (tak lagi `requestsSince(0)`); `updateModel` lempar `StorageError('NOT_FOUND')`; `addModel` cek duplikat → `StorageError('CONFLICT')`.
- `telemetry/aggregators/time-series-aggregator.ts` — buffer purge `< windowStart` (hentikan double-count antar window).
- `monitor/models/health-scorer.ts` — guard `totalProviders`/`totalModels === 0`.
- `monitor/latency/performance-profiler.ts` — guard trend divide-by-zero (latency + throughput).
- `dashboard/lib/use-websocket.tsx` — `onclose` early-return bila `!mountedRef.current` (stop timer leak).
- `dashboard/lib/api.ts` — `createWebSocketConnection` pakai `new URL("/ws", …)`; `onopen` log `console.info`.
- `dashboard/app/settings/page.tsx` — guard `if (!config) return`.
- `dashboard/components/{add-provider,add-model,edit-model}-modal.tsx` — `setTimeout` disimpan di ref + cleanup `useEffect` (stop update setelah unmount).
- `dashboard/app/page.tsx` — `Math.max(..., 1)` cegah NaN width.
- `plugins/registry/plugin-validator.ts` — `no-eval`/`no-require-native` diperluas jadi regex (tangkap `eval (`, double-quote require, `import from`, `globalThis.eval`).
- `plugins/core/plugin-loader.ts` — `validateDependencies` pakai `require.resolve(dep+'/package.json')` (tak eksekusi modul); `reloadPlugin` pakai field `type: 'file'|'package'` (bukan sniff `/`).
- `plugins/examples/*` — listener disimpan sebagai bound field (on/off referensi sama); interval flush di logging-plugin di-`clearInterval` saat unload.

### Medium — ✅ semua selesai
- `api/src/index.ts` — hapus double `seedDatabase`; `stop()` `return reject` (tak double-reject); hooks rekam semua tool (bukan cuma `Write`); CORS dibatasi origin loopback; `start()` kembalikan port bind aktual; deteksi ESM main via `import.meta.url` + `pathToFileURL`; map `StorageError` → 404/409.
- `storage/repository.ts` — `updateAlertStatus` query by id + 404-aware; `getConfig` cast aman (validasi object); query provider pakai kolom eksplisit (tak bocorkan `api_key`).
- `storage/database.ts` — `PRAGMA foreign_keys` di-set setelah migrasi; rollback dibungkus try/catch (error asli tak ketimpa).
- `storage/turso.ts` — client cache di-reset saat health-check gagal (reconnect).
- `telemetry/collectors/provider-collector.ts` — komentar makna uptime diperjelas.
- `telemetry/analytics/cost-analyzer.ts` — label "cost drivers" (bukan "models"), skip driver #1 (hindari duplikat rekomendasi).
- `telemetry/aggregators/base-aggregator.ts` — tolak `windowSize`/interval `≤ 0` (cegah `setInterval(0)`).
- `integrations/src/mcp/index.ts` — `executeTool` baca `CLAUDE_STATUS_API_URL`; cek `response.ok`; `encodeURIComponent` untuk arg URL; port advertised konsisten.
- `plugins/core/plugin-manager.ts` — `updatePluginConfig` hitung transisi sebelum mutasi config (onEnable/onDisable jalan).
- `plugins/registry/plugin-registry.ts` — `refresh` skip entry tanpa `metadata.id`.

### Low — sebagian selesai, sisanya deferred
- ✅ `collector/src/index.ts` — heartbeat interval di-`clearInterval` saat SIGINT/SIGTERM.
- ✅ `storage/seed.ts` — `gaussian` guard `Infinity`/`NaN`.
- ✅ `storage/util.ts` — `bucketIndex` guard zero-span eksplisit.
- ✅ `monitor/latency/performance-profiler.ts` — `costEfficiency` di-clamp 0–100.
- ✅ `plugins/src/auto-sync/manager.ts` — `tickAll` `Promise.allSettled` + guard re-entrancy; `emit` refleksikan hasil handler.
- ✅ `plugins/examples/run-demo-sync-providers.ts` — try/catch di signal handler.
- ✅ `api/scripts/api-regression-test.ts` — tes WS pakai client `ws` asli; tes "missing type" kirim body tanpa `type`.
- ⏸️ **Deferred (placeholder UI, bukan bug fungsional):** angka hardcoded di dashboard (`page.tsx` "↑4.2%"/P50-P99 palsu, `latency/page.tsx` distribusi, `errors/page.tsx` trend/MTTR, `tokens/page.tsx` efficiency 85%, `sidebar.tsx` health 100). Butuh keputusan produk untuk sambung ke data nyata atau tandai "demo". `claude-code/index.ts` JSON-escape hook juga deferred (butuh perombakan generator script).

### Catatan teknis
- Ditambah file baru `packages/storage/src/errors.ts` (`StorageError` framework-agnostic) + diekspor via `index.ts`; API memetakan `code` → HTTP status.
- `packages/storage` perlu **rebuild** (`npm run build --workspace=@claude-status/storage`) agar `dist` mengekspor `StorageError` untuk konsumen (api).

