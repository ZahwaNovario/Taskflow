# Testing & QA — Taskflow

| | |
|---|---|
| Versi | 1.0 (Tahap 9) |
| Status | Strategi test aktual + matriks traceability izin |
| Dokumen terkait | [permissions.md](./permissions.md) · [roadmap.md](./roadmap.md) · [deployment.md](./deployment.md) · [uat-checklist.md](./uat-checklist.md) |

## 1. Perintah

```bash
npm run check        # lint + typecheck + unit test (Vitest) — 49 test / 9 file
npm run test         # Vitest saja (cepat, tanpa network)
npm run e2e          # Playwright E2E (menjalankan dev server sendiri di :3000)
npm run db:check     # cek RLS, izin, RPC, realtime terhadap project Supabase dev (22 + 47 + 97 + 7 = 173 cek)
npm run perf:check   # uji performa & pagination pada 2.000 task di workspace sementara
npm run build        # build production (wajib lulus sebelum deploy)
```

- `db:check` dan `perf:check` memakai kredensial di `.env.local` (`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_PASSWORD` tidak dipakai skrip) dan **selalu membersihkan** user/workspace/task sementara di blok `finally`. Jangan diarahkan ke project production.
- `e2e` default menjalankan `npm run dev` (agar tautan undangan mode dev tersedia) dengan Playwright Chromium; `webServer.reuseExistingServer: false` sehingga port 3000 harus bebas. Set `E2E_BASE_URL` untuk menjalankan terhadap server lain (alur undangan butuh mode dev atau Resend aktif).
- Semua tes memakai timezone UTC (`timezoneId: "UTC"`) agar perhitungan overdue/due today deterministik.

## 2. Unit test (Vitest) — 9 file, 49 test

| File | Cakupan |
|---|---|
| `tests/messages.test.ts` | Paritas key & placeholder ICU `messages/en.json` ↔ `messages/id.json`, tidak ada string kosong |
| `tests/nav.test.ts` | Aturan navigasi (Trash owner-only, bottom bar 4 item, href unik) |
| `tests/tasks.test.ts` | Validasi form task (judul, deskripsi, enum, tanggal kalender, assignee UUID), pemetaan error RPC, format tanggal/daftar/relatif (`Intl`) |
| `tests/task-filters.test.ts` | Parsing/serialisasi filter URL (`q`, `quick`, `priority`, `status`, `assignee`, `sort`, `page`), ekspresi pencarian PostgREST + escape, `dueInfo` overdue/today/done |
| `tests/next-path.test.ts` | `safeNextPath` (open-redirect guard), `isLocale`, `loginHref` |
| `tests/hardening.test.ts` | `resolveOrigin` (NEXT_PUBLIC_APP_URL menang atas header), sanitasi nama (control char/whitespace) |
| `tests/secrets.test.ts` | Tidak ada secret server-only (`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, dll.) di luar modul `server-only`; hanya 3 var `NEXT_PUBLIC_*`; tidak ada `dangerouslySetInnerHTML`/`eval`; modul server tidak diimpor komponen client |
| `tests/sw.test.ts` | Logika `public/sw.js` dalam sandbox: precache offline + aset, navigasi tidak di-cache, fallback offline per locale, cache-first aset, non-GET/cross-origin diabaikan, pembersihan cache lama |
| `tests/members-limits.test.ts` | Guard undangan: hitungan undangan pending (abaikan kedaluwarsa/revoked), batas maksimum 20 pending per workspace, cooldown resend 60 detik |

## 3. Database / RPC (`npm run db:check`) — 173 cek

| Skrip | Cek | Cakupan |
|---|---|---|
| `scripts/db-check.mjs` | 22 | Anon tanpa akses, isolasi antar-workspace, owner-only rename, `ALREADY_IN_WORKSPACE`, `INVALID_INPUT`, larangan DML langsung, update profil via RPC |
| `scripts/db-check-members.mjs` | 47 | Undangan owner-only (create/rotate/revoke/list), validasi email/expiry/hash, preview anon tanpa hash, direktori email owner/self, **PERM-28 pending invite tanpa akses**, `EMAIL_MISMATCH`, `ALREADY_MEMBER`, `ALREADY_PENDING`, rotasi membunuh token lama, undangan kedaluwarsa/dicabut tidak bisa diterima, `ALREADY_ACCEPTED`, `ALREADY_IN_WORKSPACE`, larangan hapus member non-owner/owner, anggota terhapus kehilangan akses RPC/baca |
| `scripts/db-check-tasks.mjs` | 97 | PERM-01..27 (task/Trash/keanggotaan), PERM-36..37 (DML langsung ditolak), PERM-40 (lock dua mutasi bersamaan), isolasi lintas workspace, RLS task + activity, soft delete/restore/hapus permanen + cascade, pagination/limit/visibilitas activity, unassign saat member dikeluarkan (aktif + Trash), re-invite memulihkan hak creator, anon ditolak |
| `scripts/db-check-realtime.mjs` | 7 | Channel Postgres Changes dua sesi: member menerima INSERT/UPDATE dari sesi lain, member tidak menerima event saat task dipindah ke Trash (RLS), non-member tidak menerima event, member dikeluarkan berhenti menerima event (PERM-39), akses REST hilang |

Catatan: `db-check-realtime.mjs` butuh WebSocket (Node 26) dan menunggu ±1,5 dtk setelah `SUBSCRIBED` sebelum mutasi pertama (otorisasi RLS Postgres Changes menempel sedikit setelah status subscribed). Jika jaringan memblokir WebSocket, jalankan `db-check` lain secara terpisah.

## 4. E2E Playwright — 10 test / 5 spec

Dijalankan dengan Chromium headless terhadap dev server. Setiap test memakai context browser baru; baseline dev (5 user seed, workspace "Studio North", tanpa task/undangan, `profiles.locale = en`) direset lewat Supabase admin di `beforeEach`/`afterAll`.

| Spec | Test | Cakupan |
|---|---|---|
| `e2e/auth.spec.ts` | 3 | Redirect anonim ke login + `next`, error password salah, login/logout, member tanpa nav Trash & redirect dari `/trash`, owner melihat Trash kosong |
| `e2e/tasks.spec.ts` | 3 | Board counts + indikator overdue/due today, quick chip, panel filter (prioritas + assignee + hitungan match), pencarian judul/deskripsi, My tasks, list default order + sort priority/newest, create dialog (validasi + simpan), quick add kolom; drawer edit (judul/status/prioritas/assignee) + activity, Move to Trash, Trash restore, hapus permanen (cascade dicek di DB); read-only member vs assignee (lock assignee, tanpa tombol Trash, hanya kartu assigned yang draggable) |
| `e2e/invite-members.spec.ts` | 1 | Validasi undangan (kosong/anggota), mode dev menampilkan tautan undangan, invitee (user sementara) login → terima undangan → jadi member → `/trash` dialihkan, owner melihat 6 orang & tanpa undangan pending, owner keluarkan member → 5 orang, invitee dialihkan ke onboarding |
| `e2e/realtime.spec.ts` | 1 | Dua context (Raka & Maya): task baru dari Maya muncul di board Raka tanpa reload; drawer Raka terbuka memuat ulang judul terbaru + banner "This task changed in another session" + activity setelah Maya menyimpan perubahan |
| `e2e/responsive-i18n.spec.ts` | 2 | Mobile 390×844: tanpa overflow, bottom nav + FAB, bottom sheet quick add, ganti bahasa via pill → `/id/board`, `html lang=id`, persisten setelah reload, `profiles.locale=id`; login dengan profil `id` → redirect `/id/board` + cookie `NEXT_LOCALE=id` |

## 5. Traceability PERM-01..40

Semua test case di [permissions.md](./permissions.md) §6 dipetakan ke bukti otomatis:

| ID | Bukti utama | Status |
|---|---|---|
| PERM-01 | `db-check-tasks`: owner create + `task_created` | Lulus |
| PERM-02 | `db-check-tasks`: member create `created_by=member` | Lulus |
| PERM-03 | `db-check-tasks`: creator edit semua field + activity | Lulus |
| PERM-04 | `db-check-tasks`: creator soft delete; e2e Trash flow | Lulus |
| PERM-05 | `db-check-tasks`: creator assign + assignee edit | Lulus |
| PERM-06 | `db-check-tasks`: assignee edit 5 field + aktor activity | Lulus |
| PERM-07 | `db-check-tasks`: assignee delete ditolak; e2e UI tanpa tombol hapus | Lulus |
| PERM-08 | `db-check-tasks`: assignee ganti/kosongkan assignee ditolak; e2e assignee terkunci | Lulus |
| PERM-09 | `db-check-tasks`: member lain edit/assign/delete ditolak; e2e read-only | Lulus |
| PERM-10 | `db-check-tasks`: di-unassign → edit ditolak | Lulus |
| PERM-11 | `db-check-tasks`: reassign → assignee lama ditolak, baru boleh | Lulus |
| PERM-12 | `db-check-tasks`: creator kosongkan diri tetap creator | Lulus |
| PERM-13 | `db-check-tasks`: owner edit/assign/delete task siapa pun | Lulus |
| PERM-14 | `db-check-tasks`: assign ke non-member ditolak | Lulus |
| PERM-15 | `db-check-tasks`: patch `created_by`/`workspace_id`/`deleted_at`/key asing ditolak | Lulus |
| PERM-16 | `db-check-tasks`: lintas workspace → RLS 0 baris, RPC `NOT_FOUND` | Lulus |
| PERM-17 | `db-check-tasks`: owner hapus task ber-assignee; member tidak lihat/edit; owner lihat Trash | Lulus |
| PERM-18 | `db-check-tasks`: member restore/permanent delete ditolak; e2e member ditolak dari `/trash` | Lulus |
| PERM-19 | `db-check-tasks`: restore aktif kembali + `task_restored` | Lulus |
| PERM-20 | `db-check-tasks`: hapus permanen task aktif → `TASK_NOT_DELETED` | Lulus |
| PERM-21 | `db-check-tasks`: hapus permanen task Trash → task + activity hilang; e2e UI + cek DB | Lulus |
| PERM-22 | `db-check-tasks`: owner edit task Trash → `TASK_NOT_ACTIVE` | Lulus |
| PERM-23 | `db-check-tasks`: remove member unassign aktif + Trash + activity; e2e owner keluarkan member | Lulus |
| PERM-24 | `db-check-tasks`: member terhapus ditolak semua; e2e redirect onboarding | Lulus |
| PERM-25 | `db-check-tasks`: re-invite via undangan → hak creator kembali | Lulus |
| PERM-26 | `db-check-tasks`: owner hapus diri sendiri ditolak | Lulus |
| PERM-27 | `db-check-members` + `db-check-tasks`: non-owner invite/rotate/revoke/remove/rename ditolak | Lulus |
| PERM-28 | `db-check-members`: pending invitee tidak bisa baca workspace/member/task & ditolak RPC | Lulus |
| PERM-29 | `db-check-members`: accept email sama → membership `member` | Lulus |
| PERM-30 | `db-check-members`: `EMAIL_MISMATCH` | Lulus |
| PERM-31 | `db-check-members`: expired/revoked/used/unknown ditolak | Lulus |
| PERM-32 | `db-check-members`: sudah punya workspace → `ALREADY_IN_WORKSPACE` | Lulus |
| PERM-33 | `db-check-members`: undangan pending kedua ditolak | Lulus |
| PERM-34 | `db-check-members`: rotasi token → token lama mati | Lulus |
| PERM-35 | `db-check*.mjs`: RPC anon ditolak; e2e: halaman anonim → login | Lulus |
| PERM-36 | `db-check-tasks`: INSERT/UPDATE/DELETE langsung `tasks`/`task_activities` ditolak; `db-check`: tabel lain | Lulus |
| PERM-37 | `db-check-tasks`: UPDATE/DELETE `task_activities` ditolak | Lulus |
| PERM-38 | `db-check-members`: email member lain hanya untuk owner/self | Lulus |
| PERM-39 | `db-check-realtime`: anggota dikeluarkan berhenti menerima event | Lulus (Node/WebSocket) |
| PERM-40 | `db-check-tasks`: dua mutasi bersamaan diserialisasi lock, izin basi ditolak | Lulus |

## 6. Performa (`npm run perf:check`)

Uji pada workspace sementara berisi **2.000 task aktif** (waktu round-trip nyata termasuk jaringan ke Supabase Seoul; budget PRD: median < 500 ms):

| Jalur query | min | median | max |
|---|---|---|---|
| Board column (todo, limit 50 + count exact) | 299 ms | 336 ms | 391 ms |
| List default (limit 50 + count) | 296 ms | 317 ms | 351 ms |
| List filter (priority + assignee + search) | 267 ms | 279 ms | 315 ms |
| Pencarian `needle` di 2.000 task | 300 ms | 326 ms | 337 ms |
| Quick chip counts (5 head queries paralel) | 402 ms | 412 ms | 460 ms |

Pagination: halaman 1 & 2 masing-masing 50 baris, tanpa overlap. Semua jalur di bawah budget 500 ms pada lingkungan dev ini; angka production akan dipengaruhi region Vercel ↔ Supabase dan latensi klien.

## 7. Review keamanan (Tahap 9)

Review read-only oleh agen `security-engineer` (migration SQL/RLS/RPC, server action, cookie, CSP, service worker, rahasia): **tidak ada temuan High/Critical**. Tindak lanjut yang sudah diperbaiki di kode:

- **Origin link/auth/invite**: `resolveOrigin` (`src/lib/origin.ts`) memprioritaskan `NEXT_PUBLIC_APP_URL`; header `X-Forwarded-Host` hanya fallback dev → menutup host-header poisoning. Wajib isi `NEXT_PUBLIC_APP_URL` production.
- **Cookie**: `secure` di production untuk cookie Supabase (server & browser client), `NEXT_LOCALE`, dan `tf_today` (saat HTTPS).
- **Normalisasi locale**: `requireSession`/`requireWorkspace`/`loginHref` memvalidasi locale (fallback `en`); probe `/%5Cevil.com/board` mengembalikan 404.
- **OTP type allow-list** di `/auth/confirm`; **resend undangan** selalu mengirim ke email yang tersimpan di undangan (bukan field form).
- **Sanitasi nama**: `displayName`/`workspaceName` menghapus control character & merapatkan whitespace (Zod), subjek email dibersihkan dari CR/LF.
- **Header**: ditambah `Cross-Origin-Opener-Policy: same-origin`, `X-DNS-Prefetch-Control: off`; **CSP production** (lihat `docs/architecture.md` §10) membatasi `default-src`, `connect-src` ke origin app + Supabase (`https`/`wss`), `object-src 'none'`, `base-uri`/`form-action 'self'`, `frame-ancestors 'self'`.
- **Guardrail otomatis**: `tests/secrets.test.ts`, `tests/hardening.test.ts`, `tests/next-path.test.ts`.

Risiko yang diterima / dicatat (bukan blocker MVP):

- CSP `script-src` masih memakai `'unsafe-inline'` karena Next 16 menyuntikkan inline RSC bootstrap; nonce per-request disarankan sebagai hardening lanjutan (kompleks dengan middleware next-intl). Tidak ada sink XSS saat ini (React escaping, tanpa `dangerouslySetInnerHTML`/`eval`).
- Cookie sesi `httpOnly: false` adalah konsekuensi Realtime di browser (ADR-21); dampak diperkecil oleh CSP & tidak adanya sink XSS.
- Token undangan ikut di query `next` saat verifikasi email (terlihat di histori browser/log); dimitigasi oleh entropi 256-bit, sekali pakai, hash at-rest, dan `Referrer-Policy`.
- Batas DB `p_expires_at` 30 hari, sementara aplikasi selalu membuat undangan 7 hari; rate limit aplikasi belum ada (andalkan rate limit Supabase Auth + edge/WAF saat deploy).
- `npm audit`: 0 vulnerability (production & dev) pada saat pemeriksaan.

## 8. QA manual / browser yang sudah dilakukan (Tahap 2–9)

- E2E browser tool untuk setiap tahap: auth/verifikasi/onboarding, members/undangan, task core & activity, board/list/filter/sort/load more/drag & drop/drawer/quick add, Trash/restore/hapus permanen, realtime dua sesi & konflik, bahasa EN/ID, offline PWA (server dimatikan), audit aksesibilitas in-page (nama aksesibel, label, heading, id unik, landmark, kontras teks) dan matriks overflow 9 rute × 4 breakpoint (390/820/1024/1440).
- Belum tercakup otomatis/nyata: install PWA di perangkat fisik & Safari iOS, pembaca layar nyata (NVDA/VoiceOver), zoom 200%, Lighthouse (tidak tersedia di aplikasi desktop native OpenCode), pengiriman email nyata Resend/SMTP, UAT pengguna (lihat [uat-checklist.md](./uat-checklist.md)).
