# Roadmap Implementasi — Taskflow

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 22 Desember 2026 |
| Status saat ini | Tahap 0–9 selesai di lokal — go-live production menunggu kredensial/akses pemilik (Supabase production, Vercel, Resend/SMTP, UAT) |
| Dokumen terkait | [PRD.md](./PRD.md) · [permissions.md](./permissions.md) · [data-model.md](./data-model.md) · [architecture.md](./architecture.md) · [skill-plan.md](./skill-plan.md) |

## 1. Prinsip Eksekusi

- Kerjakan **vertikal per tahap**: dokumen → desain → implementasi → test → review, bukan menumpuk banyak fitur setengah jadi.
- Gate tiap tahap harus lulus sebelum pindah tahap. Test izin (PERM-xx) tidak boleh ditunda ke akhir.
- Skill/tool eksternal diriset **saat tahap terkait dimulai**, bukan di awal untuk semua tahap.
- Setiap perubahan perilaku memperbarui dokumen terkait pada PR yang sama.

## 2. Milestone

| Milestone | Isi | Tahap |
|---|---|---|
| M0 — Fondasi dokumen | PRD, izin, data model, arsitektur, roadmap | 0 |
| M1 — Desain & kerangka aplikasi | Figma disetujui, app shell bilingual responsif, preview deploy | 1–2 |
| M2 — Tim & task aman | Auth, workspace, undangan/member, task core + RBAC + activity log | 3–5 |
| M3 — MVP fungsional | Board/list, quick filter, Trash, realtime, bilingual, PWA | 6–8 |
| M4 — Siap pilot | Regression izin, E2E, hardening keamanan, production, UAT | 9 |

## 3. Ringkasan Tahapan

| Tahap | Nama | Output & aktivitas kunci | Gate selesai |
|---|---|---|---|
| **0** | PRD & desain teknis | `PRD.md`, `permissions.md`, `data-model.md`, `architecture.md`, `roadmap.md`, `skill-plan.md`, `AGENTS.md` | Dokumen konsisten dan disetujui; tidak ada aturan izin yang ambigu |
| **1** | UI/UX Design (Figma via MCP) | File Figma: Foundations, Components, Desktop, Tablet, Mobile, Prototype; catatan handoff di `docs/design/` | Setiap layar utama punya frame desktop/tablet/mobile; semua state dan alur prototipe lengkap; user menyetujui desain |
| **2** | Fondasi proyek & app shell | Scaffold Next.js + Tailwind + shadcn/ui, token dari Figma, layout responsif, `next-intl` (`en`/`id`), PWA manifest + service worker minimal, CI lint/typecheck, preview deploy | Preview URL aktif; shell rapi di 3 breakpoint; bahasa bisa diganti dan bertahan; cek otomatis lulus |
| **3** | Database, auth & workspace | Migrasi awal + RLS helper, trigger profil, Supabase Auth (signup, verifikasi, login, logout, reset), onboarding `create_workspace`, protected routes, seed dev | E2E daftar → verifikasi → buat workspace → login/logout; isolasi data dasar lulus; tidak ada akses tanpa sesi |
| **4** | Manajemen member & undangan | RPC undangan (create/rotate/revoke/list/preview/accept), adapter email Resend/dev, halaman undangan, daftar member, hapus member + unassign, rename workspace | PERM undangan & keanggotaan lulus; UI owner-only; member terhapus langsung kehilangan akses |
| **5** | Task core, RBAC & activity log | RPC task (create/update/delete/restore/permanent), activity log atomik, halaman list/detail dasar, server action + Zod, pemetaan error i18n | PERM-01..40 untuk task/trash/keanggotaan lulus; DML langsung ditolak; activity immutable |
| **6** | Board, list & produktivitas | Board + list, drag & drop desktop, status picker, search/filter, My Tasks & quick filter, pagination/load more, quick add, indikator overdue, task drawer/sheet | E2E view utama lulus di mobile/tablet/desktop; pengguna read-only tidak bisa mengubah apa pun; filter akurat |
| **7** | Trash & real-time | Halaman Trash owner-only, restore, hapus permanen, realtime task + resync on reconnect/focus, penanganan konflik izin/keadaan | Creator bisa hapus miliknya; assignee tidak; restore/hapus permanen bekerja; perubahan muncul di sesi lain; akses tercabut berhenti menerima event |
| **8** | Bilingual, PWA & polish | Audit semua teks ke `en`/`id`, format tanggal/angka, persistensi bahasa, ikon/manifest/service worker, uji install PWA, aksesibilitas, design QA terhadap Figma di 3 breakpoint | Tidak ada teks hardcoded; seluruh layar berfungsi di dua bahasa; PWA dapat di-install; checklist aksesibilitas dasar lulus |
| **9** | Testing, hardening & deploy | Regression PERM lengkap, E2E semua alur, security review, cek performa/pagination, Supabase production, SMTP + Resend, Vercel production, backup/rollback, monitoring dasar, README, UAT | Semua acceptance criteria PRD lulus; tidak ada temuan critical/high; production live; backup & rollback terdokumentasi |

## 4. Detail Tahap 1 — Figma via MCP

**Halaman/file**
- **Foundations**: warna, tipografi, spacing, radius, shadow, ikon, breakpoint, fokus, motion.
- **Components**: button, input, select, checkbox, badge/status, task card, board column, modal/dialog, drawer/sheet, sidebar, bottom nav, filter bar, toast, empty/error/loading state, language switcher.
- **Desktop** (frame acuan 1440×900): auth, onboarding, board, list, task detail, quick add, members, settings, trash, profil.
- **Tablet** (768×1024 dan 1024×768): layar utama dengan sidebar rail, board scroll, drawer.
- **Mobile** (390×844): layar utama dengan bottom nav, FAB, bottom sheet, full-screen task detail, status picker.
- **Prototype**: owner onboarding + invite; member menerima undangan; owner membuat & assign task; assignee edit tanpa hapus; member read-only; owner restore/hapus permanen; ganti bahasa.

**State wajib**
- Loading/skeleton, empty, error, sukses, disabled, fokus, hover (desktop), konfirmasi hapus/restore/hapus permanen.
- Read-only untuk member lain; assignee tanpa tombol hapus; owner dengan aksi Trash.
- Teks contoh nyata dalam English (default) dan Indonesia untuk layar kunci; tidak memakai lorem ipsum.

**Gate**
- Setiap layar utama memiliki frame desktop, tablet, dan mobile.
- Semua state di atas tersedia di file.
- Prototipe alur utama dapat diklik.
- Token dan pemetaan komponen ke shadcn/ui siap dipakai coding.
- User menyetujui desain; catatan keputusan/handoff ditulis di `docs/design/`.

## 5. Definition of Done per Perubahan

- [ ] Perilaku sesuai PRD dan [permissions.md](./permissions.md); perubahan aturan memperbarui dokumen.
- [ ] Test yang relevan ditambahkan dan lulus (unit / RPC / E2E).
- [ ] Teks UI tersedia di `en` dan `id`; tidak ada string hardcoded.
- [ ] Tampilan dicek di mobile, tablet portrait/landscape, dan desktop; tidak ada overflow.
- [ ] Aksi tanpa izin tidak tampil dan tetap ditolak server/database.
- [ ] Lint, typecheck, dan build lulus.
- [ ] Tidak ada secret, data sensitif, atau log berlebihan.
- [ ] Dokumen (`docs/`) diperbarui bila perilaku/arsitektur berubah.

## 6. Fase 2 — Backlog

Urutan usulan setelah MVP tervalidasi (bukan komitmen):

1. **Komentar & mention** di task (dengan aturan izin yang didokumentasikan lebih dulu).
2. **Notifikasi in-app** untuk assignment, mention, dan perubahan task terkait.
3. **Checklist/subtask** di dalam task.
4. **Project/list** untuk mengelompokkan task.
5. **Reminder due date** (email/push).
6. **Attachment** (Supabase Storage, batas ukuran/tipe).
7. **Recurring task & template**.
8. **Multi-assignee**.
9. **Transfer ownership** dan **multi-workspace + switcher**.
10. **Lokalisasi email transaksional**.
11. **Offline sync / PWA offline data**, calendar view, export, dark mode.

Fitur Fase 2 tidak boleh dikerjakan tanpa persetujuan user dan pembaruan PRD/permissions lebih dulu.

## 7. Risiko Roadmap

| Risiko | Mitigasi |
|---|---|
| Scope creep dari fitur Fase 2 | Gate tiap tahap dan daftar non-goals di PRD |
| Bug izin lolos ke UI | Test PERM di database sejak Tahap 3–5; review PR checklist |
| Desain Figma terlalu lama / tidak sinkron dengan implementasi | Timebox Tahap 1, review bertahap, design QA di Tahap 8 |
| Email undangan tidak terkirim | Adapter dev + log link; uji Resend & SMTP sebelum pilot |
| Perbedaan perilaku PWA antar-browser | Uji Chrome/Android dan Safari iOS; tetap andalkan web responsif |
| Token/context membengkak | Aturan di [skill-plan.md](./skill-plan.md) dan `AGENTS.md`: baca bertarget, ringkas, bertahap |

## 8. Catatan Pelaksanaan

| Tahap | Status | Catatan |
|---|---|---|
| 0 | Selesai | Dokumen PRD, izin, data model, arsitektur, roadmap, skill plan |
| 1 | Selesai (22 Des 2026) | Desain **Editorial Desk**: kit HTML/CSS + 47 frame Figma (capture `generate_figma_design`; plan Starter tidak mengizinkan tool native), prototipe interaktif `design/prototype.html`, handoff di [design/README.md](./design/README.md). FigCraft dipertimbangkan untuk proyek lain. |
| 2 | Selesai (kode & QA lokal) | Next.js 16.5.3 + Tailwind v4 + shadcn/ui Button + next-intl 4 (en/id, cookie `NEXT_LOCALE`) + app shell responsif + PWA manifest & service worker minimal + Vitest + workflow CI. **Belum terpenuhi:** preview deploy Vercel (butuh akun/token Vercel) dan CI belum pernah berjalan di GitHub (repo belum di-push). |
| 3 | Selesai (23 Des 2026) | Migrasi `20261223000001_identity_workspace_foundation.sql` diterapkan ke `taskflow-dev`: tabel `profiles`, `workspaces`, `workspace_members` + RLS (SELECT saja) + trigger profil + RPC `create_workspace`, `update_workspace`, `update_my_profile`. Auth Supabase via `@supabase/ssr`: signup + verifikasi (callback `/[locale]/auth/confirm` mendukung `?code=` PKCE & `?token_hash=`), login, logout, lupa kata sandi, reset kata sandi, check-email. Onboarding `create_workspace`, protected routes (`requireSession`/`requireWorkspace`), Trash owner-only, sinkronisasi bahasa ke `profiles.locale`, seed dev (`npm run seed:dev`), cek RLS/RPC (`npm run db:check` — 22/22 lulus). E2E browser diverifikasi (daftar → verifikasi via token hash → buat workspace → login/logout → isolasi). **Catatan:** pengiriman email verifikasi/reset nyata belum diuji karena SMTP default Supabase dibatasi (perlu SMTP kustom sebelum pilot); konfigurasi Auth URL production/preview belum diisi. |
| 4 | Selesai (23 Des 2026) | Migrasi `20261223010000_invitations_members.sql` + perbaikan `20261223010001_invitation_function_fixes.sql`: tabel `workspace_invitations` (RLS tanpa policy, hanya via RPC) dan RPC `create_invitation`, `rotate_invitation_token`, `revoke_invitation`, `list_workspace_invitations`, `get_invitation_preview`, `accept_invitation`, `get_workspace_members`, `remove_workspace_member`. UI nyata: halaman Members (owner: tabel + email, undangan tertunda resend/revoke, undang via dialog, keluarkan anggota dengan konfirmasi; member: hanya lihat tanpa email/aksi), halaman Settings (rename workspace owner-only, profil, bahasa), halaman undangan `/[locale]/invite/[token]` (preview anon, terima/tolak, email salah, kedaluwarsa/dicabut), signup yang mempertahankan `next` undangan. Adapter email `src/lib/email` (Resend via REST atau mode dev: tautan ditulis ke log + ditampilkan di UI; production tanpa Resend → error `email_not_configured` dan undangan di-revoke). `npm run db:check` = 22 + 45 = **67 cek lulus**; E2E browser diverifikasi (undang → resend → cabut → undang ulang → terima lewat verifikasi token hash → anggota baru → owner keluarkan → anggota kehilangan akses → onboarding; settings owner vs member). **Catatan:** unassign tugas saat anggota dikeluarkan saat itu belum ada dan baru diterapkan di migrasi Tahap 5 (`20261223020000_tasks_activity.sql`); pengiriman email nyata via Resend belum diuji (tanpa API key); rate limit email Supabase default sempat tercapai saat uji signup berulang. |
| 5 | Selesai (23 Des 2026) | Migrasi `20261223020000_tasks_activity.sql` + perbaikan `20261223020001_task_function_fixes.sql`: enum `task_status`/`task_priority`/`task_activity_action`, tabel `tasks` + `task_activities` (RLS: owner lihat aktif + Trash, member hanya aktif; `SELECT` saja untuk `authenticated`; activity append-only), RPC `create_task`, `update_task(p_patch jsonb)` (allowlist key, lock `FOR UPDATE`, diff + activity `task_updated`/`status_changed`/`assignee_changed`), `delete_task`, `restore_task`, `permanently_delete_task`, `list_task_activities` (cursor `before_id`, limit 1–30), dan `remove_workspace_member` versi baru yang meng-unassign task aktif + Trash lalu mencatat `assignee_changed`. Server actions + Zod (`src/lib/validation/tasks.ts`, `src/lib/tasks/actions.ts`, pemetaan error `src/lib/tasks/errors.ts`, i18n `tasks.*` en/id). UI nyata: halaman **`/list`** (50 task per halaman, urutan default VIEW-02, empty state, tombol New task + dialog/sheet create dengan validasi), halaman **`/tasks/[id]`** (detail editable untuk owner/creator/assignee, assignee terkunci untuk assignee, mode read-only untuk member lain, banner + read-only untuk owner yang membuka task di Trash, log aktivitas 30 entri dengan kalimat lokal, Move to Trash dengan dialog konfirmasi). `npm run db:check` = 22 + 45 + 97 = **164 cek lulus** (termasuk PERM-01..27 relevan, PERM-36..37, PERM-40 lock test, unassign saat anggota dikeluarkan, re-invite memulihkan hak creator). E2E browser diverifikasi (create validasi, edit creator/assignee/owner, read-only, hapus ke Trash oleh member creator, owner lihat task Trash vs member 404, EN/ID, 390/820/1440). **Catatan:** board 3 kolom, drag & drop, search/filter, quick add, pagination load more, My tasks, indikator overdue, task drawer/sheet menyusul di Tahap 6; halaman Trash + restore/hapus permanen UI + realtime menyusul di Tahap 7; `remove_workspace_member` meng-unassign juga member yang masih terkait lewat task di Trash (sudah diuji). |
| 6 | Selesai (23 Des 2026) | Tanpa migrasi database baru (filter/pencarian/sort memakai query `SELECT` langsung lewat RLS; aksi status memakai RPC `update_task` dari Tahap 5). Halaman **`/board`** (3 kolom Todo/In progress/Done, drag & drop desktop, tombol `+` per kolom untuk quick add, Load more per 50), **`/my`** (board dengan scope My tasks = dibuat atau di-assign ke saya), **`/list`** (tabel + sort Due date/Priority/Recently updated/Newest first + Load more) — semuanya nyata dan berbagi satu komponen `TaskWorkspaceView`. Toolbar: scope All tasks/My tasks, quick chip berhitung (Assigned to me, Created by me, Overdue, Due today), tombol Filters (popover ≥768px / bottom sheet mobile) berisi quick filters, Status, Priority, Assignee (termasuk Unassigned + Anyone), hitungan "n of m active tasks match", Clear all; pencarian debounce 350 ms pada judul+deskripsi (ILIKE case-insensitive, wildcard di-quote); state URL (`q`, `quick`, `priority`, `status`, `assignee`, `sort`, `page`). Indikator overdue/due today memakai cookie `tf_today` (disinkronkan `TodaySync` dari tanggal lokal browser). Drawer/sheet detail task (`getTaskDetailAction` + `TaskDetailClient` mode embedded) di tablet/desktop 480–560px dan layar penuh di mobile; close via Esc/scrim/X; status picker mobile via field Status di drawer. Quick add sheet (judul, status, prioritas, assignee) dari `+` kolom & FAB mobile; dialog full dari tombol New task. Empty state workspace baru, no-match + Clear filters, error state + Try again/Open list view, indikator loading saat transisi. Unit test filter/tanggal (`tests/task-filters.test.ts`) → total 27 test. `npm run db:check` tetap 164 cek lulus. E2E browser diverifikasi (counts, tiap filter & kombinasi, pencarian judul/deskripsi case-insensitive, sort 4 opsi, Load more 56/63 baris, drag & drop status + activity, drawer edit/delete/escape, quick add + FAB, read-only & assignee locks untuk member, /my & /id, 390/820/1024/1440 tanpa overflow, console bersih); data uji dibersihkan. **Catatan:** realtime/VIEW-06 + halaman Trash/restore/hapus permanen UI menyusul di Tahap 7; quick add memakai sheet/dialog ringkas (bukan popover anchored); `⌘K` search shortcut & "Live" dot belum ada sampai realtime aktif. |
| 7 | Selesai (23 Des 2026) | Migrasi `20261223030000_realtime_tasks.sql` (setelah konfirmasi user): `alter table public.tasks replica identity full` + menambahkan `public.tasks` ke publikasi `supabase_realtime` (guard idempoten); RLS `SELECT` pada `tasks` tetap menyaring event (owner: aktif + Trash; member: hanya aktif; anggota dikeluarkan: tidak ada). Halaman **`/trash`** nyata (owner-only; member diarahkan ke `/board`): daftar task terhapus urut `deleted_at desc` (50 per halaman + Load more), judul + badge status/prioritas + assignee + "Deleted by {nama} · {waktu relatif}", tombol **Restore** (RPC `restore_task`, notice + activity `task_restored`) dan **Delete permanently** (dialog konfirmasi; RPC `permanently_delete_task`; task + activity terhapus cascade), empty state "Trash is empty.", catatan aman, pil "Owner only". Server actions `restoreTaskAction`/`permanentlyDeleteTaskAction`. **Realtime** (`RealtimeSync` di AppShell, `createBrowserClient` + `realtime.setAuth` setelah sesi dimuat): subscribe Postgres Changes `public.tasks` filter `workspace_id`; event INSERT/UPDATE/DELETE → debounce 250 ms → `router.refresh()` + CustomEvent `taskflow:realtime`; drawer detail memuat ulang detail + banner "This task changed in another session — showing the latest version." (echo simpan sendiri diabaikan); resync saat channel pulih, tab fokus/visible, dan `online`; status picker/board/list/Trash ikut ter-refresh. Konflik izin/keadaan: error `not_found`/`forbidden`/`task_not_active` saat simpan memicu reload/refresh; aksi gagal menampilkan error terpetakan. `scripts/db-check-realtime.mjs` — **7 cek** (INSERT/UPDATE diterima member dari sesi lain, member tidak menerima event task yang masuk Trash, non-member tidak menerima event, member dikeluarkan berhenti menerima event — PERM-39, akses REST hilang); total `npm run db:check` = 22 + 45 + 97 + 7 = **171 cek lulus**. Unit test `formatRelative` → total 28 test. E2E browser: Trash restore/permanent delete/empty state, cascade activity di DB, realtime INSERT/UPDATE pada board & drawer + banner + activity, Trash realtime, fokus memicu resync (`?_rsc`), member redirect dari `/trash`, `/id/trash`, visual 390/1440, console bersih; data uji dibersihkan. **Catatan:** `app-section.tsx` & namespace `placeholders` dihapus (tidak ada halaman placeholder lagi); tes Realtime di browser butuh channel join setelah token sesi terpasang (jika join dengan anon key, RLS membuang event). |
| 8 | Selesai (23 Des 2026) | Tanpa migrasi DB. **Bahasa:** `/` kini deterministik ke cookie `NEXT_LOCALE` atau `en` (tanpa `Accept-Language`) lewat `proxy.ts`; saat login `profiles.locale` disinkronkan ke cookie + redirect (`signInAction`; deep link `next` tetap memakai locale-nya); switcher tetap memperbarui URL, cookie, dan profil. **Audit bilingual:** pemindaian komponen (tidak ada teks hardcoded; satu-satunya teks di luar kamus = email transaksional English sesuai I18N-04), crawl browser 7 halaman `/id/*` + dialog (buat tugas, quick add, filter, drawer, undangan, konfirmasi hapus permanen) + halaman auth/404/offline → tidak ada string Inggris bocor; `html lang` benar. **PWA:** `manifest.ts` dilengkapi `lang`/`dir`/`categories`; service worker `taskflow-shell-v2` dirombak: precache `/en/offline` + `/id/offline` beserta aset yang direferensikan, navigasi **tidak pernah** menyimpan HTML halaman aplikasi/data task, fallback offline sesuai locale, cache versi lama dihapus; ikon 192/512/maskable + apple-touch-icon + theme-color terverifikasi; diuji nyata di build produksi (server dimatikan → halaman offline EN/ID tampil bergaya & berbahasa benar). **Aksesibilitas:** hook `useDialogFocus` (pindah fokus, trap Tab, restore fokus ke pemicu) dipakai `TaskModal`, `TaskDrawer`, overlay Members; panel Filters memindahkan fokus ke panel & mengembalikannya; audit otomatis (nama aksesibel, label, heading order, id unik, landmark, kontras teks WCAG AA) bersih di halaman auth, board/list/my/members/settings/trash/detail + semua dialog/drawer. **Design QA:** matriks overflow 9 rute × 4 breakpoint (390/820/1024/1440) tanpa overflow; screenshot login desktop/mobile (EN & ID), board desktop ID, board tablet landscape 1024, settings desktop; total unit test **32** (baru: `tests/sw.test.ts` 4 test); `db:check` tetap 171 cek. Data uji & locale profil dikembalikan ke kondisi seed. **Catatan:** Lighthouse tidak tersedia di aplikasi desktop native (audit aksesibilitas dilakukan via skrip in-page); uji install PWA di perangkat fisik/Safari iOS & pembaca layar nyata tetap item Tahap 9; ukuran target sentuh mengikuti Editorial Desk (bukan semua 44px). |
| 9 | Selesai lokal (23 Des 2026) — deploy production **belum** | **Testing:** unit test Vitest naik ke **45 test / 8 file** (baru: `next-path`, `secrets`, `hardening`, `sw`); `scripts/db-check-members.mjs` ditambah 2 cek PERM-28 → total `npm run db:check` = 22 + 47 + 97 + 7 = **173 cek lulus**; **Playwright E2E** dipasang (`@playwright/test` + Chromium) dengan **10 test / 5 spec** (`npm run e2e`: auth/route guard, board/filter/search/sort/create/quick add, drawer edit/Trash restore/permanent delete, read-only vs assignee, undangan dev-link → terima → keluarkan, realtime dua sesi + drawer conflict banner, mobile FAB/sheet/bahasa, login mengikuti locale profil) — semua lulus; `scripts/perf-check.mjs` (`npm run perf:check`) pada 2.000 task: 5 jalur query median 279–412 ms (< 500 ms) + pagination 50+50 tanpa overlap. **Hardening keamanan** (review agen `security-engineer`, tanpa temuan High/Critical): `resolveOrigin` memprioritaskan `NEXT_PUBLIC_APP_URL` (host-header poisoning), cookie `Secure` di production (Supabase, `NEXT_LOCALE`, `tf_today`), normalisasi locale di guard/`loginHref`, allow-list `type` OTP di `/auth/confirm`, resend undangan memakai email dari DB (bukan form), sanitasi control-character pada nama & subjek email, header `Cross-Origin-Opener-Policy` + `X-DNS-Prefetch-Control`, **CSP production** (default-src 'self'; connect-src origin app + Supabase https/wss; object-src 'none'; frame-ancestors 'self') + HSTS; probe open-redirect `/%5Cevil.com/board` → 404; `npm audit` 0 vulnerability; guardrail test rahasia/XSS. Diverifikasi di build production: header lengkap, login Secure cookie di localhost, realtime di bawah CSP tanpa error. **Dokumen:** [testing.md](./testing.md) (termasuk matriks traceability PERM-01..40), [deployment.md](./deployment.md) (runbook production, backup/rollback, monitoring, rate limit), [uat-checklist.md](./uat-checklist.md). **Belum (butuh kredensial/akses pemilik):** project Supabase production + migrasi, Vercel production + domain, Resend/SMTP kustom + uji email nyata, GitHub remote/CI, UAT pengguna, uji install PWA perangkat fisik/Safari iOS & screen reader nyata, nonce CSP (tradeoff `'unsafe-inline'` didokumentasikan). |
