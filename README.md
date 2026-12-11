# YTConvert — YouTube Audio Cutter

Aplikasi web pribadi untuk mengambil audio dari URL YouTube (atau file upload),
melihat waveform interaktif, memilih rentang dengan drag marker, lalu mengunduh
potongan MP3. Semua pemrosesan audio dilakukan di server dengan **yt-dlp** dan
**FFmpeg**.

> Gunakan hanya untuk konten yang Anda miliki haknya. Proyek ini dibuat untuk
> kebutuhan pribadi, bukan untuk distribusi komersial.

---

## Fitur

- **Paste URL YouTube** — video tunggal, Shorts, YouTube Music. Playlist ditolak.
- **Upload file audio** — MP3, WAV, M4A, AAC, OGG, OPUS, FLAC, WEBM (maks. 100 MB).
- **Waveform interaktif** — waveform precomputed di server, seek dengan klik.
- **Drag marker start/end** — dua handle yang bisa digeser langsung di waveform.
- **Mark Start / Mark End** — tandai posisi playback saat ini (shortcut `I` / `O`).
- **Preview Selection** — putar hanya bagian yang dipilih, berhenti otomatis di akhir.
- **Input waktu manual** — format `mm:ss.mmm`, `hh:mm:ss`, atau detik.
- **Download Selected MP3** — potong presisi dengan FFmpeg, progres real-time.
- **Download Full MP3** — unduhan lagu utuh tetap tersedia.
- **Player mini** — playback dan seek dari daftar sesi maupun editor.
- **Tema gelap / terang** — bisa diganti dari header, preferensi disimpan di browser.
- **Sesi terisolasi** — setiap browser/IP mendapat sesi sendiri; track, job, dan
  hasil potongan tidak bisa diakses sesi lain.
- **Penyimpanan sementara** — track dan hasil potongan dibersihkan otomatis.
- **UI Bahasa Indonesia**, responsif desktop & mobile.

---

## Persyaratan

| Kebutuhan | Versi |
| --- | --- |
| Node.js | >= 20.12 (diuji di Node 24) |
| npm | >= 10 |
| FFmpeg + ffprobe | >= 5 (diuji di 6.1) |
| yt-dlp | versi terbaru |

### Install FFmpeg

```bash
# Debian / Ubuntu
sudo apt update && sudo apt install -y ffmpeg

# macOS (Homebrew)
brew install ffmpeg
```

### Install yt-dlp

Cara termudah (binary lokal ke folder `bin/`):

```bash
npm run setup:ytdlp
```

Alternatif:

```bash
pip install -U yt-dlp
# atau letakkan binary di ./bin/yt-dlp
```

---

## Instalasi

```bash
cd ytconvert
npm install
npm run setup:ytdlp
```

Opsional, salin konfigurasi:

```bash
cp .env.example .env
```

---

## Deploy Docker (Portainer / manual)

Image docker sudah tersedia di repo ini. Ada dua cara:

### Cara A — Portainer Stack dari Git Repo (disarankan, auto build)

Portainer akan clone repo + build image + jalankan container otomatis.

1. Buka **Portainer** → **Stacks** → **+ Add stack**.
2. Bagian **Build method**, pilih **Repository**.
3. Isi:
   - **Repository URL**: `https://github.com/adhityatp/ytconvert`
   - **Repository reference**: `refs/heads/main`
   - **Compose path**: `docker-compose.yml`
4. (Opsional) Tambah **Environment variables** di bawah jika mau override
   konfigurasi (mis. `PORT`, `TRACK_TTL_MINUTES`). Lihat tabel
   [Konfigurasi](#konfigurasi-env) untuk daftar lengkapnya.
5. Klik **Deploy the stack** — tunggu build selesai (beberapa menit pertama kali).
6. Buka aplikasi di `http://<ip-server>:3000`.

**Update aplikasi** setelah ada commit baru: buka stack di Portainer →
**Editor** → **Update and redeploy** (Portainer otomatis pull commit terbaru dan
rebuild).

**Auto-deploy setiap git push** (opsional):

1. Di halaman stack Portainer, aktifkan **Webhooks** → salin URL webhook-nya.
2. Di GitHub: repo **Settings → Webhooks → Add webhook**:
   - **Payload URL**: URL webhook Portainer tadi
   - **Content type**: `application/json`
   - **Trigger on**: *Just the push event*
3. Setiap `git push` ke `main`, Portainer otomatis redeploy stack.

### Cara B — Docker manual di server

```bash
git clone https://github.com/adhityatp/ytconvert
cd ytconvert
docker compose up -d --build
```

Aplikasi jalan di `http://<ip-server>:3000`. Log: `docker compose logs -f`.

### Catatan compose

- Compose bawaan memakai `network_mode: host` (port 3000 langsung di host).
  Jika host Anda tidak mengizinkan host network, ganti menjadi:

  ```yaml
  ports:
    - "3000:3000"
  ```

  (hapus baris `network_mode: host`) lalu set `HOST=0.0.0.0`.
- File sementara audio tersimpan di volume `./storage` (relatif terhadap
  folder/stack), dibersihkan otomatis sesuai TTL di env.
- Build membutuhkan internet (download image node, ffmpeg, dan binary yt-dlp).

---

## Menjalankan

### Development

```bash
npm run dev
```

- Frontend (Vite): <http://localhost:5173>
- Backend API: <http://localhost:3000>
- Vite mem-proxy `/api` ke backend.

### Production (satu proses)

```bash
npm run build
npm start
```

Buka <http://localhost:3000>. Frontend hasil build disajikan langsung oleh
Express.

### Test

```bash
npm test
```

Unit test untuk validasi URL/rentang, parsing waktu, waveform peaks, dan
pemotongan FFmpeg (membuat file audio sementara secara otomatis).

---

## Cara Pakai

1. Buka aplikasi.
2. **Paste URL YouTube** → klik **Ambil Audio**, atau buka tab **Upload File**.
3. Tunggu proses unduh/konversi. Editor waveform terbuka otomatis setelah siap.
4. Pilih bagian audio:
   - Geser **handle kiri/kanan** pada waveform.
   - Klik waveform untuk seek, lalu **Mark Start** / **Mark End**.
   - Atau isi **Start Time** / **End Time** secara manual.
5. Klik **Preview Selection** untuk mengecek hasil.
6. Klik **Download Selected MP3** — server memotong dan browser mengunduh file.
7. **Download Full MP3** tersedia jika ingin lagu utuh.

Shortcut editor: `Space` play/pause, `I` mark start, `O` mark end,
`←/→` seek 1 detik (`Shift` = 5 detik).

---

## Konfigurasi (`env`)

Semua bersifat opsional; default ada di `server/src/config.ts`.

| Variable | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `3000` | Port server |
| `HOST` | `0.0.0.0` | Bind address (pakai `127.0.0.1` untuk lokal saja) |
| `DATA_DIR` | `./storage` | Lokasi file sementara |
| `TRACK_TTL_MINUTES` | `120` | Umur track di sesi |
| `TRIM_TTL_MINUTES` | `30` | Umur hasil potongan yang belum diunduh |
| `MAX_TRACK_MINUTES` | `120` | Durasi audio maksimum |
| `MAX_UPLOAD_MB` | `100` | Ukuran upload maksimum |
| `MAX_CONCURRENT_JOBS` | `2` | Job unduh/potong paralel |
| `YTDLP_PATH` | `./bin/yt-dlp` | Lokasi binary yt-dlp |
| `FFMPEG_PATH` | `ffmpeg` | Lokasi binary FFmpeg |
| `FFPROBE_PATH` | `ffprobe` | Lokasi binary ffprobe |
| `YTDLP_COOKIES_FILE` | — | File cookies untuk YouTube (opsional) |

---

## Struktur Proyek

```
ytconvert/
├── shared/types.ts          # Kontrak tipe API (server & client)
├── server/
│   └── src/
│       ├── index.ts         # Entry point
│       ├── app.ts           # Express app, static SPA, error handler
│       ├── routes/          # tracks, jobs, trims, health
│       ├── services/        # yt-dlp, ffmpeg, peaks, jobs, cleanup
│       └── lib/             # validasi, format, error
├── client/
│   └── src/
│       ├── pages/           # Home, TrackEditor
│       ├── components/      # SourceForm, WaveformEditor, PlayerBar, dll.
│       ├── hooks/           # useTracks, useJob, useHealth
│       ├── store/           # Zustand player & toast
│       └── lib/             # API client & formatter
├── scripts/setup-ytdlp.sh
└── storage/                 # Dibuat otomatis, berisi file sementara
```

---

## API

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/session` | Pastikan cookie sesi browser sudah dibuat |
| `GET` | `/api/health` | Status FFmpeg, ffprobe, yt-dlp |
| `GET` | `/api/tracks` | Daftar track di sesi |
| `POST` | `/api/tracks/youtube` | `{ url }` → job ingest |
| `POST` | `/api/tracks/upload` | `multipart/form-data` field `file` |
| `GET` | `/api/jobs/:id` | Status & progres job |
| `GET` | `/api/tracks/:id` | Metadata + peaks waveform |
| `GET` | `/api/tracks/:id/audio` | Stream audio (HTTP Range) |
| `GET` | `/api/tracks/:id/download` | Unduh MP3 utuh |
| `DELETE` | `/api/tracks/:id` | Hapus track |
| `POST` | `/api/tracks/:id/trims` | `{ start, end }` → job trim |
| `GET` | `/api/trims/:id` | Info hasil potongan |
| `GET` | `/api/trims/:id/file` | Unduh hasil potongan (lalu dihapus) |

---

## Catatan Teknis

- **Kualitas audio**: yt-dlp mengonversi ke MP3 VBR kualitas terbaik. Pemotongan
  memakai stream copy (`-c:a copy`) sehingga kualitas asli dipertahankan. Jika
  copy tidak memungkinkan, FFmpeg melakukan re-encode `libmp3lame`.
- **Akurasi**: potongan MP3 akurat hingga batas frame (±beberapa milidetik).
  Nilai `start`/`end` divalidasi dan di-clamp terhadap durasi asli.
- **Waveform**: dihitung sekali saat ingest dengan decode mono 4 kHz lalu
  didownsample menjadi 1200 titik, sehingga editor cepat dibuka.
- **Penyimpanan**: metadata track disimpan di memori; file di `storage/`.
  Restart server menghapus sesi. File yatim dan file kedaluwarsa dibersihkan
  otomatis setiap 5 menit dan saat startup.
- **Sesi**: browser mendapat cookie `ytconvert_sid` yang bersifat `httpOnly`
  dan hanya berlaku selama sesi browser. Cookie yang dipakai dari IP berbeda
  akan dianggap sesi baru. Semua track, job, dan trim difilter berdasarkan
  sesi tersebut; tidak ada data lintas pengguna yang dibagikan.
- **Keamanan**: ID acak, path file selalu dibentuk server-side, hanya URL
  YouTube yang diterima, ukuran upload dan durasi dibatasi, hasil trim memakai
  token acak dan dihapus setelah diunduh.

---

## Troubleshooting

**YouTube meminta verifikasi / "Sign in to confirm you're not a bot"**
YouTube membatasi request dari IP tertentu. Solusi:

1. Perbarui yt-dlp: `npm run setup:ytdlp` (atau `pip install -U yt-dlp`).
2. Ekspor cookies browser (format Netscape) lalu set
   `YTDLP_COOKIES_FILE=/path/cookies.txt` di `.env`.
3. Alternatif cepat: gunakan tab **Upload File**.

**`yt-dlp tidak ditemukan`**
Jalankan `npm run setup:ytdlp`, atau install via pip dan set
`YTDLP_PATH=yt-dlp`.

**Audio tidak bisa diputar / waveform kosong**
Pastikan FFmpeg dan ffprobe ada di `PATH`. Cek `/api/health`.

**File hilang setelah beberapa saat**
Memang by design: track kedaluwarsa setelah `TRACK_TTL_MINUTES` dan hasil
potongan setelah `TRIM_TTL_MINUTES` (atau langsung setelah diunduh). Naikkan
nilai env jika perlu.

**Port 3000 dipakai**
Set `PORT` di `.env`, lalu sesuaikan proxy di `client/vite.config.ts` untuk
mode development.

---

## Lisensi & Penggunaan

Proyek ini untuk penggunaan pribadi. Hormati hak cipta dan Ketentuan Layanan
YouTube. Anda bertanggung jawab penuh atas konten yang diproses.
