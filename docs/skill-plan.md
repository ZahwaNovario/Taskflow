# Skill Research & Efficiency Plan — Taskflow

Dokumen kerja untuk meriset dan memakai skill secara bertahap, menjaga kualitas (anti-AI-slop), dan menekan pemborosan token.

## 1. Aturan Dasar

- **Cek skill internal yang diiklankan sesi lebih dulu** (`browser`, `opencode`, `report`, dan resource resmi Figma MCP saat memakai Figma). Jangan scan folder skill secara manual.
- **Riset eksternal bersifat read-only.** Kandidat skill dari GitHub/web tidak boleh dipasang, di-clone, dijalankan, atau dimuat dengan tool `skill` sebelum dievaluasi dan disetujui eksplisit oleh user (lihat `AGENTS.md` global).
- **Just-in-time.** Riset skill saat tahap yang membutuhkannya dimulai; jangan meriset semua tahap di awal.
- **Jangan instal otomatis.** Jika kandidat lolos evaluasi, tunjukkan Approval Gate (repo, commit SHA, lisensi, file, risiko, skor) dan tunggu keputusan user.
- **Catat hasil.** Setiap kandidat yang dievaluasi dicatat di audit ledger skill (report_id, commit SHA, status) dan ringkasannya ditambahkan ke tabel di Bagian 3.

## 2. Alur Per Tahap

| Tahap | Kebutuhan skill/kapabilitas | Sumber yang dipakai lebih dulu | Riset tambahan saat tahap dimulai | Status |
|---|---|---|---|---|
| 0 — PRD & arsitektur | Product framing, data model, arsitektur, keamanan | Agent internal (`product-discovery`, `database-engineer`, `security-engineer`) + dokumen ini | Tidak ada skill eksternal yang diperlukan | Selesai — tidak ada kandidat eksternal diriset/dipasang |
| 1 — UI/UX Design Figma | Membuat file, variabel, komponen, prototype di Figma | **Wajib** baca skill resmi Figma MCP via resource: `figma-use` sebelum `use_figma`, `figma-generate-design` untuk generate desain, `figma-generate-library` bila membangun library; `get_figma_skill` bila resource tidak tersedia | Bila skill resmi kurang (mis. butuh prinsip desain/anti-slop), baru discovery kandidat skill desain | Selesai (22 Des 2026) — 3 kandidat dievaluasi (`001` needs_review 77.5, `002` accepted 87.5, `003` rejected), 2 kandidat belum dievaluasi; **tidak ada yang diinstal** (approval `not_requested`). Kuota tool native Figma plan Starter habis → desain memakai kit HTML/CSS + capture `generate_figma_design` + prototipe lokal. FigCraft ditunda untuk proyek lain. Lihat §3 & §6. |
| 2 — Fondasi proyek | Next.js App Router, Tailwind, shadcn/ui, PWA, i18n | Agent `frontend-engineer` + dokumentasi resmi | Riset kandidat skill Next.js/React best practices dan web design guidelines secukupnya | Selesai (22 Des 2026) — tidak ada skill eksternal baru diriset/diinstal; kebutuhan tercukupi oleh agent internal + kit desain Tahap 1. Kandidat `002` tetap belum diinstal (menunggu keputusan user; tidak wajib untuk Tahap 2). |
| 3 — DB, auth, workspace | Supabase Auth, `@supabase/ssr`, PostgreSQL, migrasi | Agent `database-engineer`/`backend-engineer` + dokumentasi resmi | Riset kandidat skill Supabase/Postgres bila agent internal kurang | Selesai (23 Des 2026) — tidak ada skill eksternal baru; tercukupi agent internal + dokumentasi resmi Supabase/@supabase/ssr. Migrasi, RLS, auth, onboarding & cek `db:check` lulus. |
| 4 — Member & undangan | RPC SQL, email deliverability, keamanan token | Dokumentasi Supabase/Resend + `security-engineer` | Tidak ada skill baru kecuali diperlukan | Selesai (23 Des 2026) — tidak ada skill eksternal baru; adapter email Resend/dev ditulis manual. `db:check` 67 cek lulus; E2E browser alur undangan & member diverifikasi. |
| 5 — Task core & RBAC | RLS, fungsi `SECURITY DEFINER`, test izin | Agent `backend-engineer`, `database-engineer`, `security-engineer` | Riset kandidat skill security/RLS bila diperlukan | Selesai (23 Des 2026) — tidak ada skill eksternal baru; RPC/RLS/tes izin ditulis manual. `db:check` 164 cek lulus; E2E browser list/detail/activity diverifikasi. |
| 6 — Board, list, produktivitas | Drag & drop aksesibel, performa frontend, UX responsif | Agent `frontend-engineer` + dokumentasi dnd-kit/Next.js | Kandidat skill aksesibilitas/frontend performance bila perlu | Selesai (23 Des 2026) — tidak ada skill eksternal baru; drag & drop memakai HTML5 DnD native dengan fallback field Status di drawer. `npm run check` 27 test lulus; E2E browser & visual 390/820/1024/1440 diverifikasi. |
| 7 — Trash & realtime | Supabase Realtime + RLS, state sync | Dokumentasi resmi + agent backend/frontend | Tidak ada skill baru kecuali diperlukan | Selesai (23 Des 2026) — tidak ada skill eksternal baru; Realtime Postgres Changes + RLS sesuai dokumentasi Supabase. `db:check` 171 cek lulus; E2E browser Trash & realtime diverifikasi. |
| 8 — Bilingual, PWA, polish | Audit UI, aksesibilitas, instalabilitas PWA | Checklist di PRD + browser tool | Kandidat skill web design guidelines/accessibility untuk design QA | Selesai (23 Des 2026) — tidak ada skill eksternal baru; audit bilingual, aksesibilitas, PWA & overflow dilakukan manual + skrip browser in-page (Lighthouse tidak tersedia di desktop app native). `npm run check` 32 test lulus; SW diuji unit & di browser produksi. |
| 9 — Testing, hardening, deploy | Review keamanan, test E2E, deployment | Agent `security-engineer`, `test-engineer`, `code-reviewer` + skill internal `report` bila relevan | Kandidat skill security review/testing bila agent internal kurang | Selesai lokal (23 Des 2026) — review read-only oleh agen `security-engineer` (tanpa temuan High/Critical; tindak lanjut diperbaiki); tidak ada skill eksternal baru. E2E Playwright (10 test), unit 45 test, `db:check` 173 cek, perf 2.000 task lulus. Deploy production (Supabase production/Vercel/Resend/UAT) menunggu kredensial/akses pemilik. |

Catatan: nama skill resmi Figma di atas adalah skill yang disediakan server Figma MCP melalui resource (`skill://figma/...`), bukan skill eksternal yang perlu diinstal.

## 3. Kandidat Eksternal (diisi saat riset)

| Tahap | Kandidat | Repo / commit | report_id | Rekomendasi | Approval | Catatan |
|---|---|---|---|---|---|---|
| 1 | `frontend-design-review` | `microsoft/skills` | `TF-SKILL-20261222-001` | needs_review (77.5) | not_requested | Ada temuan yang butuh review manual; laporan: `docs/skill-evals/TF-SKILL-20261222-001.json` |
| 1 | `frontend-design` | `anthropics/skills` | `TF-SKILL-20261222-002` | **accepted** (87.5) | not_requested | Satu-satunya kandidat yang memenuhi syarat Approval Gate; manifest `TF-MAN-20261222-002`, SHA-256 lengkap (2 file). **Belum diinstal** — menunggu persetujuan eksplisit user. Laporan: `docs/skill-evals/TF-SKILL-20261222-002.json` |
| 1 | `web-design-guidelines` | `vercel-labs/agent-skills` | `TF-SKILL-20261222-003` | rejected (not_scored) | not_requested | HB-01 gagal (lisensi). Laporan: `docs/skill-evals/TF-SKILL-20261222-003.json` |
| 1 | `design-review` | `HugoLopes45/design-skills` | — | belum dievaluasi | — | Tidak jadi dipakai karena Figma path terbatas di plan Starter |
| 1 | `ui-review` | `arla6ka/design.how` | — | belum dievaluasi | — | Idem |

Catatan: keputusan user (22 Des 2026) — skill tidak diinstal untuk sekarang; FigCraft (open-source Figma alternative, alpha) dipertimbangkan untuk proyek lain, bukan proyek ini.

## 4. Guardrail Anti-AI-Slop

**Visual & UX**
- Tampilan mengikuti file Figma dan token yang disetujui; shadcn/ui dipakai sebagai primer, bukan alasan untuk tampilan default yang generik.
- Tidak ada gradien dekoratif acak, glassmorphism berlebihan, emoji sebagai ikon, badge/pill tanpa makna, atau kartu berlapis tanpa alasan.
- Satu aksi primer per view; hierarki jelas; whitespace cukup; ikon konsisten dari `lucide-react`.
- Tidak ada data palsu (statistik, testimoni, logo perusahaan) dan tidak ada lorem ipsum di desain/implementasi.
- Copy konkret dan manusiawi: hindari kata klise seperti "unlock", "seamless", "revolutionize", "supercharge". Gunakan istilah produk yang konsisten: task, assignee, owner, member, Trash.
- Teks Inggris dan Indonesia sama-sama natural, bukan terjemahan kaku; panjang teks dicek agar tidak merusak layout.
- Semua state (loading, empty, error, read-only, sukses) dirancang, bukan hanya happy path.
- Design QA: bandingkan screenshot implementasi dengan Figma di mobile, tablet, desktop sebelum menandai selesai.

**Kode**
- Tulis kode sesederhana yang memenuhi kebutuhan; tidak ada abstraksi, layer, atau dependency yang belum diperlukan.
- Ikuti pola yang sudah ada di repo; jangan membuat pola paralel untuk hal yang sama.
- TypeScript strict, validasi Zod di boundary, error yang bisa dipetakan ke i18n, tanpa `any` yang tidak perlu.
- Perubahan otorisasi wajib punya test izin; perubahan UI wajib dicek di tiga breakpoint.
- Jangan menyalin kode dari internet/skill tanpa memahami dan menyesuaikannya dengan konvensi repo.

## 5. Aturan Hemat Token

- **Baca bertarget**: gunakan `grep` untuk menemukan bagian, lalu baca file/halaman yang relevan saja; jangan memuat ulang seluruh dokumen panjang ke konteks bila cukup merujuk path-nya.
- **Ringkas di chat**: laporkan hasil dan keputusan, bukan seluruh isi file atau log tool. Output besar cukup disimpan/diringkas.
- **Batch pekerjaan independen** dalam satu panggilan; hindari bolak-balik tool untuk hal sepele.
- **Satu riset untuk satu kebutuhan**: cek kandidat yang sudah ada di tabel sebelum mencari ulang; jangan fetch seluruh repo kandidat—ambil file yang relevan saja.
- **Subagent dengan brief sempit**: beri konteks minimum yang cukup, minta ringkasan hasil, bukan dump.
- **Progressive disclosure**: muat skill saat dipakai; jangan memuat semua skill di awal. Jangan mengulang riset yang sudah tercatat.
- **Dokumen tetap ramping**: update bagian yang berubah, jangan menulis ulang dokumen dari nol tanpa alasan.
- **Hindari iterasi UI buta**: desain dari Figma dan cek screenshot sekali per perubahan bermakna, bukan coba-coba warna/spacing berulang.

## 6. Log Riset

| Tanggal | Tahap | Aksi | Hasil |
|---|---|---|---|
| 22 Des 2026 | 0 | Cek skill internal sesi (`browser`, `opencode`, `report`); tidak ada skill desain/coding/security eksternal yang terpasang | Tahap 0 tidak membutuhkan skill eksternal; riset eksternal dimulai di Tahap 1/2 sesuai kebutuhan |
| 22 Des 2026 | 1 | Baca skill resmi Figma MCP; buat file `Taskflow — Product Design (MVP)` (plan Starter, 3 halaman); capture 47 frame via `generate_figma_design` | File Figma berisi 47 frame editable + node ID di `design/figma-capture.json`; tool native (variabel/komponen/prototype link) diblokir kuota Starter → prototipe klik ada di `design/prototype.html`; desain disetujui untuk dilanjutkan (keputusan user: lanjut Tahap 2, FigCraft hanya untuk proyek lain) |
| 22 Des 2026 | 1 | Discovery + evaluasi read-only kandidat skill desain (GitHub REST + raw content, commit di-pin) | 3 laporan di `docs/skill-evals/` (`001` needs_review, `002` accepted, `003` rejected); tidak ada instalasi; 2 kandidat tidak dievaluasi |
| 22 Des 2026 | 2 | Scaffold Next.js 16.5.3 + Tailwind v4 + shadcn/ui + next-intl 4 + PWA; tanpa skill eksternal baru | `npm run check` & `npm run build` lulus; shell responsif & bahasa (cookie `NEXT_LOCALE`) diverifikasi di 390/768/1024/1440; SW & manifest aktif di build produksi |
| 23 Des 2026 | 3 | Setup Supabase Cloud dev (`taskflow-dev`, ref `fxjsudsxrbzlcuknddre`, region Seoul) atas persetujuan user; migrasi `identity_workspace_foundation` (di-`db push --yes` setelah konfirmasi user); auth + onboarding + protected routes | `npm run db:check` 22/22 lulus; E2E browser: login salah/benar, owner vs member (Trash owner-only), signup → verifikasi token hash → onboarding → logout/login, ganti bahasa EN↔ID + `profiles.locale` tersinkron; seed dev 5 user. Tanpa skill eksternal baru. |
| 23 Des 2026 | 4 | Migrasi `invitations_members` + `invitation_function_fixes` (masing-masing setelah konfirmasi user); halaman Members, Settings, undangan `/[locale]/invite/[token]`; adapter email Resend/dev | `db:check` 67/67 lulus (22 + 45); E2E browser alur undang/resend/cabut/terima/keluarkan anggota + settings owner vs member; data uji dibersihkan. Tanpa skill eksternal baru. |
| 23 Des 2026 | 5 | Migrasi `tasks_activity` + perbaikan `task_function_fixes` (masing-masing setelah konfirmasi user); RPC task + activity, `remove_workspace_member` dengan unassign; server actions + Zod; halaman `/list` dan `/tasks/[id]` | `db:check` 164/164 lulus (22 + 45 + 97; bug three-valued logic `update_task` ditemukan & diperbaiki lewat `db:check`); `npm run check` 17 test lulus; `npm run build` lulus; E2E browser create/edit creator–assignee–owner/read-only/hapus ke Trash/owner lihat task Trash vs member 404/EN–ID/breakpoint 390–820–1440; data uji dibersihkan ke kondisi seed. Tanpa skill eksternal baru. |
| 23 Des 2026 | 6 | Tanpa migrasi DB. Halaman nyata `/board`, `/my`, `/list` + toolbar filter/pencarian/sort, drag & drop desktop, quick add, Load more, indikator overdue/due today, task drawer/sheet (`getTaskDetailAction` + `TaskDetailClient` embedded), cookie `tf_today` + `TodaySync` | Unit test filter/tanggal (`task-filters.test.ts`) → 27 test lulus; `npm run build` lulus; `db:check` tetap 164 lulus; E2E browser: quick chip & counts, kombinasi filter status/prioritas/assignee, pencarian judul+deskripsi case-insensitive, 4 sort, Load more (56 kartu/63 baris), drag & drop + activity, drawer edit/delete/Esc, quick add kolom & FAB, read-only & assignee lock, `/my`, `/id`, breakpoint 390/820/1024/1440 tanpa overflow, console bersih; data uji dibersihkan. Tanpa skill eksternal baru. |
| 23 Des 2026 | 7 | Migrasi `realtime_tasks` (setelah konfirmasi user: publikasi `supabase_realtime` + replica identity full); halaman `/trash` owner-only (restore, hapus permanen, konfirmasi, Load more); `RealtimeSync` (Postgres Changes + `setAuth` sebelum join) + reload drawer/konflik izin; `scripts/db-check-realtime.mjs` | `db:check` 171/171 lulus (22 + 45 + 97 + 7 termasuk PERM-39); unit test `formatRelative` → 28 test; `npm run build` lulus; E2E browser: restore/hapus permanen/cascade/empty state, realtime INSERT/UPDATE board & drawer (banner "changed in another session" + activity), Trash realtime, fokus memicu resync, member dialihkan dari `/trash`, `/id/trash`, visual 390/1440, console bersih; data uji dibersihkan. Tanpa skill eksternal baru. |
| 23 Des 2026 | 8 | Tanpa migrasi DB. Deterministik `/` (cookie/en), sinkronisasi `profiles.locale` saat login → cookie + redirect; SW `taskflow-shell-v2` (precache offline + aset, tanpa cache HTML aplikasi, fallback per locale); manifest dilengkapi; hook `useDialogFocus` untuk modal/drawer/overlay + fokus panel Filters; audit EN/ID & aksesibilitas & overflow 3 breakpoint; `tests/sw.test.ts` | `npm run check` 32 test lulus; `npm run build` lulus; `db:check` tetap 171 lulus; crawl `/id/*` + dialog tanpa string Inggris bocor; audit aksesibilitas otomatis bersih di semua halaman & overlay; fokus trap/restore terverifikasi; 9 rute × 4 breakpoint tanpa overflow; SW produksi aktif + cache offline EN/ID + uji server dimatikan menampilkan halaman offline bergaya; screenshot login EN/ID desktop/mobile, board ID desktop, board 1024, settings desktop; data uji & locale profil direset. Tanpa skill eksternal baru. |
| 23 Des 2026 | 9 | Tanpa migrasi DB. Review keamanan agen `security-engineer` (read-only) + perbaikan: origin kanonik, cookie Secure, normalisasi locale, allow-list OTP, resend pakai email DB, sanitasi nama/subjek, COOP/DNS header, CSP+HSTS production; unit test 45; `db:check` 173 (PERM-28 ditambah); Playwright E2E 10 test; `perf-check` 2.000 task; dokumen `testing.md`, `deployment.md`, `uat-checklist.md` | `npm run check` 45 test lulus; `npm run build` lulus; `npm run db:check` 22+47+97+7 = 173 lulus; `npm run e2e` 10/10 lulus (3,5 mnt); `npm run perf:check` 5/5 jalur < 500 ms (median 279–412 ms) + pagination ok; `npm audit` 0 vulnerability; verifikasi header CSP/COOP/HSTS + login Secure cookie + realtime di bawah CSP pada build production; probe open-redirect 404. **Belum:** Supabase production/Vercel/Resend+SMTP/GitHub CI/UAT/perangkat fisik — menunggu kredensial & akses pemilik. Tidak ada skill eksternal baru; agen internal `security-engineer` dipakai (satu percobaan pertama gagal "Not found", percobaan kedua berhasil). |
