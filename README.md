# GIAT — Community Action, RSVP & Transparent Split-Bill

**[Bahasa Indonesia](#bahasa-indonesia) · [English](#english)**

---

## Bahasa Indonesia

**Giat** adalah platform web berbasis komunitas (PWA-ready) untuk mengelola kegiatan kolektif nyata—seperti *open trip*, *touring*, olahraga bareng, *workshop*, atau produksi proyek kreatif. Fokus utamanya adalah menambal kelemahan grup WhatsApp: **kuota RSVP otomatis, papan tugas logistik, dan rekap patungan terbuka**.

### Fitur Utama
- **Dwibahasa (`ID` default / `EN`):** Switcher `ID | EN` persisten via cookie & `localStorage` (tersinkron ke profil user).
- **Beranda / Jelajah (`/`):** Daftar kegiatan terbuka, pencarian, filter kategori, dan template cepat (*Open Trip*, *Touring*, *Olahraga*, *Kreatif*).
- **Buat Giat (`/create`):** Form ringkas identitas, jadwal, batas kuota, estimasi biaya patungan, serta info rekening / upload gambar QRIS host.
- **Tautan Publik (`/g/[slug]`):** Indikator kuota live (`12 / 15`), form RSVP cepat untuk tamu tanpa wajib akun (otomatis `WAITLIST` saat kuota penuh), tab **Peserta & Bayar**, tab **Tugas & Logistik** (`TERSEDIA` / `DIAMBIL` / `SIAP`), dan tab **Transparansi Dana**.
- **Dashboard Host (`/g/[slug]/manage`):** Verifikasi status bayar (`BELUM BAYAR` / `DP` / `LUNAS`), *promote* waitlist ke peserta aktif, catat pengeluaran aktual, salin rekap rapi untuk grup WhatsApp, dan ekspor CSV.
- **Profil & Riwayat (`/profile`):** Autentikasi ringan (email/password), riwayat kegiatan yang dikelola & diikuti, dan preferensi bahasa.

### Cara Menjalankan Secara Lokal

1. Salin file environment:
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `DATABASE_URL` dengan PostgreSQL lokal kamu.

2. Instal dependensi:
   ```bash
   npm install
   ```

3. Generate Prisma Client, dorong skema ke database, dan isi data contoh:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

4. Jalankan server development:
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000).

### Akun Demo (Setelah Seed)
Semua akun demo menggunakan kata sandi: **`giat12345`**
- `bima@giat.app` (`ADMIN` — Host *Open Trip Dieng 2H1M*)
- `raka@giat.app` (`USER` — Host *Main Futsal Bareng Senayan*)
- `nadia@giat.app` (`USER` — Host *Syuting Film Pendek 'Antara Senja'*)

### Perintah Verifikasi
```bash
npm run typecheck
npm run lint
npm run build
```

---

## English

**Giat** is a PWA-ready community web platform for organizing real-world collective activities—such as open trips, group touring, sports meetups, workshops, and creative productions. It solves classic WhatsApp group chaos with **automated RSVP quotas, shared logistics checklists, and transparent split-bill accounting**.

### Key Features
- **Bilingual (`ID` default / `EN`):** Persistent `ID | EN` switcher stored in cookies and `localStorage` (synced to the user's account profile).
- **Explore (`/`)**: Live activity feed with search, category filters, and quick templates (*Open Trip*, *Touring*, *Sports*, *Creative*).
- **Create Activity (`/create`)**: Concise form covering schedule, location, max participant quota, estimated per-person fee, bank transfer info, and optional QRIS image upload.
- **Shareable Public Page (`/g/[slug]`)**: Live quota indicator (`12 / 15`), frictionless guest RSVP (automatic `WAITLIST` when full), **Participants & Pay** tab, **Tasks & Logistics** board (`AVAILABLE` / `CLAIMED` / `READY`), and **Fund Transparency** ledger.
- **Host Dashboard (`/g/[slug]/manage`)**: Verify payments (`UNPAID` / `DEPOSIT` / `PAID`), promote waitlisted guests, log actual expenses, copy formatted WhatsApp summaries, and export CSV reports.
- **Profile & History (`/profile`)**: Lightweight email/password auth, hosted/joined history, and language preferences.

### Local Setup

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
   Update `DATABASE_URL` to match your PostgreSQL instance.

2. Install dependencies:
   ```bash
   npm install
   ```

3. Generate Prisma Client, push schema, and seed sample data:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### Tech Stack
- **Next.js 15 (App Router)** + React 19 + TypeScript
- **Tailwind CSS v4** (minimal editorial high-contrast theme, light/dark mode)
- **PostgreSQL + Prisma ORM v6**
- **Auth:** `bcryptjs` + signed JWT cookies (`jose`)
- **Validation:** `zod`
