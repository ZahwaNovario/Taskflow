# Handover — Taskflow (per 24 Des 2026)

Dokumen serah-terima kondisi proyek agar sesi/agen berikutnya bisa lanjut tanpa membaca riwayat chat.

| | |
|---|---|
| Lokasi repo | `D:\Project\Taskflow` (git repo lokal branch `main`, remote/GitHub belum ada) |
| Status | **Tahap 0–9 selesai di lokal. Production belum live.** Menunggu kredensial/akses pemilik: Supabase production, Vercel + domain, Resend/SMTP, GitHub remote/CI, UAT |
| Panduan terkait | [roadmap.md](./roadmap.md) §8 · [testing.md](./testing.md) · [deployment.md](./deployment.md) · [uat-checklist.md](./uat-checklist.md) · [architecture.md](./architecture.md) · [data-model.md](./data-model.md) |

## 1. Kondisi saat ini

- **Semua fitur MVP selesai & terverifikasi lokal/dev:** auth + verifikasi + reset, workspace/onboarding, member & undangan (owner-only), task core + RBAC + activity log, board/list + drag & drop desktop + quick add + filter/pencarian/sort + Load more + indikator overdue/due today + drawer/sheet, Trash (restore, hapus permanen), Supabase Realtime + resync, bilingual EN/ID (profil ↔ cookie, `/` deterministik), PWA (manifest + service worker offline per bahasa tanpa cache data task), aksesibilitas (focus trap dialog/drawer, audit kontras/label), hardening keamanan (CSP/header production, Secure cookie, origin kanonik).
- **Server dev/prod sedang tidak berjalan**; port 3000 bebas. DB dev berada di kondisi seed bersih.
- **Database dev (`taskflow-dev`, ref `fxjsudsxrbzlcuknddre`, Seoul):** 6 migrasi sudah diterapkan:
  1. `20261223000001_identity_workspace_foundation.sql`
  2. `20261223010000_invitations_members.sql`
  3. `20261223010001_invitation_function_fixes.sql`
  4. `20261223020000_tasks_activity.sql`
  5. `20261223020001_task_function_fixes.sql`
  6. `20261223030000_realtime_tasks.sql`
- **Data seed dev:** 5 user `raka@taskflow.dev` (owner), `maya@`, `dimas@`, `sari@`, `theo@taskflow.dev` (member) — password `taskflow-dev-123`; workspace **Studio North** (id `9fec972f-28a8-46d3-aec7-9753115645fb`); baseline: 0 task, 0 activity, 0 undangan, 5 membership, semua `profiles.locale = en`.

## 2. Environment & rahasia

- `.env.local` (gitignored, **jangan dicetak isinya**) berisi: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_DB_PASSWORD`, `SUPABASE_SERVICE_ROLE_KEY`. **Belum ada** `RESEND_API_KEY` / `INVITE_EMAIL_FROM` (karena itu undangan berjalan di mode dev-log + dialog tautan).
- `.env.example` hanya placeholder. `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai skrip (`scripts/*`, `e2e/*`) — tidak pernah di `src/` (dijaga `tests/secrets.test.ts`); jangan pernah ditaruh di `NEXT_PUBLIC_*` atau runtime Vercel.
- **Supabase CLI:** v3.7.0 via `npx supabase@latest`. Helper di mesin ini: `node C:\Users\ntksk\AppData\Local\Temp\opencode\sb.mjs <args>` (memuat `.env.local` lalu menjalankan CLI; file temp bisa hilang — jika hilang, buat ulang skrip kecil yang memuat `.env.local` dan `spawnSync("npx", ["supabase@latest", ...args])`).
- **Aturan hosted DB:** setiap `db push` ke project hosted butuh **persetujuan eksplisit user** dulu (tanya via tool `question`) dan CLI agent mode butuh `--yes`. Dry-run dulu (`db push --remote --dry-run --skip-vault`). Jangan pernah jalankan `seed:dev`, `db:check`, `perf:check`, atau `e2e` ke project production.

## 3. Perintah & status verifikasi terakhir (24 Des 2026)

```bash
npm run dev          # http://localhost:3000/en/login (atau /id/login)
npm run build        # build produksi (wajib lulus sebelum deploy)
npm start            # jalankan build produksi di :3000
npm run check        # lint + typecheck + Vitest — 8 file / 45 test lulus
npm run e2e          # Playwright Chromium — 5 spec / 10 test lulus (±3,5 mnt; start dev server sendiri; port 3000 harus bebas)
npm run db:check     # Supabase dev — 22 + 47 + 97 + 7 = 173 cek lulus
npm run perf:check   # 2.000 task — 5/5 jalur median 279–412 ms (<500 ms) + pagination 50+50 ok
npm run seed:dev     # reset seed 5 user + Studio North (dev saja)
npm audit            # 0 vulnerability (production & dev)
```

- Playwright Chromium terpasang di `%LOCALAPPDATA%\ms-playwright` (`npx playwright install chromium` bila belum).
- `npm run e2e` default menjalankan `npm run dev` (butuh `.env.local` + service role untuk reset fixture via admin) karena alur undangan memakai tautan mode dev; set `E2E_BASE_URL` untuk menarget server lain.
- Build production terakhir sudah diverifikasi: header keamanan lengkap (CSP dengan origin Supabase nyata, HSTS, COOP, X-Frame-Options SAMEORIGIN, nosniff, Referrer-Policy, Permissions-Policy, X-DNS-Prefetch-Control), login dengan cookie Secure di localhost, realtime di bawah CSP tanpa error konsol, PWA/SW aktif + offline page EN/ID tampil saat server dimatikan, probe open-redirect `/%5Cevil.com/board` → 404.
- **Lighthouse tidak tersedia** di aplikasi desktop native OpenCode (`browser.lighthouse` unsupported); audit aksesibilitas dilakukan via skrip in-page (nama aksesibel, label, heading, id unik, landmark, kontras). Uji perangkat fisik/Safari iOS + screen reader belum dilakukan.

## 4. Yang masih harus dilakukan (urutan)

Ikuti runbook lengkap di [deployment.md](./deployment.md); ringkasnya:

1. **Supabase production** — buat project di akun pemilik (region dekat pengguna), minta `ref` + DB password; `link` + `db push` 6 migrasi (setelah persetujuan user); atur Auth Site URL + Redirect URLs + template email (confirm/recovery, callback `/auth/confirm` mendukung `?code=` dan `?token_hash=`); aktifkan daily backup/PITR; cek rate limit Auth; pastikan Realtime aktif.
2. **Resend + SMTP** — verifikasi domain pengirim, isi `RESEND_API_KEY` + `INVITE_EMAIL_FROM`; atur SMTP kustom (Resend SMTP) di Supabase Auth; uji email nyata: verifikasi signup, reset password, undangan/resend/revoke.
3. **Vercel + domain** — push repo ke GitHub (belum ada remote), import di Vercel, region dekat Supabase, env production: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `RESEND_API_KEY`, `INVITE_EMAIL_FROM`; deploy, pasang domain HTTPS, update Auth URLs + `NEXT_PUBLIC_APP_URL` bila domain berubah lalu redeploy (CSP dihitung saat build).
4. **CI GitHub** — workflow sudah ada di `.github/workflows/`; jalankan setelah push. Jika ingin `db:check`/`e2e` di CI, pakai project Supabase test khusus + secrets.
5. **Smoke test production** (daftar di `deployment.md` §7) + **UAT** (`docs/uat-checklist.md`, 26 skenario) termasuk install PWA Android Chrome/Safari iOS dan screen reader.
6. **Opsional/hardening lanjutan:** CSP nonce per-request (sekarang `script-src` masih `'unsafe-inline'` untuk inline bootstrap Next.js), rate limiting edge/WAF Vercel untuk login/signup/forgot/confirm/invite, uptime monitor, error tracking (mis. Sentry), Resend spend cap.

## 5. Keputusan & catatan teknis penting (jangan terulang)

- **Stack:** Next.js 16.5.3 (Turbopack, `src/proxy.ts` bukan middleware.ts) + React 19.3.1 + TS strict + Tailwind v4 (`@tailwindcss/turbopack`, token Editorial Desk di `src/app/globals.css`) + shadcn/ui (hanya Button) + next-intl 4.17.4 + lucide-react + zod 4 + `@supabase/ssr` 0.12.7 + `@supabase/supabase-js` 2.121 + Vitest 5.1 + Playwright 1.66 + sharp. `cacheComponents`/`partialPrefetching`/React Compiler off; SW tulisan tangan `public/sw.js` (bukan Serwist).
- **Next 16:** `params`/`searchParams` adalah Promise; `cookies()` async; `next dev` otomatis menambahkan blok aturan agen Next.js di `AGENTS.md` (biarkan).
- **Realtime (`src/components/realtime-sync.tsx`):** wajib `await supabase.auth.getSession()` lalu `await supabase.realtime.setAuth(token)` **sebelum** `channel(...).subscribe()`. Jika channel join sebelum token sesi terpasang, server mengotorisasi dengan anon key dan RLS membuang semua event tanpa error (gejala: channel `joined`, tidak ada event). Di Node test, tunggu ±1,5 dtk setelah `SUBSCRIBED` sebelum mutasi pertama. Event → debounce 250 ms → `router.refresh()` + CustomEvent `taskflow:realtime` (dipakai drawer untuk reload detail + banner "changed in another session"; echo simpan sendiri diabaikan ±2,5 dtk). Resync dipicu fokus/visible/online/pulih channel.
- **DB/RPC:** `update_task` memakai `assignee_id is not distinct from v_uid` (bug three-valued logic Tahap 5 diperbaiki di migrasi `...020001`). Non-owner yang menyentuh task Trash via RPC mendapat `NOT_FOUND` (bukan `FORBIDDEN`/`TASK_NOT_ACTIVE`); owner mendapat `TASK_NOT_ACTIVE`/`TASK_NOT_DELETED`. Semua mutasi lewat RPC `SECURITY DEFINER` + `SET search_path = ''`; tabel hanya `SELECT` via RLS. `remove_workspace_member` meng-unassign task aktif + Trash dan mencatat `assignee_changed`.
- **Realtime publikasi:** `20261223030000_realtime_tasks.sql` menambah `public.tasks` ke `supabase_realtime` + `replica identity full` (DELETE event membawa `workspace_id`); RLS `SELECT` tetap penyaring.
- **Bahasa:** URL berprefiks selalu sumber locale; `/` diarahkan `proxy.ts` ke cookie `NEXT_LOCALE` atau `en` (tanpa `Accept-Language`); `signInAction` membaca `profiles.locale`, menulis cookie, dan redirect ke `/{profileLocale}/board` kecuali ada deep link `next` (mis. undangan) yang mempertahankan locale-nya. Language switcher memperbarui URL + cookie + `syncLocaleAction` (`profiles.locale`).
- **Tanggal lokal:** cookie `tf_today` (ditulis `TodaySync`, max-age 1 jam, fallback UTC, diterima server hanya jika valid & ±2 hari dari UTC) dipakai untuk overdue/due today dan filter. Cookie non-auth ini hanya memengaruhi tampilan user sendiri.
- **Email undangan:** `src/lib/email/index.ts` — Resend REST bila `RESEND_API_KEY` + `INVITE_EMAIL_FROM` ada; tanpa itu di dev: log + `mode:"dev"` → dialog UI menampilkan tautan; di production throw `EMAIL_NOT_CONFIGURED` dan server action me-revoke undangan. `resendInvitationAction` selalu memakai email dari DB (bukan field form).
- **Keamanan Tahap 9:** `resolveOrigin` (`src/lib/origin.ts`) memprioritaskan `NEXT_PUBLIC_APP_URL`; cookie `Secure` di production (Supabase, `NEXT_LOCALE`, `tf_today` saat HTTPS; cookie Supabase `httpOnly:false` disengaja untuk Realtime); `safeNextPath`/`normalizeLocale` di guard; allow-list OTP `type` di `/auth/confirm`; sanitasi control-char nama & subjek email. CSP/HSTS hanya production dan **dihitung saat build** dari `NEXT_PUBLIC_SUPABASE_URL` → ubah env berarti rebuild/redeploy. CSP `script-src` masih `'unsafe-inline'` (inline bootstrap Next) — nonce CSP = hardening lanjutan.
- **PWA/SW (`taskflow-shell-v2`):** precache `/en/offline` + `/id/offline` + aset yang direferensikan; navigasi network-only (HTML halaman aplikasi/task tidak pernah di-cache); fallback offline per locale; cache-first aset `/_next/static/` & `/icons/`; non-GET & cross-origin diabaikan. SW didaftarkan hanya production (`ServiceWorkerRegister`); di dev SW lama dibersihkan. Naikkan `VERSION` bila perilaku cache berubah.
- **Playwright quirks:** Next route announcer punya `role="alert"` → gunakan `p[role="alert"]` atau `.filter({hasText})`; email anggota muncul 2× di DOM (mobile+desktop) → `.filter({ visible: true })`; board kosong menampilkan fresh empty state tanpa kolom (tes realtime memakai dialog "New task"); `npx playwright test` start dev server sendiri; `test-results/` & `playwright-report/` gitignored.
- **QA harness screenshot:** dulu memakai `public/_qa.html` sementara (iframe + scale) — sudah dihapus; buat ulang bila perlu screenshot multi-breakpoint via browser tool (Next prod meng-cache `public/` saat start, taruh file sebelum `npm start`).
- **Seed & cleanup:** skrip sementara `scripts/_tmp-*.mjs` selalu dihapus setelah dipakai. `db:check`/`perf:check`/`e2e` membuat & membersihkan user/workspace/task sendiri; `e2e` mereset baseline via `e2e/support.ts` (`resetBaseline`).
- **Catatan terbuka kecil (dari Tahap 4):** satu anomali historis saat akun dibuat lewat signup-dari-undangan lalu login ulang (password tidak cocok) — penyebab belum ditemukan; alur signup langsung & Playwright memakai user admin sementara. Layak diuji ulang manual saat UAT/email nyata.

## 6. Peta file penting

- **Halaman:** `src/app/[locale]/(auth)/{login,signup,check-email,forgot-password,reset-password}`, `src/app/[locale]/(app)/{board,my,list,tasks/[id],members,settings,trash}`, `src/app/[locale]/{onboarding,invite/[token],offline,not-found}`, `src/app/[locale]/auth/confirm/route.ts`, `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`, `src/app/manifest.ts`.
- **Komponen:** `src/components/layout/{app-shell,nav-icons}`, `src/components/tasks/{task-workspace-view,task-board,task-list-view,task-drawer,task-detail-client,task-create-dialog,task-modal,task-fields,task-badges}`, `src/components/trash/trash-client.tsx`, `src/components/members/members-client.tsx`, `src/components/settings/settings-client.tsx`, `src/components/auth/*`, `src/components/invite/accept-invitation-form.tsx`, `src/components/{language-switcher,today-sync,realtime-sync,service-worker-register,retry-button}.tsx`, `src/components/ui/button.tsx`.
- **Lib:** `src/lib/supabase/{server,proxy,browser}.ts`, `src/lib/auth/{context,guards,actions,next-path,form-state}.ts`, `src/lib/members/{actions,form-state}.ts`, `src/lib/settings/actions.ts`, `src/lib/tasks/{actions,errors,form-state,filters,queries,types,view}.ts`, `src/lib/validation/{auth,tasks}.ts`, `src/lib/{email,format,names,nav,origin,url,today,use-dialog-focus,utils}.ts`, `messages/{en,id}.json`.
- **DB:** `supabase/migrations/` (6 file di atas), `supabase/config.jsonc`.
- **Skrip & tes:** `scripts/{seed-dev,db-check,db-check-members,db-check-tasks,db-check-realtime,perf-check,generate-icons}.mjs`, `scripts/lib/env.mjs`; `tests/{messages,nav,tasks,task-filters,next-path,hardening,secrets,sw}.test.ts`; `e2e/{support.ts,auth.spec.ts,tasks.spec.ts,invite-members.spec.ts,realtime.spec.ts,responsive-i18n.spec.ts}` + `playwright.config.ts`.
- **Dokumen:** `docs/{PRD,permissions,data-model,architecture,roadmap,skill-plan,testing,deployment,uat-checklist}.md`, `docs/README.md`, `docs/design/*`, `docs/skill-evals/*`, `design/*` (kit, prototipe, frame capture).
- **Konfigurasi:** `next.config.ts` (header/CSP), `src/proxy.ts` (root locale redirect + refresh Supabase + next-intl), `tsconfig.json`, `eslint.config.mjs`, `vitest.config.mts`, `.github/workflows/`.

## 7. Cara cepat lanjut setelah sesi baru

1. Baca dokumen ini + `docs/deployment.md` (bagian yang sedang dikerjakan).
2. Minta kredensial yang relevan dari user; jangan pernah menempelkan nilai secret ke chat/log.
3. Untuk setiap perubahan hosted (Supabase production/Vercel/Resend): konfirmasi eksplisit user dulu, dry-run bila ada, catat di `docs/roadmap.md`/`deployment.md` setelah selesai.
4. Setelah perubahan kode: `npm run check`, `npm run build`, dan bila menyentuh DB/izin `npm run db:check`; bila menyentuh UI/alur `npm run e2e`; pastikan data dev dikembalikan ke baseline seed.
