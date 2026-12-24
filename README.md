# Taskflow

Aplikasi manajemen task untuk tim kecil (2–10 orang) dengan izin yang sederhana dan jelas: **Owner**, **Member**, dan assignee task. Responsif untuk mobile, tablet, dan desktop; bilingual **English (default)** dan **Bahasa Indonesia**.

Semua aturan izin ditegakkan di **server action + RPC Supabase `SECURITY DEFINER` + RLS**. Tabel aplikasi tidak menerima DML langsung dari client — UI yang menyembunyikan tombol bukan pengaman.

## Tampilan

**Board — desktop (English)**

![Board desktop](docs/screenshots/board-desktop.png)

**Board — tablet (English)** dan **Board — mobile (English)**

<p>
  <img src="docs/screenshots/board-tablet.png" alt="Board tablet" width="340" />
  <img src="docs/screenshots/board-mobile.png" alt="Board mobile" width="190" />
</p>

**Board — desktop (Bahasa Indonesia)**

![Board desktop Bahasa Indonesia](docs/screenshots/board-id-desktop.png)

## Daftar isi

- [Tentang proyek](#tentang-proyek)
- [Tampilan](#tampilan)
- [Fitur utama](#fitur-utama)
- [Peran & izin](#peran--izin)
- [Stack teknologi](#stack-teknologi)
- [Prasyarat](#prasyarat)
- [Setup cepat](#setup-cepat)
- [Environment variables](#environment-variables)
- [Database & migrasi](#database--migrasi)
- [Menjalankan aplikasi](#menjalankan-aplikasi)
- [Akun dev](#akun-dev)
- [Cara pakai aplikasi](#cara-pakai-aplikasi)
- [Email undangan](#email-undangan)
- [Scripts npm](#scripts-npm)
- [Testing & QA](#testing--qa)
- [Struktur proyek](#struktur-proyek)
- [PWA & offline](#pwa--offline)
- [Keamanan & production](#keamanan--production)
- [Deployment](#deployment)
- [Desain](#desain)
- [Troubleshooting](#troubleshooting)
- [Dokumentasi](#dokumentasi)
- [Lisensi](#lisensi)

## Tentang proyek

Taskflow membantu tim kecil mengelola task harian tanpa fitur berlebihan: papan 3 kolom (Todo / In progress / Done), daftar dengan filter/pencarian/sort, tugas pribadi, detail task dengan activity log, Trash khusus owner, undangan anggota lewat email, dan sinkronisasi realtime antar sesi.

Dokumen sumber kebenaran:

- Perilaku produk: [docs/PRD.md](docs/PRD.md)
- Izin & matriks akses: [docs/permissions.md](docs/permissions.md)
- Skema database & RPC: [docs/data-model.md](docs/data-model.md)
- Keputusan teknis: [docs/architecture.md](docs/architecture.md)
- Rencana & catatan implementasi: [docs/roadmap.md](docs/roadmap.md)

## Fitur utama

- **Auth lengkap:** signup + verifikasi email, login, logout, lupa/reset kata sandi, sesi Supabase via `@supabase/ssr`.
- **Workspace & onboarding:** satu akun satu workspace (MVP), buat workspace saat pertama masuk, owner bisa mengganti nama workspace.
- **Board / My tasks / List:** `/board` (3 kolom + drag & drop di desktop + quick add per kolom), `/my` (dibuat atau di-assign ke saya), `/list` (tabel + sort Due date / Priority / Recently updated / Newest first + Load more).
- **Filter & pencarian:** chip cepat (Assigned to me, Created by me, Overdue, Due today), filter Status, Priority, Assignee, pencarian judul/deskripsi (debounce), semua state tersimpan di URL.
- **Detail task:** halaman `/tasks/[id]` dan drawer/sheet dari board/list; edit sesuai izin, status picker, assignee, due date, prioritas, deskripsi, activity log, Move to Trash.
- **Trash (owner-only):** daftar task terhapus, **Restore**, **Delete permanently** dengan dialog konfirmasi; member diarahkan kembali ke `/board`.
- **Member & undangan (owner-only):** undang lewat email, resend (merotasi token), revoke, keluarkan anggota; member hanya melihat daftar tanpa email/aksi.
- **Realtime:** perubahan task dari sesi lain otomatis muncul (Supabase Realtime channel `public.tasks` per workspace, tetap disaring RLS), resync saat tab fokus/online, banner konflik di drawer.
- **Bilingual EN/ID:** semua teks UI punya kamus `en` + `id`; `/` diarahkan ke cookie `NEXT_LOCALE` atau `en`; preferensi bahasa profil disinkronkan ke cookie saat login.
- **PWA:** manifest + service worker; offline fallback per bahasa (`/en/offline`, `/id/offline`) tanpa pernah men-cache HTML halaman aplikasi/data task.
- **Aksesibilitas:** focus trap dialog/drawer/sheet, label & heading terstruktur, kontras teks WCAG AA, responsif mobile (<768px), tablet (768–1023px), desktop (≥1024px).

## Peran & izin

- **Owner** (tepat satu per workspace): semua yang bisa dilakukan member, ditambah melihat Trash/restore/hapus permanen, mengelola member & undangan, mengganti nama workspace, melihat email anggota.
- **Member:** boleh membuat task dan melihat semua task aktif. Edit hanya untuk owner, creator, atau assignee. Hapus ke Trash hanya owner atau creator. Assignee boleh mengedit task yang di-assign tapi **tidak boleh** menghapus atau mengganti assignee; member lain hanya read-only.

Matriks lengkap (PERM-01..40) ada di [docs/permissions.md](docs/permissions.md); traceability ke test ada di [docs/testing.md](docs/testing.md).

## Stack teknologi

| Lapisan | Teknologi |
|---|---|
| Framework | Next.js 16.5 (App Router, Turbopack, `src/proxy.ts`) + React 19 + TypeScript strict |
| UI | Tailwind CSS v4 + token Editorial Desk (`src/app/globals.css`), shadcn/ui (Button), lucide-react |
| i18n | next-intl 4 (routing `/en`, `/id`; cookie `NEXT_LOCALE`) |
| Validasi | Zod 4 di boundary server action/form |
| Backend | Supabase Cloud: Postgres + RLS + RPC `SECURITY DEFINER`, Auth, Realtime (`@supabase/ssr`, `@supabase/supabase-js`) |
| Email | Resend REST (production) atau dev-log + tautan di dialog (development) |
| PWA | Manifest Next.js + service worker tulisan tangan `public/sw.js` (`taskflow-shell-v2`) |
| Testing | Vitest 5 (unit), Playwright 1.66 Chromium (E2E), skrip `db-check` untuk RLS/RPC/realtime, `perf-check` |
| Deploy target | Vercel + Supabase Cloud + Resend |

## Prasyarat

- **Node.js 26+** dan **npm** (`engines` mewajibkan `>=26`).
- Project **Supabase Cloud**. Aplikasi tidak memakai Supabase lokal/Docker.
- Untuk migrasi: **Supabase CLI** via `npx supabase@latest` dan database password project.
- Untuk E2E lokal: Chromium Playwright (`npx playwright install chromium`).
- Git.

## Setup cepat

```bash
# 1. Install dependency
npm install

# 2. Salin environment dan isi nilainya (jangan pernah commit .env.local)
cp .env.example .env.local     # PowerShell: Copy-Item .env.example .env.local

# 3. Terapkan migrasi ke project Supabase
npx supabase@latest link --project-ref <PROJECT_REF>
npx supabase@latest db push --remote --skip-vault

# 4. (Opsional, dev saja) Seed 5 user + workspace "Studio North"
npm run seed:dev

# 5. Jalankan development server
npm run dev
```

Buka `http://localhost:3000` → diarahkan ke `/en/login` (atau `/id/login` untuk Bahasa Indonesia).

Detail tiap langkah:

1. **Supabase project:** buat project di dashboard Supabase (region dekat pengguna). Salin Project URL dan **publishable key** ke `.env.local`. Untuk skrip lokal/migrasi, isi juga `SUPABASE_DB_PASSWORD` dan `SUPABASE_SERVICE_ROLE_KEY` (service role **hanya** untuk skrip admin, tidak pernah dipakai runtime aplikasi).
2. **Migrasi:** 6 file SQL di `supabase/migrations/` harus diterapkan berurutan (lihat [Database & migrasi](#database--migrasi)).
3. **Auth URL (wajib untuk email/verify/reset):** di Supabase Dashboard → Authentication → URL Configuration:
   - Site URL: `http://localhost:3000` (dev) / `https://<domain>` (production)
   - Redirect URLs: `http://localhost:3000/**` (dev), `https://<domain>/**` (production)
   - Template email mengarah ke callback `/{en|id}/auth/confirm` (mendukung `?code=` PKCE maupun `?token_hash=`); contoh konfigurasi production ada di [docs/deployment.md](docs/deployment.md) §3.
4. **Realtime:** migrasi terakhir menambahkan `public.tasks` ke publikasi `supabase_realtime` dengan `replica identity full`; pastikan Realtime aktif di project.

## Environment variables

Salin [.env.example](.env.example) ke `.env.local`:

| Variabel | Terlihat di browser? | Wajib | Keterangan |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Ya | Production: ya; dev: `http://localhost:3000` | Origin kanonik untuk tautan verifikasi/reset/undangan dan CSP. Di production wajib diisi. |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | Ya | URL project Supabase, mis. `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Ya | Ya | Publishable key (`sb_publishable_…`); aman karena dilindungi RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **Tidak** — hanya skrip lokal | Opsional (seed/admin script) | Hanya dibaca `scripts/*` dan `e2e/*`; dilarang di `src/` (dijaga `tests/secrets.test.ts`) dan dilarang di Vercel runtime |
| `SUPABASE_DB_PASSWORD` | **Tidak** — hanya lokal | Untuk `supabase link` / `db push` | Jangan disimpan di runtime production |
| `RESEND_API_KEY` | **Tidak** — server | Ya di production (untuk email undangan) | API key Resend; tanpa ini di dev undangan memakai mode log + tautan di dialog |
| `INVITE_EMAIL_FROM` | **Tidak** — server | Ya di production | Pengirim terverifikasi Resend, mis. `Taskflow <invites@domain>` |

> **Aturan rahasia:** service role key, database password, dan secret lain tidak boleh pernah masuk `NEXT_PUBLIC_*`, kode client, atau repo. `.env*` sudah di-ignore kecuali `.env.example`.

## Database & migrasi

Skema dibuat oleh 6 migrasi berurutan di `supabase/migrations/`:

1. `20261223000001_identity_workspace_foundation.sql` — `profiles`, `workspaces`, `workspace_members`, RLS SELECT-only, trigger profil, RPC `create_workspace`, `update_workspace`, `update_my_profile`.
2. `20261223010000_invitations_members.sql` — `workspace_invitations` + RPC undangan/member.
3. `20261223010001_invitation_function_fixes.sql` — perbaikan fungsi undangan.
4. `20261223020000_tasks_activity.sql` — enum status/priority/activity, `tasks`, `task_activities`, RPC `create_task`, `update_task`, `delete_task`, `restore_task`, `permanently_delete_task`, `list_task_activities`, `remove_workspace_member` (unassign task aktif + Trash).
5. `20261223020001_task_function_fixes.sql` — perbaikan three-valued logic di `update_task` (`assignee_id is not distinct from v_uid`).
6. `20261223030000_realtime_tasks.sql` — `replica identity full` + publikasi `public.tasks` ke `supabase_realtime`.

Menerapkan migrasi ke project hosted:

```bash
npx supabase@latest link --project-ref <PROJECT_REF>
npx supabase@latest db push --remote --skip-vault --dry-run   # cek dulu
npx supabase@latest db push --remote --skip-vault
```

- CLI membutuhkan konfirmasi (`--yes` untuk mode non-interaktif/agent) dan database password (`SUPABASE_DB_PASSWORD`).
- **Jangan pernah menjalankan `seed:dev`, `db:check`, `perf:check`, atau `e2e` ke project production** — skrip tersebut membuat/menghapus data uji. Gunakan project Supabase terpisah untuk development/verifikasi.

## Menjalankan aplikasi

```bash
npm run dev          # development server (Turbopack) → http://localhost:3000
npm run build        # build production
npm start            # jalankan hasil build production di :3000
npm run check        # lint + typecheck + unit test (Vitest)
npm run e2e          # Playwright E2E (menjalankan dev server sendiri di :3000)
npm run db:check     # cek RLS, izin, RPC & realtime terhadap Supabase dev
npm run perf:check   # uji performa & pagination pada 2.000 task (workspace sementara)
npm run seed:dev     # seed 5 user dev + workspace "Studio North"
npm run icons        # regenerasi ikon PWA & favicon dari brand mark (sharp)
```

Catatan:

- `npm run dev` butuh `.env.local` berisi URL + publishable key Supabase.
- Mode `npm run dev` meng-compile route saat pertama dibuka dan menjalankan HMR — untuk navigasi yang terasa cepat, gunakan build production lokal (`npm run build && npm start`).
- `npm run e2e` menjalankan `npm run dev` otomatis; **port 3000 harus bebas**. Set `E2E_BASE_URL` bila ingin menarget server yang sudah berjalan. E2E mereset data dev ke baseline lewat service role (dev saja).
- Build production membutuhkan `NEXT_PUBLIC_APP_URL` dan variabel Supabase; CSP dihitung saat build dari `NEXT_PUBLIC_SUPABASE_URL`, jadi ubah env berarti rebuild/redeploy.

## Akun dev

Hasil `npm run seed:dev` (hanya untuk project dev):

| Email | Peran | Password |
|---|---|---|
| `raka@taskflow.dev` | Owner workspace "Studio North" | `taskflow-dev-123` |
| `maya@taskflow.dev` | Member | `taskflow-dev-123` |
| `dimas@taskflow.dev` | Member | `taskflow-dev-123` |
| `sari@taskflow.dev` | Member | `taskflow-dev-123` |
| `theo@taskflow.dev` | Member | `taskflow-dev-123` |

Seed bersifat idempotent: membuat user/workspace/membership yang belum ada tanpa menghapus data yang sudah ada.

## Cara pakai aplikasi

### Alur awal

1. Buka `/` → diarahkan ke `/en` atau `/id` sesuai cookie `NEXT_LOCALE` (default English). Ganti bahasa lewat switcher di halaman auth/app; di app preferensi disimpan ke `profiles.locale`.
2. **Sign up** di `/signup` → cek email → klik tautan verifikasi → callback `/auth/confirm` → membuat workspace di `/onboarding` (nama workspace) → masuk ke board kosong.
3. **Sign in** di `/login` (atau `raka@taskflow.dev` untuk akun owner seed) → diarahkan ke `/board` (atau deep link `next` bila ada, mis. tautan undangan).
4. **Lupa password** di `/forgot-password` → email reset → `/reset-password`.

### Halaman setelah masuk

| Rute | Fungsi |
|---|---|
| `/{en\|id}/board` | Papan 3 kolom (Todo, In progress, Done). Drag & drop antar kolom di desktop, tombol `+` per kolom untuk quick add, Load more per 50, tombol New task (dialog di desktop / sheet di mobile). |
| `/{en\|id}/my` | Board dengan scope **My tasks** (task yang saya buat atau di-assign ke saya). |
| `/{en\|id}/list` | Daftar task + sort (Due date, Priority, Recently updated, Newest first) + Load more. |
| `/{en\|id}/tasks/[id]` | Detail task: edit sesuai izin, activity log, Move to Trash (bila boleh). Dari board/list detail dibuka sebagai drawer/sheet. |
| `/{en\|id}/members` | Owner: daftar anggota + email, undang anggota, resend/revoke undangan, keluarkan anggota. Member: hanya lihat daftar tanpa email/aksi. |
| `/{en\|id}/settings` | Profil (nama), ganti bahasa, owner: ganti nama workspace. |
| `/{en\|id}/trash` | Owner-only: task terhapus, Restore, Delete permanently (dengan konfirmasi). Member diarahkan ke `/board`. |
| `/{en\|id}/invite/[token]` | Halaman undangan: preview workspace, terima/tolak; pengguna baru diarahkan signup yang mempertahankan `next` undangan. |

### Toolbar & filter (board/list/my)

- Scope: **All tasks** / **My tasks**.
- Chip cepat: Assigned to me, Created by me, Overdue, Due today.
- **Filters:** popover di ≥768px / bottom sheet di mobile — Status, Priority, Assignee (termasuk Unassigned / Anyone), Clear all, hitungan "n of m active tasks match".
- **Pencarian:** debounce 350 ms pada judul + deskripsi (case-insensitive).
- Semua filter tersimpan di URL (`q`, `quick`, `priority`, `status`, `assignee`, `sort`, `page`) sehingga bisa di-refresh/di-share.
- "Today" untuk overdue/due today mengikuti tanggal lokal browser (cookie `tf_today`, fallback UTC).

### Realtime & konflik

- Buka aplikasi di dua browser/device dengan akun berbeda dalam workspace yang sama. Tambah/edit/hapus task di satu sesi → board/list/Trash di sesi lain ter-refresh otomatis.
- Jika drawer sedang terbuka dan task berubah dari sesi lain, drawer memuat ulang data terbaru dan menampilkan banner "This task changed in another session — showing the latest version."
- Sinkronisasi ulang terjadi saat tab kembali fokus/visible, koneksi `online`, atau channel realtime pulih.

### Trash & restore

- Hapus task → Move to Trash (owner atau creator; assignee tidak bisa menghapus).
- Owner membuka `/trash` → **Restore** mengembalikan task ke aktif (tercatat di activity) atau **Delete permanently** menghapus permanen beserta activity-nya.
- Member tidak melihat menu Trash dan tidak bisa mengakses rute `/trash`.

### Undangan anggota

1. Owner membuka `/members` → **Invite member** → isi email → kirim.
2. Development tanpa Resend: tautan undangan dicatat di log server dan ditampilkan di dialog (dengan tombol salin). Production tanpa Resend: aksi gagal `email_not_configured` dan undangan di-revoke.
3. Penerima membuka `/invite/<token>` → login/signup → **Accept**. Token berlaku 7 hari (DB cap 30 hari); resend merotasi token (tautan lama mati); revoke menutup tautan.
4. Owner bisa **Remove member**: task aktif/Trash yang di-assign ke member tersebut di-unassign dan dicatat di activity.
5. Guard abuse: maksimum **20 undangan pending** per workspace dan cooldown **60 detik** antar resend undangan yang sama; sisanya ditolak dengan pesan jelas sebelum email dikirim.

## Email undangan

- **Production:** isi `RESEND_API_KEY` + `INVITE_EMAIL_FROM` (domain terverifikasi Resend). Email undangan dikirim lewat Resend REST dan berbahasa Inggris (sesuai I18N-04). Konfigurasikan juga SMTP kustom Resend di Supabase Auth untuk email verifikasi/reset.
- **Development:** tanpa dua variabel tersebut, aplikasi mencatat tautan undangan ke log server dan menampilkannya di dialog undangan — tidak ada email sungguhan yang dikirim.
- **Production tanpa Resend:** server action me-revoke undangan dan mengembalikan error `email_not_configured` (tidak pernah menampilkan tautan dev di production).

## Scripts npm

| Script | Fungsi |
|---|---|
| `npm run dev` | Next.js dev server (Turbopack) |
| `npm run build` | Build production |
| `npm start` | Jalankan build production |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest unit test |
| `npm run check` | `lint` + `typecheck` + `test` |
| `npm run e2e` | Playwright E2E (Chromium) |
| `npm run db:check` | Cek RLS/RPC dasar, member/undangan, task/izin, dan realtime terhadap project Supabase dev |
| `npm run perf:check` | Uji performa query + pagination pada 2.000 task |
| `npm run seed:dev` | Seed user/workspace dev (butuh `SUPABASE_SERVICE_ROLE_KEY`) |
| `npm run icons` | Regenerasi ikon PWA & favicon |

Skrip desain:

```bash
node design/server.mjs design 4173     # lalu buka http://localhost:4173/prototype.html
node design/build.mjs                  # regenerasi 47 frame HTML + manifest di design/dist/
```

## Testing & QA

```bash
npm run check        # lint + typecheck + unit test (Vitest)
npm run build        # verifikasi build production
npm run db:check     # cek RLS/RPC/izin/realtime (project Supabase dev)
npm run e2e          # E2E Playwright (port 3000 harus bebas)
npm run perf:check   # uji performa query & pagination
npm audit            # cek vulnerability dependency
```

- Unit test mencakup kamus i18n, navigasi, logika task & filter, safe redirect, guardrail rahasia/XSS, hardening, dan service worker (`tests/*.test.ts`).
- E2E mencakup auth/route guard, task CRUD/filter/search/sort/drag & drop, Trash, undangan & member, realtime dua sesi, responsive & i18n (`e2e/*.spec.ts`).
- `db:check` memakai service role dari `.env.local` dan **hanya boleh dijalankan ke project dev**.
- Matriks traceability izin PERM-01..40, daftar E2E, hasil perf, dan catatan review keamanan ada di [docs/testing.md](docs/testing.md).
- Checklist UAT 26 skenario (termasuk install PWA di perangkat fisik, Safari iOS, screen reader) ada di [docs/uat-checklist.md](docs/uat-checklist.md).
- E2E opsional di CI: set repository variable `RUN_E2E=true` dan secrets `E2E_SUPABASE_URL`, `E2E_SUPABASE_PUBLISHABLE_KEY`, `E2E_SUPABASE_SERVICE_ROLE_KEY` (project Supabase test terpisah; suite mereset data).

## Struktur proyek

```text
taskflow/
├─ src/
│  ├─ app/[locale]/            # halaman: (auth), (app) board/my/list/tasks/members/settings/trash,
│  │                           # onboarding, invite/[token], offline, auth/confirm, layout, manifest
│  ├─ components/
│  │  ├─ auth/ invite/ members/ settings/ trash/ tasks/ layout/ ui/
│  │  ├─ realtime-sync.tsx today-sync.tsx language-switcher.tsx service-worker-register.tsx
│  ├─ lib/
│  │  ├─ auth/ supabase/ email/ members/ settings/ tasks/ validation/
│  │  ├─ origin.ts url.ts nav.ts format.ts names.ts today.ts use-dialog-focus.ts utils.ts
│  ├─ i18n/                    # routing, request, navigation next-intl
│  ├─ assets/fonts/            # font Editorial Desk (Fraunces, Geist, Geist Mono)
│  ├─ proxy.ts                 # root locale redirect, refresh sesi Supabase, next-intl
│  └─ app/globals.css          # token Editorial Desk
├─ messages/{en,id}.json       # kamus UI
├─ supabase/migrations/        # 6 migrasi SQL (fondasi → invitations → tasks → realtime)
├─ scripts/                    # seed-dev, db-check*, perf-check, generate-icons, lib/env
├─ tests/                      # Vitest unit test
├─ e2e/                        # Playwright spec + support.ts
├─ public/                     # sw.js, icons PWA
├─ design/                     # kit Editorial Desk, generator 47 frame, prototipe (docs/design/)
├─ docs/                       # PRD, permissions, data-model, architecture, roadmap, testing,
│                              # deployment, uat-checklist, design, skill-plan
├─ .github/workflows/ci.yml    # CI: npm ci + lint + typecheck + test + build
├─ next.config.ts              # header keamanan/CSP production, header SW
├─ playwright.config.ts        # konfigurasi E2E
└─ .env.example                # contoh environment (tanpa secret)
```

## PWA & offline

- Service worker `public/sw.js` (`taskflow-shell-v2`) hanya di-register di build production.
- Yang di-cache: aset statis (`/_next/static/`, `/icons/`) dan halaman offline `/en/offline` + `/id/offline` beserta aset yang direferensikan.
- Navigasi HTML halaman aplikasi dan data task **tidak pernah** disimpan di cache; saat offline navigasi menampilkan halaman offline sesuai bahasa.
- SW didaftarkan oleh `ServiceWorkerRegister`; di mode dev, SW lama dibersihkan.
- Manifest (`src/app/manifest.ts`) menyertakan nama, ikon 192/512/maskable, `lang`, `dir`, `categories`, theme-color, dan `display: standalone`.

## Keamanan & production

- **Otorisasi:** semua mutasi lewat server action → RPC `SECURITY DEFINER` + `SET search_path = ''` dengan pengecekan role/ownership di database; RLS tabel hanya `SELECT`. Error terpetakan ke pesan i18n.
- **Header production** (dikirim `next.config.ts` hanya saat production):
  - `Content-Security-Policy`: `default-src 'self'`; `connect-src 'self'` + origin app + Supabase `https/wss`; `object-src 'none'`; `frame-ancestors 'self'`; `base-uri 'self'`; `form-action 'self'`.
  - `Strict-Transport-Security` (`max-age=63072000; includeSubDomains`), `X-Frame-Options: SAMEORIGIN`, `Cross-Origin-Opener-Policy: same-origin`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-DNS-Prefetch-Control: off`.
  - CSP `script-src`/`style-src` masih memakai `'unsafe-inline'` (kebutuhan inline bootstrap Next.js + style attributes); nonce CSP adalah hardening lanjutan yang didokumentasikan di [docs/testing.md](docs/testing.md).
- **Cookie:** cookie sesi Supabase, `NEXT_LOCALE`, dan `tf_today` bertanda `Secure` saat production (cookie Supabase `httpOnly: false` disengaja agar Realtime browser bisa membaca sesi).
- **Origin kanonik:** `resolveOrigin` memprioritaskan `NEXT_PUBLIC_APP_URL` untuk tautan verifikasi/reset/undangan; redirect `next` divalidasi agar tidak bisa open redirect.
- **Validasi:** semua input divalidasi Zod; `type` OTP di `/auth/confirm` memakai allow-list; nama & subjek email disanitasi dari control character.
- **Rahasia:** `SUPABASE_SERVICE_ROLE_KEY` tidak dirujuk di `src/` (dijaga test); tidak ada teks hardcoded di UI (semua lewat kamus en/id).
- **Production checklist:** `NEXT_PUBLIC_APP_URL` wajib diisi; `RESEND_API_KEY` + `INVITE_EMAIL_FROM` wajib untuk undangan; `SUPABASE_SERVICE_ROLE_KEY`/`SUPABASE_DB_PASSWORD` **jangan** masuk Vercel runtime; CSP dihitung saat build sehingga perubahan env butuh redeploy.

## Deployment

Target: **Vercel** (aplikasi Next.js) + **Supabase Cloud** (project production terpisah dari dev) + **Resend** + domain HTTPS.

Ringkasan langkah (runbook lengkap di [docs/deployment.md](docs/deployment.md)):

1. Buat project Supabase production → backup → terapkan 6 migrasi → atur Auth Site URL/Redirect URLs/template email → SMTP kustom Resend → aktifkan daily backup/PITR → cek rate limit & Realtime.
2. Verifikasi domain & API key Resend; isi `RESEND_API_KEY` dan `INVITE_EMAIL_FROM`.
3. Push repo ke GitHub → import di Vercel → isi env production (`NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `RESEND_API_KEY`, `INVITE_EMAIL_FROM`) → deploy → pasang domain HTTPS → update Auth URLs/`NEXT_PUBLIC_APP_URL` bila domain berubah → redeploy.
4. Jalankan smoke test production (`docs/deployment.md` §7): header keamanan, redirect `/` & guard, signup + email nyata, undangan nyata, realtime, PWA/offline, ganti bahasa, log bersih.
5. Jalankan UAT ([docs/uat-checklist.md](docs/uat-checklist.md)) dengan pengguna & perangkat nyata.

**Rollback:** aplikasi via Vercel Instant Rollback; database utamakan forward-fix lewat migrasi baru, atau restore backup/PITR ke project baru lalu arahkan env. Backup/restore dan monitoring dibahas di [docs/deployment.md](docs/deployment.md) §8–§9.

## Desain

Sistem desain **Editorial Desk** — lihat handoff di [docs/design/README.md](docs/design/README.md):

- Token warna/tipografi/spacing: [docs/design/tokens.md](docs/design/tokens.md), sumber CSS `design/kit/tokens.css` (disalin ke `src/app/globals.css`).
- Peta komponen → shadcn/ui: [docs/design/components.md](docs/design/components.md).
- Inventaris layar & frame Figma: [docs/design/screens.md](docs/design/screens.md), [docs/design/figma-map.md](docs/design/figma-map.md).
- Prototipe klik-tembus: `node design/server.mjs design 4173` → `http://localhost:4173/prototype.html`.
- Galeri 47 frame statis: `http://localhost:4173/dist/index.html`.

## Troubleshooting

| Masalah | Penyebab & solusi |
|---|---|
| `Missing NEXT_PUBLIC_SUPABASE_URL` / halaman error saat start | `.env.local` belum dibuat/terisi. Salin `.env.example` dan isi URL + publishable key. |
| `npm run e2e` gagal start | Port 3000 sedang dipakai. Matikan `npm run dev`/`npm start` lain atau set `E2E_BASE_URL`. |
| Playwright error "Executable doesn't exist" | Jalankan `npx playwright install chromium`. |
| Undangan tidak mengirim email di dev | Normal: tanpa `RESEND_API_KEY` + `INVITE_EMAIL_FROM`, tautan ditampilkan di dialog dan log server (mode dev). |
| Signup/verifikasi email tidak masuk | SMTP default Supabase dibatasi (±2 email/jam); atur SMTP kustom (Resend) di Supabase Auth. Cek juga Auth URLs/Redirect URLs. |
| Realtime tidak muncul antar sesi | Pastikan migrasi realtime sudah diterapkan (`public.tasks` di publikasi `supabase_realtime`), Realtime aktif, dan kedua sesi berada di workspace yang sama. |
| `email_not_configured` saat undang | Mode production tanpa `RESEND_API_KEY`/`INVITE_EMAIL_FROM`; undangan otomatis di-revoke. Isi env lalu redeploy. |
| `db:check`/`seed:dev` gagal | Butuh `SUPABASE_SERVICE_ROLE_KEY` (dan untuk migrasi `SUPABASE_DB_PASSWORD`) di `.env.local`; jalankan hanya ke project dev. |
| Build production CSP salah origin | CSP dihitung saat build dari `NEXT_PUBLIC_SUPABASE_URL`; perbaiki env lalu build/redeploy ulang. |
| `supabase link`/`db push` minta login | Jalankan `npx supabase@latest login` atau gunakan `SUPABASE_ACCESS_TOKEN`; jangan bagikan token/password ke chat/log. |

## Dokumentasi

Mulai dari [docs/README.md](docs/README.md):

- [PRD](docs/PRD.md) · [Permissions & access control](docs/permissions.md) · [Data model](docs/data-model.md)
- [Architecture](docs/architecture.md) · [Roadmap](docs/roadmap.md) · [Skill research & efficiency plan](docs/skill-plan.md)
- [Testing & QA](docs/testing.md) · [Deployment, backup & monitoring](docs/deployment.md) · [UAT checklist](docs/uat-checklist.md)
- [Design handoff](docs/design/README.md) · [Agent guide](AGENTS.md)

## Lisensi

MIT — lihat [LICENSE](LICENSE).
