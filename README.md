# 🦌 NesaMate Admin - Dashboard Monitoring Acara

Dashboard web khusus panitia dan koordinator acara **NesaMate** (Hutan Kampus Universitas Negeri Surabaya / UNESA Lidah Wetan).

Aplikasi ini beroperasi secara **read-only** membaca database pusat NesaMate via Supabase RPC & Realtime, tanpa menyimpan API key pos, JWT secret, atau service role key di frontend.

---

## 🚀 Fitur Utama

- **F1. Autentikasi Admin**: Login via Supabase Auth (`supabase.auth.signInWithPassword`), verifikasi peran `app_metadata.role = 'admin'`, route guard sesi, dan Mode Demo Evaluasi.
- **F2. Halaman Ringkasan (Beranda)**:
  - 5 Kartu KPI: Total Pengunjung, Total Check-in, Selesai Semua Pos, Sesi Jogging, dan Total Jarak Jogging (km).
  - Bar chart check-in vs selesai per pos (Recharts).
  - Area chart tren harian dengan filter rentang (1, 7, 30 hari).
  - Bar chart jam ramai (00:00 - 23:00 WIB) dengan penanda jam terpadat.
  - Auto-refresh tiap 30 detik & tombol segarkan manual.
- **F3. Peta Live**:
  - Peta Leaflet berpusat di Hutan UNESA Lidah Wetan.
  - 6 Pin marker pos tantangan resmi beserta popup statistik check-in dan kelulusan.
  - Marker pengunjung aktif bergerak otomatis via Supabase Realtime dengan indikator pulsasi hijau.
  - Filter otomatis menyembunyikan marker yang tidak aktif > 3 menit.
  - Penghitung live *Pengunjung Aktif Saat Ini*.
- **F4. Statistik Pos**:
  - Tabel 6 pos dengan kemampuan sortir kolom.
  - Highlight otomatis: Pos Paling Ramai (🔥) dan Pos Perlu Dorongan (⚠️).
  - Progress bar tingkat kelulusan tiap pos.
- **F5. Jogging & Lintasan**:
  - Heatmap rute jogging track (`leaflet.heat`) dengan filter 1, 7, dan 30 hari.
  - Tabel riwayat sesi jogging terbaru (ID Sesi, ID Pengunjung, Waktu Mulai, Durasi, Jarak).
  - **Privasi**: Titik koordinat dibulatkan 4 desimal sebelum visualisasi dan nama pengunjung disamarkan.
- **F6. Feed Aktivitas Real-time**:
  - Stream masuk otomatis: *"Pengunjung #12 check-in di Pos 3"*, *"Pengunjung #12 menyelesaikan tantangan di Pos 1"*.
  - Filter per pos.
- **F7. Fitur Khusus Panitia**:
  - Mode Layar Penuh (Fullscreen) untuk monitor / Smart TV posko panitia.
  - Indikator status koneksi socket (Terhubung / Demo / Terputus).
  - Skeleton loader & error retry handler.

---

## 🛠️ Tech Stack

- **Framework**: React 18 + Vite
- **Styling**: Tailwind CSS (Desain resmi NesaMate: Dark Forest `#1E3B2F`, Sage `#7F8C6A`, Sand `#C8B48A`, Cream `#F5F0E6`)
- **Peta & Visualisasi**: Leaflet, `leaflet.heat`
- **Grafik**: Recharts
- **Ikon**: Lucide React
- **Klien Database**: `@supabase/supabase-js`

---

## 📦 Struktur Direktori

```text
nesamate-admin/
├── nesamate-schema.sql        # Skrip inisialisasi tabel, RLS, Realtime & RPC admin
├── .env.example               # Contoh variabel lingkungan aman
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
├── src/
│   ├── components/
│   │   ├── ChartHourly.jsx
│   │   ├── ChartPos.jsx
│   │   ├── ChartTimeline.jsx
│   │   ├── ErrorMessage.jsx
│   │   ├── FeedAktivitas.jsx
│   │   ├── KartuRingkasan.jsx
│   │   ├── LoadingSkeleton.jsx
│   │   ├── Navbar.jsx
│   │   ├── PetaHeatmap.jsx
│   │   ├── PetaLive.jsx
│   │   ├── TabelJogging.jsx
│   │   └── TabelPos.jsx
│   ├── hooks/
│   │   ├── useAdminData.js    # Data fetching RPC + interval 30s
│   │   ├── useAuth.jsx        # Supabase Auth + role admin guard
│   │   └── useRealtime.js     # Supabase Realtime channel listener
│   ├── lib/
│   │   ├── constants.js       # Koordinat 6 pos UNESA & formatter waktu
│   │   ├── demoData.js        # Data simulasi fallback & testing
│   │   └── supabase.js        # Supabase client singleton
│   ├── pages/
│   │   ├── DashboardPage.jsx  # Layout utama multi-tab
│   │   └── LoginPage.jsx      # Halaman login admin
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
```

---

## ⚙️ Cara Menjalankan

### 1. Salin Variabel Lingkungan
Buat file `.env` dari `.env.example`:

```bash
cp .env.example .env
```

Isi dengan kredensial Supabase Anda:
```ini
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```
> **Catatan Keamanan:** Hanya gunakan `anon` key di frontend. Jangan pernah memasukkan `service_role key` atau JWT Secret.

### 2. Jalankan Mode Pengembangan
```bash
npm install
npm run dev
```
Akses dashboard di peramban pada `http://localhost:3000`.

### 3. Build untuk Produksi
```bash
npm run build
npm run preview
```

---

## 🗄️ Setup Database Supabase (`nesamate-schema.sql`)

Buka **SQL Editor** di Dashboard Supabase Anda, lalu salin dan jalankan seluruh isi file [`nesamate-schema.sql`](./nesamate-schema.sql):

1. **Membuat Tabel**: `visitors`, `posts`, `checkins`, `pos_events`, `live_locations`, `jogging_sessions`, `jogging_points`.
2. **Keamanan & RLS**: Mengaktifkan Row Level Security dan policy `is_admin()`.
3. **Mengaktifkan Realtime**: Publikasi ke tabel `live_locations`, `checkins`, dan `pos_events`.
4. **Fungsi RPC Admin**:
   - `admin_summary()`
   - `admin_pos_stats()`
   - `admin_timeline(days)`
   - `admin_hourly(days)`
   - `admin_heatmap(days)`
   - `admin_jogging_recent(n)`
5. **Seed Data**: 6 Pos tantangan Hutan UNESA Lidah Wetan (Pixora, BIOVA, Wildex, BioSphere, Animora, SmartPark Vision).

### Memberikan Peran Admin ke Akun Panitia
Jalankan perintah SQL ini di Supabase SQL Editor setelah membuat user panitia di Supabase Auth:

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'::jsonb
where email = 'email_panitia_anda@unesa.ac.id';
```

---

## 🌐 Panduan Deploy ke Vercel

1. Push repository ini ke GitHub (pastikan repositori bersifat **Private**).
2. Buka dashboard Vercel, pilih **Add New Project** > Impor repositori ini.
3. Di bagian **Environment Variables**, tambahkan:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Klik **Deploy**. Dashboard siap diakses panitia secara online!

---

## 🔒 Kepatuhan Privasi & Keamanan (Sesuai PRD Bagian 9)
- ✅ Koordinat live & heatmap dibulatkan (4 desimal).
- ✅ Nama dan identitas asli pengunjung tidak ditampilkan ke publik (hanya ID pengunjung yang disamarkan).
- ✅ Tidak ada secret token atau service role key di dalam bundle.
- ✅ Akses database diproteksi oleh Postgres `SECURITY DEFINER` dan pengecekan role `is_admin()`.
