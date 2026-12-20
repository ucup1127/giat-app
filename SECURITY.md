# GIAT Security Checklist (20 Points)

Dokumen ini merangkum status implementasi keamanan 20 poin pada aplikasi **GIAT**.

| # | Area | Status | Implementasi |
|---|------|--------|--------------|
| 1 | Izin boleh masuk (AuthN/AuthZ) | ✅ Diterapkan | Sesi terverifikasi JWT di seluruh endpoint host/admin (`PATCH/DELETE` activity, participants, expenses, messages delete, task delete/rename). |
| 2 | Cegah IDOR | ✅ Diterapkan | Seluruh mutasi `[id]` di-scope ke `activityId: activity.id` + cek kepemilikan `hostId === session.userId \|\| role === "ADMIN"`. Rename judul tugas kini dikunci khusus host/admin. |
| 3 | RLS di Database | 📄 Template siap | Kebijakan PostgreSQL RLS tersedia di `prisma/rls.sql`. Jalankan saat produksi dengan database user non-superuser dan set `app.user_id` / `app.user_role` per transaksi. |
| 4 | Hash Password | ✅ Diterapkan | `bcryptjs` dinaikkan ke cost factor **12** pada `register` & `seed`. Kebijakan registrasi minimal 8 karakter (huruf + angka). |
| 5 | Batasi Login (Rate Limit) | ✅ Diterapkan | Sliding-window rate limiter (`src/lib/rate-limit.ts`): login `5/menit` per IP+email, register `5/10 menit`, RSVP `15/menit`, tasks `15/menit`, chat `20/menit` (`429` + `Retry-After`). *(Gunakan Redis/Upstash untuk multi-server).* |
| 6 | Validasi Input | ✅ Diterapkan | Validasi ketat `zod` (panjang, tipe, range, format email/URL/MIME) di semua API route. Role `USER` selalu dipaksa saat registrasi. |
| 7 | SQL Injection | ✅ Aman | 100% query terparameterisasi lewat Prisma ORM. **0** penggunaan `$queryRawUnsafe` / `$executeRawUnsafe`. |
| 8 | Cegah XSS | ✅ Diterapkan | Header CSP ketat, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, serta sanitasi URL (`isSafeHttpUrl`, `isSafeQrisImage`) saat write **dan** read di `src/lib/serializers.ts`. |
| 9 | Batasi Upload | ✅ Diterapkan | Hanya menerima `image/png`, `image/jpeg`, `image/webp` (**SVG ditolak** karena risiko XSS), cek magic bytes binary, dan batas **1.5 MB** di klien & server. |
| 10 | Proteksi CSRF | ✅ Diterapkan | `src/middleware.ts` memvalidasi `Origin === Host` dan menolak `Sec-Fetch-Site: cross-site` pada semua `POST/PUT/PATCH/DELETE /api/*`, ditambah cookie `SameSite=Lax`. |
| 11 | MFA untuk Admin | ✅ Siap diaktifkan | Verifikasi RFC 6238 TOTP (6 digit) sudah terintegrasi di `POST /api/auth/login` (`verifyTotp` di `src/lib/security.ts`). Aktifkan di produksi lewat `ADMIN_MFA_REQUIRED="true"` dan `ADMIN_TOTP_SECRET`. |
| 12 | API Key Rahasia | ✅ Diterapkan | Tidak ada secret hardcoded di bundle klien. Template `.env.example` diperbarui dan `.env` tercantum di `.gitignore`. |
| 13 | Kunci JWT | ✅ Diterapkan | Produksi mewajibkan `AUTH_SECRET >= 32` karakter, algoritma dikunci `HS256`, verifikasi `issuer: "giat"` & `audience: "giat-web"`. |
| 14 | Token Login | ✅ Diterapkan | Cookie `HttpOnly`, `SameSite=Lax`, `Secure` di produksi, `maxAge` 7 hari (sinkron dengan masa aktif JWT), tanpa pernah mengembalikan `passwordHash`. |
| 15 | Webhook | ✅ Helper siap | Saat ini belum ada endpoint webhook publik. Helper HMAC-SHA256 timing-safe (`verifyWebhookSignature`) sudah siap di `src/lib/security.ts` untuk integrasi payment gateway nanti. |
| 16 | CORS | ✅ Diterapkan | Same-origin only secara default (tidak ada `Access-Control-Allow-Origin: *`), ditegakkan di `src/middleware.ts`. |
| 17 | SSRF | ✅ Diterapkan | Tidak ada outbound `fetch(userUrl)` di server. Validator `isSafePublicUrl()` menolak `localhost`, `127.0.0.1`, `::1`, `169.254.169.254`, dan IP privat RFC1918. |
| 18 | Source Map | ✅ Diterapkan | `productionBrowserSourceMaps: false` di `next.config.ts`. |
| 19 | Log Aman | ✅ Diterapkan | `src/lib/logger.ts` menyamarkan email, tidak mencatat password/token/cookie, dan API hanya mengembalikan kode error generik. |
| 20 | Dependensi | ⚠️ Tindak lanjut | Hasil `npm audit --omit=dev`: **8 kerentanan (7 high, 1 critical)** termasuk `next@15.3.1` (`CVE-2025-66478`). Sebelum deploy produksi, jalankan upgrade patch `next@15.x` terbaru dan cek ulang dengan `npm audit`. |
