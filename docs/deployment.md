# Deployment, Backup & Monitoring — Taskflow

| | |
|---|---|
| Versi | 1.0 (Tahap 9) |
| Status | Runbook production — **belum dieksekusi**: project Supabase production, Vercel, dan domain/Resend menunggu kredensial/akses pemilik produk |
| Dokumen terkait | [architecture.md](./architecture.md) · [testing.md](./testing.md) · [data-model.md](./data-model.md) · [roadmap.md](./roadmap.md) |

## 1. Ringkasan status deploy

| Item | Status | Catatan |
|---|---|---|
| Aplikasi + migrasi di Supabase dev (`taskflow-dev`) | Selesai & terverifikasi | 6 migrasi diterapkan; `npm run db:check` 173 cek lulus |
| Build production lokal (`npm run build` + `npm start`) | Terverifikasi | Header CSP/keamanan, PWA/SW, offline page, realtime, login Secure cookie diuji |
| Supabase project production | **Belum** — butuh akun/organisasi pemilik | Langkah §3 |
| Vercel deployment production | **Belum** — butuh akun/token Vercel | Langkah §5 |
| Resend + domain pengirim / SMTP kustom Supabase | **Belum** — butuh API key & domain terverifikasi | Langkah §4 |
| GitHub remote + CI | **Belum** — repo lokal sudah di-`git init` (branch `main`), belum di-push ke GitHub | Workflow CI sudah ada di `.github/workflows/` |
| Domain + HTTPS + Auth URL production | **Belum** | Wajib `NEXT_PUBLIC_APP_URL` production |

Sampai item di atas selesai, aplikasi **belum live di production**. Semua langkah di bawah adalah runbook yang bisa dijalankan begitu kredensial tersedia.

## 2. Environment variables

| Variabel | Scope | Wajib | Keterangan |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | client + server | Production: ya | Origin kanonik (mis. `https://taskflow.example.com`) — dipakai untuk tautan verifikasi/reset/undangan (`resolveOrigin`) dan CSP. Tanpa ini, link memakai header Host. |
| `NEXT_PUBLIC_SUPABASE_URL` | client | Ya | URL project Supabase production (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client | Ya | Publishable key (`sb_publishable_…`), aman di browser |
| `SUPABASE_SERVICE_ROLE_KEY` | server scripts saja | Untuk seed/script admin | **Tidak pernah** dirujuk kode aplikasi (`tests/secrets.test.ts`), jangan diberi prefiks `NEXT_PUBLIC_` |
| `SUPABASE_DB_PASSWORD` | lokal/CI migrasi | Untuk `supabase db push` | Jangan disimpan di Vercel runtime |
| `RESEND_API_KEY` | server | Ya di production | Pengiriman email undangan (REST `api.resend.com`) |
| `INVITE_EMAIL_FROM` | server | Ya di production | Pengirim terverifikasi di Resend, mis. `Taskflow <invites@taskflow.example.com>` |

Tanpa `RESEND_API_KEY` + `INVITE_EMAIL_FROM`, build production mengembalikan error `email_not_configured` saat owner mengundang dan undangan di-revoke (tidak ada tautan dev di production).

## 3. Supabase production

1. Buat project baru di organisasi pemilik (region terdekat pengguna, mis. `ap-northeast-2` Seoul), simpan database password di password manager.
2. `npx supabase link --project-ref <PROD_REF>` lalu `npx supabase db push --remote --skip-vault` (CLI meminta konfirmasi; di agent mode perlu persetujuan eksplisit user). Migrasi harus diterapkan berurutan:
   `20261223000001_identity_workspace_foundation.sql`, `20261223010000_invitations_members.sql`, `20261223010001_invitation_function_fixes.sql`, `20261223020000_tasks_activity.sql`, `20261223020001_task_function_fixes.sql`, `20261223030000_realtime_tasks.sql`.
3. **Jangan jalankan `npm run seed:dev` atau `db:check`/`perf:check` ke project production** (script membuat/menghapus data uji). Script memakai `.env.local` lokal; gunakan project dev terpisah untuk verifikasi.
4. Auth → URL Configuration:
   - Site URL: `https://<domain>`.
   - Redirect URLs: `https://<domain>/**` (tambahkan URL preview Vercel bila preview dipakai, atau kunci preview dengan Deployment Protection).
5. Auth → Email Templates (SMTP kustom Resend disarankan sebelum pilot; SMTP default Supabase dibatasi ±2 email/jam):
   - Confirm signup: arahkan ke `{{ .SiteURL }}/en/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=%2Fen%2Fonboarding` (atau biarkan `{{ .ConfirmationURL }}` PKCE — callback aplikasi mendukung `?code=` maupun `?token_hash=`). Untuk bahasa Indonesia gunakan `/id/...`.
   - Recovery: `{{ .SiteURL }}/en/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=%2Fen%2Freset-password`.
   - Isi email berbahasa Inggris (I18N-04).
6. SMTP kustom: Resend SMTP (`smtp.resend.com`, port 465/587, user `resend`, password = API key) + email pengirim terverifikasi domain. Uji nyata: signup → email masuk → verifikasi → onboarding; reset password; undangan (memakai `RESEND_API_KEY`, bukan SMTP Supabase).
7. Auth → Rate Limits: biarkan proteksi bawaan aktif; pertimbangkan pengetatan untuk signup/email.
8. Database → Backups: aktifkan daily backups (atau PITR bila plan mendukung) dan catat retensi.
9. Realtime: migrasi sudah menambahkan `public.tasks` ke publikasi `supabase_realtime`; RLS `SELECT` menyaring event per user. Pastikan Realtime aktif di project.
10. Verifikasi pasca-migrasi: smoke test app di staging/preview sebelum mengarahkan domain production.

## 4. Email undangan (Resend)

1. Verifikasi domain pengirim di Resend (SPF/DKIM/DMARC) dan buat API key dengan izin kirim.
2. Isi `RESEND_API_KEY` dan `INVITE_EMAIL_FROM` di environment Vercel (production; boleh juga preview).
3. Uji: owner mengundang → email diterima → tautan `/invite/<token>` → daftar/masuk → terima; resend merotasi token (tautan lama mati); revoke menutup tautan.
4. Pantau Resend dashboard (bounce/complaint) dan pertimbangkan spend cap.

## 5. Vercel production

1. Push repo ke GitHub (repo lokal sudah ada, remote belum) lalu import di Vercel (framework Next.js terdeteksi otomatis; build `npm run build`, install `npm install`; Node 26 sesuai `engines`).
2. Region function: dekat Supabase production (mis. Seoul `icn1` jika tersedia).
3. Environment Variables (Production): `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `RESEND_API_KEY`, `INVITE_EMAIL_FROM`. Jangan tambahkan `SUPABASE_SERVICE_ROLE_KEY`/`SUPABASE_DB_PASSWORD` ke runtime.
4. Deploy → tambahkan domain kustom + HTTPS → perbarui `NEXT_PUBLIC_APP_URL` dan Supabase Auth URLs bila domain berubah → redeploy (CSP dihitung saat build dari env).
5. Pastikan Deployment Protection / akses preview sesuai kebijakan.
6. Verifikasi header production (lihat §7).

CI (`.github/workflows/`): workflow yang ada menjalankan lint/typecheck/unit test/build; tambahkan secrets hanya bila menjalankan `db:check` di CI (disarankan pakai project Supabase test terpisah, bukan dev bersama). E2E Playwright dapat dijalankan di CI dengan `npx playwright install --with-deps chromium && npm run e2e` (butuh env Supabase dev).

## 6. Urutan rilis & rollback

**Rilis (forward-only):**
1. Backup database (lihat §8) sebelum migrasi.
2. Terapkan migrasi baru yang bersifat additive/idempoten ke Supabase production (`db push`).
3. Deploy aplikasi ke Vercel (build otomatis).
4. Jalankan smoke test §7 dan pantau log 15–30 menit.

**Rollback aplikasi:** Vercel → Deployments → pilih deployment stabil sebelumnya → *Instant Rollback* (atau promote ulang). Karena migrasi bersifat additive, versi aplikasi sebelumnya tetap kompatibel dengan skema baru pada jendela rilis normal.

**Rollback database:**
- Utamakan **forward-fix**: tulis migrasi baru untuk memperbaiki fungsi/kebijakan (pola yang dipakai Tahap 4–5), uji di dev + `db:check`, lalu push.
- Jika data korup/hilang: pulihkan dari backup/PITR Supabase ke project baru/point-in-time (prosedur Supabase), lalu arahkan env aplikasi; jangan menimpa production secara langsung tanpa backup titik saat ini.
- Migrasi tidak berisi `DROP` destruktif; `CREATE OR REPLACE FUNCTION` dan penambahan tabel/kolom/publikasi dapat di-rollback dengan mendefinisikan ulang versi sebelumnya lewat migrasi baru.

## 7. Smoke test pasca-deploy (production)

- `curl -sI https://<domain>/en/login` → 200 + `content-security-policy` (connect-src hanya origin app + `https://<ref>.supabase.co`/`wss://`), `strict-transport-security`, `x-frame-options: SAMEORIGIN`, `cross-origin-opener-policy: same-origin`, `x-content-type-options: nosniff`, `referrer-policy`.
- `GET /` tanpa cookie → redirect `/en`; dengan cookie `NEXT_LOCALE=id` → `/id`; `GET /en/board` tanpa sesi → redirect login dengan `next`.
- Signup → email verifikasi nyata (SMTP) → onboarding → board kosong → buat task.
- Owner undang email nyata → email Resend masuk → terima → member muncul; member tidak melihat Trash dan `/en/trash` → `/en/board`.
- Dua browser: task baru/edit muncul realtime di sesi lain; hapus ke Trash → restore & hapus permanen.
- PWA: manifest & ikon 200, SW aktif (`navigator.serviceWorker.controller`), offline (putus jaringan) menampilkan halaman offline sesuai bahasa.
- Bahasa: ganti EN↔ID → URL, cookie, `profiles.locale`; logout lalu login → bahasa profil diterapkan.
- Tidak ada error di log Vercel/Supabase (CSP violation, auth error, RLS error).

## 8. Backup & restore

- **Supabase**: aktifkan daily backups/PITR sesuai plan; catat jadwal & retensi. Sebelum migrasi besar, ambil backup manual dari dashboard atau `pg_dump` dengan connection string production (simpan terenkripsi, jangan di repo).
- **Contoh dump manual** (jalankan di mesin admin, bukan CI publik):
  `pg_dump "postgresql://postgres:<password>@db.<PROD_REF>.supabase.co:5432/postgres" --format=custom --file=taskflow-$(date +%F).dump`
- **Restore**: buat project Supabase baru (atau gunakan PITR), restore dump/PITR, arahkan `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` + redeploy, verifikasi Auth users & storage bucket auth ikut pulih (dump `auth` schema hanya jika perlu; Supabase backup penuh mencakup auth).
- **Auth**: user & password dikelola Supabase Auth; jangan pernah dump tabel auth ke tempat tidak terenkripsi.
- Uji restore minimal sekali sebelum pilot (restore ke project staging).

## 9. Monitoring & alert

- **Vercel**: Logs/Functions (error 5xx, invocation), Analytics/Speed Insights (jika tersedia), Deployment notifications. Alert: error rate / function duration.
- **Supabase**: Dashboard → Logs (API, Auth, Realtime, Postgres), Reports (koneksi, ukuran DB), Alerts (bila plan tersedia). Pantau auth rate-limit & realtime error.
- **Uptime**: monitor eksternal sederhana ke `https://<domain>/en/login` (200) dan `https://<domain>/manifest.webmanifest`; alert ke email/Slack pemilik.
- **Email**: Resend dashboard (delivered/bounced) + spend cap.
- **Error tracking (opsional)**: Sentry atau sejenis; jangan kirim PII task/email melebihi kebutuhan; samarkan token di URL.
- **Log hygiene**: aplikasi tidak mencetak token undangan di production (hanya mode dev); jangan log cookie/Authorization; `/_qa.html` tidak ada di build.

## 10. Rate limiting & hardening operasional

- Aktifkan Vercel WAF / Rate Limiting (atau edge rule) untuk `/en/login`, `/id/login`, `/en/signup`, `/id/signup`, `/en/forgot-password`, `/en/auth/confirm`, `/en/invite/*`, `/id/invite/*` (mis. 20–30 req/menit/IP) serta batas harian undangan per workspace/owner.
- Pertahankan rate limit Supabase Auth; atur CAPTCHA bila diperlukan (perlu penyesuaian UI).
- Pastikan `NEXT_PUBLIC_APP_URL` production terisi (menutup host-header poisoning pada tautan undangan/reset).
- CSP production memakai `'unsafe-inline'` untuk script/style (keterbatasan inline bootstrap Next.js); evaluasi nonce CSP bila ada waktu (lihat `docs/testing.md` §7).
- Rotasi `RESEND_API_KEY`/database password secara berkala; jangan commit `.env.local`.

## 11. Yang masih menunggu pemilik produk

1. Kredensial/akun: Supabase organisation untuk project production, Vercel, Resend + domain pengirim.
2. Remote GitHub untuk push & CI.
3. UAT dengan pengguna nyata ([uat-checklist.md](./uat-checklist.md)).
4. Uji install PWA di perangkat fisik + pembaca layar nyata.
