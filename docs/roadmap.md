# Roadmap — Taskflow

Rencana pengembangan MVP dan backlog setelahnya. Status implementasi saat ini dirangkum di [README.md](../README.md).

| | |
|---|---|
| Versi | 1.0 |
| Dokumen terkait | [PRD.md](./PRD.md) · [permissions.md](./permissions.md) · [data-model.md](./data-model.md) · [architecture.md](./architecture.md) |

## 1. Milestone

| Milestone | Fokus | Tahap |
|---|---|---|
| M0 — Fondasi dokumen | PRD, izin, data model, arsitektur, roadmap | 0 |
| M1 — Desain & kerangka aplikasi | Kit desain Editorial Desk, app shell bilingual responsif, preview deploy | 1–2 |
| M2 — Tim & task aman | Auth, workspace, undangan/member, task core + RBAC + activity log | 3–5 |
| M3 — MVP fungsional | Board/list, filter & pencarian, Trash, realtime, bilingual, PWA | 6–8 |
| M4 — Siap pilot | Regression izin, E2E, hardening keamanan, production, UAT | 9 |

## 2. Ringkasan tahapan

| Tahap | Nama | Output kunci |
|---|---|---|
| 0 | PRD & desain teknis | `PRD.md`, `permissions.md`, `data-model.md`, `architecture.md`, `roadmap.md` |
| 1 | Desain Editorial Desk | Token, komponen, 47 frame di Figma + HTML, prototipe interaktif (`design/`, `docs/design/`) |
| 2 | Fondasi & app shell | Next.js 16 + Tailwind v4 + next-intl (en/id), shell responsif, PWA, unit test, CI |
| 3 | Database, auth & workspace | Migrasi fondasi + RLS, Supabase Auth, onboarding, seed dev, `db:check` |
| 4 | Member & undangan | RPC undangan/member, adapter email Resend/dev, halaman Members/Settings/Invite |
| 5 | Task core, RBAC & activity | Migrasi `tasks`/`task_activities`, RPC task/Trash, server action + Zod, halaman detail |
| 6 | Board, list & produktivitas | Board 3 kolom, My tasks, list + sort, filter/pencarian, quick add, drawer/sheet, overdue |
| 7 | Trash & realtime | Trash owner-only (restore/hapus permanen), Supabase Realtime + resync/konsistensi |
| 8 | Bilingual, PWA & polish | Audit EN/ID, service worker offline per bahasa, aksesibilitas/focus trap, QA 3 breakpoint |
| 9 | Testing, hardening & deploy | E2E Playwright, perf check, security hardening, runbook deploy, backup/rollback, UAT checklist |

## 3. Definition of Done per perubahan

- Perilaku sesuai PRD dan [permissions.md](./permissions.md); perubahan aturan memperbarui dokumen.
- Test relevan ditambahkan dan lulus (unit / RPC / E2E).
- Teks UI tersedia di `en` dan `id`; tidak ada string hardcoded.
- Tampilan dicek di mobile (<768px), tablet (768–1023px), dan desktop (≥1024px); tanpa overflow.
- Aksi tanpa izin tidak tampil di UI dan tetap ditolak server/database.
- Lint, typecheck, dan build lulus.
- Tidak ada secret atau data sensitif yang masuk repo.
- Dokumen (`docs/`) diperbarui bila perilaku atau arsitektur berubah.

## 4. Fase 2 — backlog

Urutan usulan setelah MVP tervalidasi (bukan komitmen). Fitur Fase 2 tidak dikerjakan tanpa pembaruan PRD/permissions lebih dulu.

1. **Komentar & mention** di task.
2. **Notifikasi in-app** untuk assignment, mention, dan perubahan task terkait.
3. **Checklist/subtask** di dalam task.
4. **Project/list** untuk mengelompokkan task.
5. **Reminder due date** (email/push).
6. **Attachment** (Supabase Storage dengan batas ukuran/tipe).
7. **Recurring task & template**.
8. **Multi-assignee**.
9. **Transfer ownership** dan **multi-workspace + switcher**.
10. **Lokalisasi email transaksional**.
11. **Offline sync / PWA offline data**, calendar view, export, dark mode.

## 5. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Scope creep dari fitur Fase 2 | Gate per tahap dan daftar non-goals di PRD |
| Bug izin lolos ke UI | Test PERM di database + review izin di setiap perubahan |
| Desain tidak sinkron dengan implementasi | Handoff token/komponen di `docs/design/` + QA 3 breakpoint |
| Email undangan tidak terkirim | Mode dev (tautan lokal) + verifikasi domain/Resend + SMTP kustom sebelum pilot |
| Perbedaan perilaku PWA antar-browser | Uji Chrome/Android dan Safari iOS; tetap sediakan web responsif |
