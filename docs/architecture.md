# Architecture — Taskflow

| | |
|---|---|
| Versi | 1.0 |
| Status | Baseline arsitektur MVP |
| Dokumen terkait | [PRD.md](./PRD.md) · [permissions.md](./permissions.md) · [data-model.md](./data-model.md) · [roadmap.md](./roadmap.md) |

## 1. Prinsip

1. **Database adalah penentu izin terakhir.** UI, server action, dan RPC saling melindungi; client tidak pernah dipercaya.
2. **Server-first, sesedikit mungkin state di client.** Next.js Server Components untuk baca data, Server Actions untuk mutasi, Supabase Realtime hanya untuk sinkronisasi.
3. **Mobile-first, tiga breakpoint.** Desain dan implementasi dimulai dari mobile, lalu diperluas ke tablet dan desktop sesuai Figma.
4. **Bilingual-first.** Tidak ada teks UI hardcoded; semua lewat `next-intl`.
5. **Sederhana dan konservatif.** Tidak ada abstraction, library, atau layanan yang belum dibutuhkan MVP. Keputusan teknis besar dicatat sebagai ADR di Bagian 13.
6. **Just-in-time skill research.** Skill/tool baru diriset saat tahapnya dimulai, tidak dipasang massal di awal (lihat [skill-plan.md](./skill-plan.md)).

## 2. Stack dan Tooling

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js (App Router) + React + TypeScript strict | Server Components/Actions, routing mulus, ekosistem besar, mudah di-deploy |
| Styling | Tailwind CSS + shadcn/ui + CSS variables untuk design token | Cepat, aksesibel, mudah dipetakan ke token Figma |
| Backend | Supabase Cloud: PostgreSQL, Auth, Realtime, RLS | Auth siap pakai, database relasional dengan RLS, realtime bawaan, satu platform untuk web & mobile nanti |
| Session | `@supabase/ssr` (cookie-based) | Pola resmi Supabase untuk Next.js App Router |
| i18n | `next-intl` | Routing locale, server & client component, message catalog |
| Validasi | Zod | Skema input konsisten di client dan server action |
| Ikon & notifikasi | `lucide-react`, `sonner` | Konsisten dengan shadcn/ui |
| Drag & drop | `@dnd-kit` | Aksesibel, mendukung mouse/touch/keyboard |
| Email undangan | Resend (adapter `EmailSender`) + SMTP kustom untuk email auth Supabase | Kontrol template undangan; email auth tetap andal di production |
| Testing | Vitest (unit), Playwright (E2E + viewport + realtime), skrip SQL/RPC untuk test izin | Menguji aturan izin di database, bukan hanya UI |
| Package manager | npm (Node 26.8.1 / npm 12.0.2 tersedia di mesin saat ini) | Tidak perlu instalasi tambahan; pnpm tidak tersedia |
| Hosting | Vercel + Supabase Cloud | Preview deploy, HTTPS, region dekat pengguna |

Catatan lingkungan saat ini: Docker, Supabase CLI, dan pnpm belum terpasang. Supabase lokal tidak dipakai; development memakai **project Supabase Cloud khusus development**. Supabase CLI dapat dijalankan lewat `npx supabase` untuk migrasi ke project hosted (tidak memerlukan Docker untuk `db push`).

Versi terpasang pada scaffold Tahap 2: Next.js **16.5.3** (Turbopack; `src/proxy.ts` menggantikan `middleware.ts`), React 19.3.1, Tailwind CSS 4.3.x lewat loader `@tailwindcss/turbopack`, next-intl 4.17.4, lucide-react, shadcn/ui (`Button` + CVA + Radix Slot), Vitest 5. `cacheComponents`, `partialPrefetching`, dan React Compiler bawaan template tidak diaktifkan agar perilaku caching/dinamis tetap sederhana dan dapat diprediksi.

## 3. Gambaran Komponen

```mermaid
flowchart LR
    U[Browser / PWA<br/>Desktop · Tablet · Mobile] -->|HTTPS| N[Next.js di Vercel<br/>Server Components · Server Actions · next-intl]
    U -->|WSS Realtime| S[(Supabase<br/>Postgres + Auth + Realtime + RLS)]
    N -->|SQL / RPC via @supabase/ssr| S
    N -->|Kirim email undangan| R[Resend]
    U -->|Auth: verifikasi, reset, undangan| A[Supabase Auth]
    A --> S
    R -->|Tautan undangan| U
```

- Browser hanya memakai `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable key, pengganti anon key; key baru dari Supabase).
- Server action memegang `RESEND_API_KEY` dan (bila diperlukan untuk skrip) `SUPABASE_SERVICE_ROLE_KEY`; service role tidak pernah dikirim ke client.
- Mutasi data selalu melewati RPC database; browser tidak melakukan `insert/update/delete` langsung ke tabel.

## 4. Struktur Folder (usulan)

```text
src/
  app/
    [locale]/
      (auth)/login, signup, forgot-password, reset-password
      (onboarding)/onboarding
      (app)/tasks, trash, members, settings, profile
      invite/[token]/page.tsx
    auth/confirm/route.ts          # verifikasi email / callback Supabase
    manifest.ts                    # PWA manifest
    layout.tsx, globals.css
  components/
    ui/                            # komponen shadcn/ui
    layout/                        # sidebar, bottom nav, top bar
    tasks/                         # board, list, task card, task detail, quick add, filters
    members/                       # member list, invite dialog
    trash/                         # trash list, confirm dialogs
  i18n/                            # routing, request config, navigation helpers
  lib/
    supabase/                      # server.ts, client.ts, proxy/middleware helper
    auth/                          # requireUser, requireWorkspace, guards
    email/                         # EmailSender + adapter Resend/dev
    validation/                    # skema Zod
    tasks/                         # tipe view model, sorting, label helpers
messages/
  en.json, id.json                 # katalog terjemahan next-intl
supabase/
  migrations/                      # SQL versioned
  tests/                           # skrip test izin/RPC (bukan di production)
tests/
  e2e/                             # Playwright
docs/
```

Nama file final dapat menyesuaikan versi stabil Next.js saat implementasi; batas modul di atas yang dijaga.

**Struktur aktual (Tahap 2–7)** (sudah ada di repo): `src/proxy.ts` (next-intl + refresh cookie Supabase), `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx` (redirect sesuai sesi), `src/app/[locale]/(auth)/{login,signup,check-email,forgot-password,reset-password}/page.tsx`, `src/app/[locale]/onboarding/page.tsx`, `src/app/[locale]/invite/[token]/page.tsx` (halaman undangan), `src/app/[locale]/auth/confirm/route.ts` (callback PKCE `?code=` & `?token_hash=`), `src/app/[locale]/(app)/{board,my,list}/page.tsx` (board/My tasks/list views), `src/app/[locale]/(app)/tasks/[id]/page.tsx` (halaman detail langsung), `src/app/[locale]/(app)/{members,settings,trash}/page.tsx` (halaman nyata; `/trash` owner-only), `src/app/[locale]/offline/page.tsx`, `src/app/[locale]/not-found.tsx`, `src/app/[locale]/[...rest]/page.tsx`, `src/app/manifest.ts`, `src/components/ui/button.tsx`, `src/components/layout/{app-shell,nav-icons}.*`, `src/components/auth/*`, `src/components/members/members-client.tsx`, `src/components/settings/settings-client.tsx`, `src/components/invite/accept-invitation-form.tsx`, `src/components/trash/trash-client.tsx`, `src/components/tasks/{task-badges,task-fields,task-modal,task-create-dialog,task-board,task-list-view,task-workspace-view,task-drawer,task-detail-client}.tsx`, `src/components/{language-switcher,today-sync,realtime-sync,service-worker-register,retry-button}.tsx`, `src/i18n/*`, `src/lib/supabase/{server,proxy,browser}.ts`, `src/lib/auth/{context,guards,actions,next-path,form-state}.ts`, `src/lib/members/{actions,form-state}.ts`, `src/lib/settings/actions.ts`, `src/lib/tasks/{actions,errors,form-state,filters,queries,types,view}.ts`, `src/lib/today.ts` (cookie tanggal lokal), `src/lib/email/index.ts` (Resend / dev-log), `src/lib/{utils,nav,url,names,format}.ts`, `src/lib/validation/{auth,tasks}.ts`, `messages/{en,id}.json`, `public/{sw.js,icons/*}`, `scripts/{generate-icons,seed-dev,db-check,db-check-members,db-check-tasks,db-check-realtime,perf-check}.mjs`, `tests/*.test.ts`, `e2e/*.spec.ts` + `playwright.config.ts`, `supabase/migrations/`. Semua seksi di dalam shell sudah berupa halaman nyata (tidak ada placeholder; `app-section.tsx` & namespace `placeholders` sudah dihapus).

## 5. Autentikasi dan Alur Workspace

### 5.1 Auth

- Email + password melalui Supabase Auth; verifikasi email aktif; reset password lewat email.
- Password minimal mengikuti kebijakan Supabase yang dikonfigurasi (minimal 8 karakter).
- Session disimpan di cookie oleh `@supabase/ssr`; server memverifikasi sesi dengan `auth.getClaims()` (verifikasi tanda tangan JWT secara lokal untuk signing key asimetris — proyek Supabase baru memakai ES256 — dan fallback ke Auth server untuk kunci simetris HS256), bukan hanya `getSession()`. Ini menghilangkan dua round-trip jaringan ke Auth per navigasi (proxy + server component) dibanding `auth.getUser()`; `getUser()` tetap dipakai di server action yang butuh objek user terkini (`updateUser`, logout, resend verifikasi).
- Konteks sesi (`src/lib/auth/context.ts`) mengambil profil + membership + workspace + jumlah member dalam satu batch paralel (`workspaces(id, name, workspace_members(count))`), di-cache per request dengan React `cache()`. Setiap halaman app (`board`, `my`, `list`, `members`, `settings`, `trash`, `tasks/[id]`) punya `loading.tsx` yang memakai skeleton `AppLoading` — fallback di-prefetch sehingga perpindahan halaman langsung menampilkan kerangka UI sambil data server dimuat.
- Route terproteksi: request tanpa user diarahkan ke halaman login sesuai locale. Route auth/undangan tetap dapat diakses tanpa sesi.
- Logout menghapus cookie sesi dan mengarahkan ke halaman login.

### 5.2 Onboarding dan bootstrap

1. Sign up → verifikasi email → callback membuat sesi.
2. Server membaca keanggotaan user. Jika belum ada → arahkan ke `/onboarding` untuk membuat workspace.
3. `create_workspace` membuat workspace + membership owner secara atomik; user diarahkan ke halaman task.
4. Jika user sudah punya workspace → langsung ke aplikasi.
5. Undangan yang diterima membuat membership; user langsung masuk ke workspace tersebut.

### 5.3 Undangan

1. Owner mengisi email di dialog undangan → server action memvalidasi sesi + role owner + email.
2. Server action membuat token acak 32 byte (base64url), menghitung SHA-256, memanggil RPC `create_invitation`, lalu mengirim email via `EmailSender`.
3. Jika pengiriman email gagal, server action memanggil `revoke_invitation` dan mengembalikan error; owner dapat mencoba lagi.
4. Tautan undangan: `${NEXT_PUBLIC_APP_URL}/{locale}/invite/{token}`; halaman preview memanggil `get_invitation_preview(token)`.
5. Invitee login/daftar dengan email yang diundang. Setelah punya sesi, tombol terima memanggil `accept_invitation(token)`.
6. Bila invitee belum punya akun: daftar dengan email tersebut → verifikasi → kembali ke halaman undangan → terima. Bila sudah punya akun di workspace lain, penerimaan ditolak dengan pesan jelas.
7. Mode development tanpa `RESEND_API_KEY`: tautan undangan ditulis ke log server (hanya `NODE_ENV !== 'production'`); UI menampilkan pesan bahwa email tidak terkirim di mode dev. Di production, konfigurasi Resend wajib ada.

**Implementasi Tahap 4:** token mentah 32 byte (`randomBytes(32).toString("base64url")`) dibuat di server action; hash SHA-256 hex dikirim ke RPC; tautan `${origin}/${locale}/invite/${token}`. `src/lib/email/index.ts` mengirim lewat REST Resend (`RESEND_API_KEY` + `INVITE_EMAIL_FROM`, email berbahasa Inggris) atau, bila key tidak ada di development, mencatat tautan ke log dan mengembalikan `mode: "dev"` sehingga dialog undangan menampilkan tautan + tombol salin. Di production tanpa key: error `EMAIL_NOT_CONFIGURED`; server action memanggil `revoke_invitation` untuk rollback lalu mengembalikan error `email_not_configured`. Resend memakai `rotate_invitation_token` (token lama langsung tidak berlaku; expiry diperpanjang 7 hari). Halaman undangan `/[locale]/invite/[token]` memanggil `get_invitation_preview` (boleh anon) dan menangani status: anon (masuk/daftar), email salah (ganti akun), siap terima, sudah punya workspace, kedaluwarsa, dicabut/terpakai, token tidak dikenal. Signup dari tautan undangan mempertahankan parameter `next` sampai verifikasi email (`emailRedirectTo` → `/auth/confirm?next=...`). Email disimpan lowercase dan unik per workspace untuk undangan `pending`.

### 5.4 Email auth

- Supabase Auth menangani email verifikasi/reset. Sebelum pilot, konfigurasikan SMTP kustom (mis. Resend SMTP) di dashboard Supabase agar tidak terkena batas layanan email default.
- Template email auth berbahasa Inggris pada MVP.

## 6. Otorisasi Berlapis

Alur mutasi standar:

```text
UI (hanya menampilkan aksi yang diizinkan)
  → Server Action (cek sesi, validasi Zod, panggil RPC)
    → RPC SECURITY DEFINER (cek auth.uid, membership, predikat izin, lock baris, validasi keadaan)
      → tulis task + activity dalam satu transaksi
        → revalidatePath / Realtime event
```

- Client tidak mengirim `workspace_id` untuk penentuan izin; RPC mengambil workspace dari baris task/membership.
- Untuk mutasi, baris task dikunci `FOR UPDATE`. Jika task sudah dihapus, user sudah kehilangan izin, atau assignee sudah berubah, RPC mengembalikan error; UI menampilkan toast dan memuat ulang data.
- Tabel aplikasi tidak memberi hak DML langsung ke `anon`/`authenticated`; RPC adalah satu-satunya jalur mutasi.
- `SELECT` langsung (Supabase query) hanya untuk data yang diizinkan RLS: task, activity, workspace, member, profil. Undangan dan email member memakai RPC.
- Helper RLS dan RPC ditulis dengan `SET search_path = ''`; `EXECUTE` dibatasi; kode error stabil dipetakan ke pesan i18n.
- Detail aturan ada di [permissions.md](./permissions.md) dan [data-model.md](./data-model.md).

## 7. Pola Data, Mutasi, dan Realtime

### 7.1 Membaca data

- **Board**: query task aktif per status untuk filter aktif, `limit 50` per kolom + `Load more`. Urutan kolom: due date terdekat (null terakhir), prioritas tinggi, terbaru.
- **List**: query task aktif dengan filter/pencarian/sort, `limit 50` + halaman berikutnya.
- **My Tasks / quick filter**: parameter query yang dipetakan ke kondisi SQL di server action/query helper (bukan disimpan di client sebagai sumber kebenaran).
- **Trash**: owner-only, `limit 50` per halaman.
- **Activity**: RPC cursor-based, 30 entri per halaman.
- **Member directory**: RPC `get_workspace_members` (email hanya untuk owner/self).
- **Implementasi Tahap 6 (board/list):** status filter/pencarian/sort/scope/quick filter/assignee disimpan di URL (`q`, `quick`, `priority`, `status`, `assignee`, `sort`, `page`) dan diterjemahkan ke query PostgREST langsung di server component (`src/lib/tasks/queries.ts`): filter = `.eq/.in/.is/.lt/.neq`, scope `mine` = `.or(created_by.eq.uid,assignee_id.eq.uid)`, quick overdue/today = `due_date < today / = today` + `status != done`, pencarian = `.or('title.ilike."*q*",description.ilike."*q*"')` (nilai di-quote + escape `"`/`\`; beberapa `.or()` di-AND oleh PostgREST). Quick chip counts & total active memakai query `head:true, count:"exact"`. Halaman board menjalankan 1 query per kolom (limit `50 × page`, `count:"exact"`), list 1 query + `count:"exact"`, keduanya paralel dengan count queries. "Load more" menaikkan `page` (menampilkan `50 × page` baris).

### 7.2 Mutasi

- Server action memvalidasi input dengan Zod, memanggil RPC, lalu menerjemahkan kode error ke pesan i18n.
- Setelah mutasi sukses: `revalidatePath` untuk halaman terdampak; komponen client menutup modal/menampilkan toast.
- Quick add: title wajib; field lain opsional; default status `todo`, priority `medium`, assignee kosong, due date kosong.

**Implementasi Tahap 5:** `src/lib/tasks/actions.ts` berisi `createTaskAction`, `updateTaskAction`, `deleteTaskAction` (memanggil RPC `create_task`/`update_task`/`delete_task`). Input divalidasi `taskFormSchema` (Zod, `src/lib/validation/tasks.ts`: trim judul 1–120, deskripsi ≤ 5000, enum status/prioritas, assignee UUID atau null, `due_date` tanggal kalender valid YYYY-MM-DD atau null); error RPC dipetakan kode stabil → key i18n `tasks.errors.*` lewat `src/lib/tasks/errors.ts`. `updateTaskAction` membaca baris task via RLS untuk menentukan apakah pemanggil owner/creator/assignee dan apakah `assignee_id` boleh masuk `p_patch` (hanya owner/creator; RPC tetap penentu akhir). Halaman `/list` menampilkan maksimal 50 task aktif dengan urutan default VIEW-02 (due date terdekat/null terakhir → prioritas tinggi → terbaru) + hitungan total; halaman `/tasks/[id]` menampilkan detail editable (owner/creator/assignee), assignee terkunci + catatan untuk assignee, mode read-only untuk member lain, atau banner read-only untuk owner yang membuka task di Trash; activity 30 entri terbaru dari `list_task_activities`. Setelah mutasi sukses: `revalidatePath` halaman terkait + `router.refresh()`.

### 7.3 Realtime

- Browser membuat Supabase client dengan sesi user dan subscribe ke `postgres_changes` pada tabel `tasks` dengan filter `workspace_id=eq.<workspace_id>`.
- Saat event masuk: debounce singkat, lalu `router.refresh()` atau invalidasi query untuk memuat data terbaru dari server (RLS tetap berlaku).
- Jika task yang sedang dibuka diedit/dihapus user lain, tampilkan pembaruan atau pesan bahwa task sudah berubah.
- Resync dilakukan saat koneksi kembali (`online`/`subscribed`) dan saat tab kembali fokus.
- Subscription dibersihkan saat unmount. Tidak ada optimistic update yang mengandalkan state client untuk izin.
- **Implementasi Tahap 7:** `public.tasks` dipublikasikan ke `supabase_realtime` + `replica identity full` (`20261223030000_realtime_tasks.sql`) sehingga event DELETE membawa `workspace_id` untuk filter. `RealtimeSync` (`src/components/realtime-sync.tsx`, dirender AppShell saat ada workspace) memakai singleton `createBrowserClient` (`src/lib/supabase/browser.ts`). **Penting:** sebelum channel join, effect menunggu `supabase.auth.getSession()` lalu `supabase.realtime.setAuth(access_token)`; jika channel join sebelum token sesi terpasang, server mengotorisasi channel dengan anon key dan RLS membuang semua event (gejala: channel `joined` tetapi tidak ada event). Event INSERT/UPDATE/DELETE (atau channel pulih setelah error) di-debounce 250 ms → `window.dispatchEvent(new CustomEvent("taskflow:realtime", { detail: { eventType, taskId } }))` + `router.refresh()`. `requestSync` juga dipicu `focus`, `visibilitychange` (visible), dan `online` (tambah `realtime.connect()`), dibatasi 1×/1,5 detik. `TaskDrawer` mendengarkan `taskflow:realtime`: jika `taskId` cocok (atau `null`), memuat ulang detail diam-diam via `getTaskDetailAction`, menampilkan banner "This task changed in another session — showing the latest version.", dan echo realtime dari simpan sendiri diabaikan (±2,5 dtk). Jika task sudah dihapus/akses hilang, drawer menampilkan error terpetakan (`not_found`/`forbidden`). Halaman detail `/tasks/[id]` ikut segar lewat `router.refresh()`; aksi yang gagal karena keadaan basi (`not_found`, `forbidden`, `task_not_active`, `task_not_deleted`) memicu refresh/reload data.
- **Verifikasi:** `scripts/db-check-realtime.mjs` (Node, dua sesi user + channel Postgres Changes) memeriksa member menerima INSERT/UPDATE dari sesi lain, member tidak menerima event saat task dipindah ke Trash (RLS), non-member tidak menerima event, member yang dikeluarkan berhenti menerima event baru (PERM-39), dan akses REST hilang. Catatan: skrip menunggu ±1,5 dtk setelah `SUBSCRIBED` sebelum mutasi pertama (otorisasi RLS Postgres Changes menempel sedikit setelah status subscribed di server).

### 7.4 Zona waktu dan tanggal

- Timestamps disimpan UTC dan diformat dengan locale pengguna.
- `due_date` adalah tanggal kalender; overdue/due today dihitung terhadap tanggal lokal pengguna. **Implementasi Tahap 6:** `TodaySync` (client) menulis tanggal lokal browser (`YYYY-MM-DD`) ke cookie `tf_today` (max-age 1 jam, hanya diterima server bila valid & dalam ±2 hari dari tanggal UTC) dan memanggil `router.refresh()` bila tanggal server berbeda; `getTodayInfo()` (`src/lib/today.ts`) membaca cookie itu dan jatuh ke tanggal UTC bila belum ada. `dueInfo()` (`src/lib/tasks/filters.ts`) membandingkan tanggal sebagai UTC calendar day: overdue = `due_date < today` dan status ≠ `done`; due today = `due_date = today` dan status ≠ `done` (task `done` tidak pernah overdue/due today). Filter `Overdue`/`Due today` di query memakai `today` yang sama.

## 8. i18n dan Responsivitas

### 8.1 i18n

- Locale yang didukung: `en` (default) dan `id`; prefiks URL `/en/...` dan `/id/...`.
- `/` diarahkan ke locale cookie (`NEXT_LOCALE`) atau `en` (ditangani `proxy.ts`; `Accept-Language` sengaja tidak dipakai — PRD I18N-01).
- Bahasa tersimpan di cookie; setelah login, `profiles.locale` disinkronkan: `signInAction` membaca locale profil, menulis `NEXT_LOCALE`, dan mengarahkan ke `/{profileLocale}/board` bila tidak ada deep link `next` (deep link seperti tautan undangan mempertahankan locale-nya sendiri). Language switcher di halaman auth, undangan, dan aplikasi memperbarui URL + cookie; saat signed-in juga memanggil `syncLocaleAction` (`profiles.locale`).
- Semua teks ada di `messages/en.json` dan `messages/id.json` dengan namespace per fitur (`common`, `auth`, `onboarding`, `members`, `invite`, `settings`, `tasks`, `trash`, `offline`, `notFound`). Audit Tahap 8: tidak ada teks UI hardcoded di komponen (satu-satunya teks non-kamus adalah email transaksional berbahasa Inggris sesuai I18N-04 dan nama merek "Taskflow").
- Nilai kanonik database (`todo`, `high`, ...) dipetakan ke label lewat message key.
- Format tanggal/angka memakai `Intl.DateTimeFormat`/`Intl.ListFormat`/`Intl.RelativeTimeFormat` (helper `formatDate`, `formatDateTime`, `formatList`, `formatRelative`).
- Isi task pengguna tidak diterjemahkan. Email transaksional default English di MVP.

### 8.2 Breakpoint dan perilaku

| Kelas | Lebar | Navigasi | Board | Task detail | Filter |
|---|---|---|---|---|---|
| Mobile | < 768 px | Bottom nav + FAB | Kolom scroll-snap/tab status, status picker | Full-screen sheet | Bottom sheet |
| Tablet | 768–1023 px (rail juga dipakai sampai 1279 px) | Sidebar rail 72px (dapat diperluas); 1024–1279 px: 3 kolom muat tanpa scroll; portrait: beberapa kolom + scroll horizontal | Side drawer 480px | Popover/drawer |
| Desktop | ≥ 1280 px | Sidebar penuh 244px | Semua kolom (fluid) | Side drawer 560px | Popover di toolbar |

- Token desain berasal dari Figma (Tahap 1) dan diimplementasikan sebagai CSS variables + konfigurasi Tailwind; shadcn/ui dikustomisasi memakai token tersebut.
- Drag & drop memakai HTML5 Drag & Drop native (`moveTaskAction` → RPC `update_task` status saja) dan hanya aktif untuk kartu yang boleh diedit di perangkat pointer; tablet/mobile/read-only memakai field Status di drawer (status picker) sebagai alternatif keyboard/selector (UX-03).
- Ukuran kontrol mengikuti Editorial Desk (input/tombol 36–44px, aksi mobile 40–54px, FAB 54px); fokus keyboard terlihat di semua kontrol (`tf-focusable`/`focus-visible`); kontras teks WCAG 2.1 AA.
- **Board responsif:**
  - **Desktop (≥1024px):** tiga kolom status berupa panel terpisah (border + latar `paper-100`) setinggi area viewport; daftar kartu tiap kolom scroll mandiri (`overflow-y-auto`) dengan header kolom tetap, sehingga satu kolom yang panjang tidak memanjangkan halaman atau menggeser kolom lain.
  - **Tablet (768–1023px):** tab filter status (`To do` / `In progress` / `Done` + jumlah) dan kartu dalam grid 2 kolom untuk status terpilih.
  - **Mobile (<768px):** tab filter status yang sama dan daftar kartu satu kolom vertikal (tanpa horizontal swipe); filter Status di panel Filters tetap tersedia sebagai penyaring tambahan.
- **Implementasi Tahap 8 (aksesibilitas):** hook `useDialogFocus` (`src/lib/use-dialog-focus.ts`) memindahkan fokus ke dalam dialog/drawer saat dibuka, menjebak Tab/Shift+Tab di dalamnya, dan mengembalikan fokus ke pemicu saat ditutup — dipakai `TaskModal` (create/quick add/konfirmasi hapus), `TaskDrawer`, dan overlay di Members. Panel Filters memindahkan fokus ke panel saat dibuka dan mengembalikannya ke tombol Filters saat ditutup. Audit otomatis di browser (nama aksesibel, label, heading order, id unik, landmark, kontras teks) lulus untuk halaman auth, board/list/my/members/settings/trash/detail, dan semua dialog/drawer; `html lang` mengikuti locale; `prefers-reduced-motion` dihormati.

## 9. PWA

- `manifest` (nama, ikon 192/512 + maskable, theme color, `display: standalone`, start URL).
- Service worker minimal untuk caching app shell/aset statis dan halaman offline sederhana; tidak ada caching data task atau antrean mutasi offline.
- **Implementasi Tahap 2 & 8:** `src/app/manifest.ts` (MetadataRoute: name, short_name, description, `display: standalone`, `lang`/`dir`/`categories`, theme/background color, ikon 192/512 + maskable) + `public/sw.js` tulisan tangan (tanpa Serwist; kompatibel dengan Turbopack dan tanpa dependency tambahan). SW hanya didaftarkan pada build produksi (`ServiceWorkerRegister`); di development SW lama dibersihkan. **SW `taskflow-shell-v2`:** saat install, SW mengambil `/en/offline` + `/id/offline` beserta aset `/_next/static/*` dan `/icons/*` yang direferensikan halaman itu; navigasi selalu network-only (HTML halaman aplikasi/data task tidak pernah di-cache — privasi & PRD UX-04) dan saat offline memakai halaman offline sesuai locale (`/id/...` → `/id/offline`); aset statis cache-first; cache versi lama dihapus saat activate. Ikon dihasilkan `npm run icons` (`scripts/generate-icons.mjs`, sharp) ke `public/icons/*`, `src/app/icon.png`, `src/app/apple-icon.png`. Logika SW diuji unit di `tests/sw.test.ts` (precache, navigasi tidak di-cache, fallback offline per locale, cache-first, non-GET/cross-origin diabaikan) dan diverifikasi di browser produksi (SW aktif, cache terisi, server dimatikan → halaman offline EN/ID tampil dengan gaya dan bahasa yang benar).
- Tidak ada push notification di MVP.
- Pengujian installability: Chrome Android/desktop; Safari iOS dicek tampilan dan "Add to Home Screen" secara manual.

## 10. Keamanan

| Ancaman | Kontrol |
|---|---|
| Eskalasi hak (member jadi owner, member hapus task orang lain) | RPC + RLS; role tidak dapat diubah lewat update biasa; test PERM wajib |
| IDOR / kebocoran antar-workspace | Semua query dibatasi membership/RLS; akses task workspace lain → not found; test lintas workspace |
| Manipulasi payload (`created_by`, `assignee_id`, field terlarang) | Allowlist key di RPC; `created_by`/`workspace_id` immutable; `assignee_id` butuh `can_set_assignee` |
| Penyalahgunaan token undangan | Token 256-bit, disimpan sebagai hash, sekali pakai, expiry 7 hari, terikat email, rotasi saat resend |
| Session hijacking / cookie | Cookie `@supabase/ssr` `SameSite=Lax` + `Secure` di production; refresh via proxy; tidak menyimpan token di localStorage. `HttpOnly: false` disengaja agar browser client bisa membaca sesi untuk Realtime (ADR-21) — dampaknya diperkecil oleh CSP, tidak adanya sink XSS, dan `tests/secrets.test.ts` |
| XSS | React escaping default; tidak ada `dangerouslySetInnerHTML`/`eval`; validasi panjang input; CSP production membatasi script/style/connect ke origin app + Supabase; nonce CSP dicatat sebagai hardening lanjutan (Next inline bootstrap) |
| CSRF | Server Actions same-origin + validasi Origin bawaan Next.js; tidak ada endpoint mutasi GET |
| Kebocoran secret | Service role & Resend key hanya modul `server-only` (dijaga `tests/secrets.test.ts`); env publik hanya URL + publishable key + APP_URL; `.env*` diabaikan Git |
| Host-header poisoning pada tautan | `resolveOrigin` (`src/lib/origin.ts`) memprioritaskan `NEXT_PUBLIC_APP_URL`; `X-Forwarded-Host` hanya fallback dev |
| Enumerasi email | Pesan error invite/accept tidak membedakan detail sensitif di luar kebutuhan; preview undangan hanya dengan token valid |
| Log | Jangan log password, token mentah (kecuali log dev undangan), atau isi task; error production tanpa stack trace ke client |

Header keamanan production (`next.config.ts`): `Content-Security-Policy` (`default-src 'self'`; `script-src 'self' 'unsafe-inline'`; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob:`; `font-src 'self' data:`; `connect-src 'self' https://<ref>.supabase.co wss://<ref>.supabase.co`; `manifest-src`/`worker-src`/`frame-src` 'self'; `frame-ancestors 'self'`; `base-uri 'self'`; `form-action 'self'`; `object-src 'none'`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `X-Frame-Options: SAMEORIGIN`, `Cross-Origin-Opener-Policy: same-origin`, `X-DNS-Prefetch-Control: off`. CSP/HSTS hanya dikirim di production (dev butuh HMR). Detail review & tradeoff: `docs/testing.md` §7.

## 11. Environment, Migrasi, dan Deployment

### Environment variables

| Variabel | Lingkup | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client + server | Publishable key project (menggantikan legacy anon key; aman di client). Key legacy anon tetap tersedia di dashboard bila diperlukan |
| `SUPABASE_SERVICE_ROLE_KEY` | scripts saja | Dipakai `npm run seed:dev` dan `npm run db:check`; tidak pernah diimpor kode aplikasi (dijaga `server-only` + tidak ada referensi di `src/`) |
| `SUPABASE_DB_PASSWORD` | CLI lokal | Hanya untuk `supabase link` / `db push` (tidak dibaca aplikasi) |
| `NEXT_PUBLIC_APP_URL` | client + server | Origin kanonik aplikasi (tautan verifikasi/reset/undangan via `resolveOrigin`, CSP production, redirect). Wajib diisi di production |
| `RESEND_API_KEY` | server | Pengiriman email undangan (REST Resend) |
| `INVITE_EMAIL_FROM` | server | Alamat pengirim terverifikasi |

### Alur deployment

- **Local**: `npm run dev` + project Supabase Cloud development. Tanpa Docker.
- **Preview**: deploy Vercel preview; gunakan project Supabase development dan data uji.
- **Production**: project Supabase production terpisah; migrasi diterapkan via `npx supabase db push` (atau SQL editor untuk bootstrap awal) dengan urutan versi di `supabase/migrations/`.
- **Konfigurasi Supabase Auth**: Site URL, redirect URL (preview + production), SMTP kustom, template email, verifikasi email aktif.
- **Backup**: aktifkan backup harian Supabase (sesuai paket) dan dokumentasikan prosedur restore; ekspor `pg_dump` berkala sebelum rilis besar.
- **Monitoring**: log Vercel + Supabase; error tracking (mis. Sentry) dapat ditambahkan di Tahap 9 bila diperlukan.
- **Rollback**: Vercel instant rollback untuk aplikasi; migrasi database harus backward-compatible (hindari drop kolom di rilis yang sama dengan pemakaian lama).

## 12. Strategi Testing

| Layer | Cakupan | Tool |
|---|---|---|
| Unit | Validasi Zod, filter/sort/tanggal, mapping error & i18n, `safeNextPath`, origin, sanitasi nama, rahasia, logika service worker, guard undangan | Vitest — 9 file / 49 test (`npm run check`) |
| Database/RPC | PERM-01..40, DML langsung, realtime/RLS | 4 skrip Node terhadap Supabase dev — 22 + 47 + 97 + 7 = 173 cek (`npm run db:check`) |
| E2E | Auth/guard, board/filter/search/sort/create/quick add, drawer/Trash, read-only vs assignee, undangan + member, realtime dua sesi, mobile/bahasa | Playwright Chromium — 5 spec / 10 test (`npm run e2e`) |
| Responsif | 390×844, 820×1180, 1024×768, 1440×900; overflow & screenshot | Matriks browser + Playwright mobile + review visual |
| Performa | 2.000 task: board/list/filter/search/quick counts + pagination | `scripts/perf-check.mjs` (`npm run perf:check`) |
| Keamanan | Review RLS/RPC/action/cookie/CSP/SW, secret & XSS test, audit dependensi, header production | Review `security-engineer` + `tests/secrets.test.ts` + `npm audit` |
| Aksesibilitas | Nama aksesibel, label, heading, landmark, kontras teks, fokus dialog, keyboard | Skrip audit in-page + inspeksi browser + Playwright |

Test database/E2E memakai Supabase dev & dev server dan membersihkan fixture; jangan arahkan ke project production. Detail lengkap & matriks PERM: [testing.md](./testing.md).

## 13. Keputusan Arsitektur (ADR)

| ID | Keputusan | Alasan | Konsekuensi |
|---|---|---|---|
| ADR-01 | Mutasi lewat RPC `SECURITY DEFINER`; tabel hanya `SELECT` via RLS | Aturan izin kompleks (creator/assignee/trash/activity) lebih mudah dijamin atomik di database | Perlu disiplin menulis dan menguji fungsi SQL; query langsung tidak boleh dipakai untuk mutasi |
| ADR-02 | Undangan memakai token acak buatan sendiri + Resend; bukan Supabase admin invite | Konsisten untuk user baru maupun yang sudah terdaftar; mendukung revoke/resend/expiry | Perlu penyedia email dan verifikasi domain; fallback log hanya untuk development |
| ADR-03 | Satu akun satu workspace di MVP | Menghindari workspace switcher dan ambiguitas konteks | Undangan lintas workspace ditolak; multi-workspace di Fase 2 |
| ADR-04 | Satu assignee per task; assignee tidak dapat mengganti assignee | Model izin sederhana dan penanggung jawab jelas | Kolaborasi pada satu task dilakukan di Fase 2 (multi-assignee) |
| ADR-05 | Board/List dimuat per halaman (50) + Load more | Menjaga performa pada target 2.000 task aktif | Pengalaman "lihat semua" menggunakan filter/pagination |
| ADR-06 | PWA installable tanpa offline data | Kompleksitas sinkronisasi offline besar untuk MVP | Mutasi memerlukan koneksi; pengguna melihat error saat offline |
| ADR-07 | Route locale berprefiks `/en` dan `/id` | URL dapat dibagikan dengan bahasa yang benar; SSR i18n mudah | Semua link internal harus memakai helper locale |
| ADR-08 | Desain source of truth = kit HTML/CSS + token di repo (`design/kit/`, `docs/design/`); frame Figma hanya referensi visual hasil capture | Plan Starter memblokir tool native Figma (variabel/komponen/prototype link); kit yang sama menghasilkan frame, prototipe, dan token aplikasi | Perubahan desain dilakukan di kit + docs lalu (opsional) di-capture ulang; Figma native diulang hanya bila plan memungkinkan |
| ADR-09 | Service worker ditulis tangan (`public/sw.js`), bukan Serwist | Kebutuhan hanya cache aset statis + halaman offline; menghindari dependency & konflik bundler | Cache dinaikkan manual via `VERSION`; tidak ada caching data task |
| ADR-10 | Shell Tahap 2 memakai placeholder per seksi (`/board`, `/list`, `/my`, `/members`, `/trash`, `/settings`) + halaman ringkasan `/` | Gate Tahap 2 (shell, i18n, PWA) bisa diuji tanpa data/auth; tidak ada tautan mati atau data palsu | Placeholder diganti halaman nyata di Tahap 3–7; sejak Tahap 3 halaman berada di dalam shell asli dengan sesi & workspace nyata, dan `/` mengarahkan sesuai sesi |
| ADR-11 | Callback auth `/[locale]/auth/confirm` menerima `?code=` (PKCE, default `@supabase/ssr` + `{{ .ConfirmationURL }}`) maupun `?token_hash=&type=` (template email kustom); email verifikasi/reset memakai Supabase Auth | Kedua pola resmi Supabase didukung sehingga template default maupun kustom sama-sama bekerja | `next` hanya menerima path internal locale yang sama (`safeNextPath`) untuk mencegah open redirect |
| ADR-12 | Bahasa: cookie `NEXT_LOCALE` tetap sumber utama untuk URL; saat signed-in, perubahan bahasa juga memanggil RPC `update_my_profile` untuk menyimpan `profiles.locale` | Menjaga urutan preferensi (profil → cookie → `en`) tanpa memperlambat navigasi | Sinkronisasi bersifat fire-and-forget dari `LanguageSwitcher`; kegagalan tidak memblokir perpindahan bahasa |
| ADR-13 | Email undangan memakai adapter Resend (REST) dengan fallback dev-log + tautan di UI; gagal kirim = undangan di-revoke | Owner tidak melihat undangan "hantu" saat email gagal; alur dev tetap dapat diuji tanpa SMTP | Production wajib `RESEND_API_KEY` + `INVITE_EMAIL_FROM`; tautan dev hanya muncul saat `NODE_ENV !== "production"` |
| ADR-14 | `remove_workspace_member` pada Tahap 4 hanya menghapus membership; unassign tugas (aktif + Trash) ditambahkan lewat `create or replace` di migrasi Tahap 5 | Tabel `tasks` baru ada di Tahap 5 (FK assignee `ON DELETE RESTRICT`), jadi belum ada yang perlu di-unassign | **Sudah diterapkan di Tahap 5** (`20261223020000_tasks_activity.sql`): fungsi mengosongkan `assignee_id` + menulis activity `assignee_changed` (aktif + Trash) sebelum menghapus membership; diuji di `scripts/db-check-tasks.mjs` (PERM-23) |
| ADR-15 | Mutasi task hanya lewat RPC `SECURITY DEFINER` (`create_task`, `update_task(p_patch jsonb)`, `delete_task`, `restore_task`, `permanently_delete_task`); `task_activities` ditulis di transaksi RPC yang sama dan tidak punya grant INSERT/UPDATE/DELETE untuk `authenticated` | Menjaga atomisitas mutasi + activity, diff dihitung terhadap baris terkunci (`FOR UPDATE`), allowlist key patch mencegah perubahan `created_by`/`workspace_id`/`deleted_at` | Semua perubahan activity hanya mungkin lewat RPC; menghapus permanen task menghapus activity via cascade |
| ADR-16 | Error task memakai kode stabil (`FORBIDDEN`, `NOT_FOUND`, `TASK_NOT_ACTIVE`, `TASK_NOT_DELETED`, `INVALID_INPUT`, `INVALID_ASSIGNEE`, `NOT_IN_WORKSPACE`) yang dipetakan ke i18n; member yang menyentuh task di Trash via RPC mendapat `NOT_FOUND` | Mencegah bocornya keberadaan task di Trash ke non-owner (konsisten dengan RLS SELECT yang menyembunyikannya) | Owner tetap mendapat `TASK_NOT_ACTIVE` saat mengedit/menghapus task di Trash dan `TASK_NOT_DELETED` saat restore/hapus permanen task aktif |
| ADR-17 | Activity log dirender di client dari `action` + `metadata` JSONB dengan kalimat per-locale (`tasks.activity.*`); `Intl.ListFormat` menggabungkan beberapa perubahan dalam satu `task_updated` | Database menyimpan data terstruktur (bukan teks), UI tetap bilingual tanpa menyimpan teks jadi di DB | Format tanggal memakai `formatDate`/`formatDateTime`; `due_date` date-only diparse sebagai tanggal lokal agar tidak bergeser zona waktu |
| ADR-18 | State tampilan board/list (scope route, search `q`, quick chip, status, priority, assignee, sort, halaman) disimpan di URL dan difilter di server lewat query PostgREST langsung (RLS `SELECT`), tanpa RPC daftar task baru | URL dapat dibagikan/di-back, server tetap sumber kebenaran data, dan skema/RPC Tahap 5 tidak perlu diubah | Nilai pencarian di-quote + escape untuk grammar `or` PostgREST; wildcard `*`/`%`/`_` dari pengguna diperlakukan sebagai wildcard ILIKE (bukan literal); tiap perubahan filter = 1 render server (indikator loading via `useTransition`) |
| ADR-19 | Tanggal "hari ini" untuk overdue/due today dikirim browser lewat cookie `tf_today` + komponen `TodaySync` yang memanggil `router.refresh()` bila berbeda dari tanggal server | Server component tidak tahu zona waktu browser; cookie membuat logika tanggal konsisten di UI dan query tanpa API tambahan | Cookie hanya memengaruhi tampilan pengguna sendiri (bukan otorisasi); nilai divalidasi (`YYYY-MM-DD`, ±2 hari dari UTC) dan berlaku 1 jam sehingga pergantian hari ikut terbaca |
| ADR-20 | Drawer/sheet detail task memakai `getTaskDetailAction` + `TaskDetailClient` mode `embedded` (komponen yang sama dengan halaman `/tasks/[id]`); drag & drop memakai `moveTaskAction` yang hanya mengirim `status` ke RPC `update_task` | Tidak ada duplikasi UI/aturan izin; RPC tetap memvalidasi owner/creator/assignee dan mencatat `status_changed` | Drag & drop hanya berfungsi di perangkat pointer (HTML5 DnD) dan untuk kartu yang boleh diedit; di mobile/read-only status diubah lewat field Status di drawer (server tetap menolak bila tidak berhak) |
| ADR-21 | Realtime memakai Supabase Realtime Postgres Changes pada `public.tasks` (publikasi `supabase_realtime`, `replica identity full`), satu channel per workspace di AppShell; klien menunggu `auth.getSession()` + `realtime.setAuth(token)` sebelum channel join | RLS `SELECT` pada `tasks` otomatis menentukan event yang boleh diterima (owner aktif + Trash, member aktif saja, anggota keluar tidak menerima apa pun), tanpa server realtime kustom | Tanpa penantian token, channel join dengan anon key dan RLS membuang event (tanpa error); event hanya memicu `router.refresh()` (bukan payload-authoritative), jadi data tetap dari server dan biaya query per event kecil |
| ADR-22 | Halaman Trash adalah halaman server owner-only (`/trash`, member di-redirect ke `/board`) dengan `TrashClient`; restore & hapus permanen lewat server action → RPC `restore_task`/`permanently_delete_task`; waktu "dihapus" dipformat relatif di server | Format relatif di server menghindari hydration mismatch; RPC tetap penjaga izin akhir | Aktivitas & task terhapus permanen lewat cascade; owner yang membuka task di Trash via URL tetap melihat banner read-only dari Tahap 5 |
| ADR-23 | Preferensi bahasa: `/` → cookie `NEXT_LOCALE` atau `en` (tanpa `Accept-Language`, dicegat di `proxy.ts`); saat login `profiles.locale` menang atas default dan ditulis ke cookie + redirect ke `/{profileLocale}/board`, sedangkan deep link `next` mempertahankan locale-nya | Memenuhi PRD I18N-01/02 (default English, preferensi profil tersinkron dengan cookie) | Pengguna yang ingin bahasa lain tetap bisa memilih lewat switcher di halaman login atau di aplikasi; URL berprefiks selalu menjadi sumber locale saat ini |
| ADR-24 | Service worker tidak menyimpan HTML halaman aplikasi; hanya halaman offline + aset statis yang di-precache. Fokus dialog/drawer dikelola hook `useDialogFocus` (pindah fokus, trap Tab, restore ke pemicu) | Tidak ada data task tersimpan di Cache Storage; pengalaman offline tetap jelas per bahasa; pengguna keyboard/screen reader tidak kehilangan posisi fokus | Halaman yang pernah dibuka tidak bisa diakses offline (hanya halaman offline) — sesuai MVP tanpa offline data; saat menaikkan `VERSION` SW, cache lama dibuang dan offline page di-precache ulang |
| ADR-25 | Hardening Tahap 9: origin tautan dari `NEXT_PUBLIC_APP_URL` (fallback header hanya dev), cookie `Secure` di production, CSP + HSTS + COOP di production, allow-list OTP type, resend undangan memakai email DB, sanitasi nama/subjek | Menutup temuan review keamanan tanpa mengubah alur produk atau skema | `NEXT_PUBLIC_APP_URL` wajib benar di production; CSP masih memakai `'unsafe-inline'` untuk script/style (Next inline bootstrap & style attributes) — nonce CSP dicatat sebagai hardening lanjutan; CSP dihitung saat build sehingga perubahan env butuh redeploy |
| ADR-26 | E2E memakai Playwright Chromium terhadap dev server (bukan production) agar tautan undangan mode dev tersedia; fixture DB direset via Supabase admin service key di test | Alur undangan & verifikasi dapat diuji tanpa SMTP/Resend nyata; setiap test terisolasi context browser | `npm run e2e` butuh `.env.local` dengan service role (dev saja); pengujian email nyata tetap item UAT/production |

## 14. Risiko Teknis dan Mitigasi

- **Batas email Supabase default**: aktifkan SMTP kustom sebelum pilot; uji deliverability.
- **Resend belum terverifikasi domain**: di development pakai log tautan; sebelum pilot verifikasi domain pengirim.
- **Tanpa Docker**: tidak ada Supabase lokal; gunakan project dev hosted dan jaga migrasi tetap idempoten/berurutan.
- **Kompatibilitas Node 26**: jika Next.js/paket belum mendukung Node 26.8.1, gunakan versi Node LTS yang didukung lewat version manager tanpa mengubah keputusan arsitektur.
- **Realtime + RLS**: verifikasi perilaku Postgres Changes terhadap RLS dan filter workspace di project nyata (Stage 6); siapkan fallback polling/refresh on focus.
- **PWA di iOS**: kemampuan install dan service worker terbatas; tetap uji tampilan web responsif sebagai jalur utama.
