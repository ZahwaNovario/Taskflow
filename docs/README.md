# Dokumentasi Taskflow

Status proyek: **Tahap 0–9 selesai di lokal** (dokumen, desain, fondasi, auth/workspace, member & undangan, task core + activity, board/list, Trash + realtime, bilingual + PWA, testing/hardening/runbook deploy). **Go-live production belum** — menunggu kredensial/akses pemilik untuk Supabase production, Vercel, Resend/SMTP, dan UAT. Catatan pelaksanaan: [roadmap.md](./roadmap.md) bagian 8; panduan test: [testing.md](./testing.md); runbook deploy: [deployment.md](./deployment.md); checklist UAT: [uat-checklist.md](./uat-checklist.md).

## Daftar Dokumen

| Dokumen | Isi |
|---|---|
| [PRD.md](./PRD.md) | Ringkasan produk, persona, kebutuhan fungsional, alur, aturan responsif, NFR, metrik, acceptance criteria, backlog Fase 2 |
| [permissions.md](./permissions.md) | Source of truth izin: predikat, matriks, aturan per area, lapisan penegakan, test case PERM-01..40 |
| [data-model.md](./data-model.md) | ERD, tabel, constraint, index, RLS, katalog RPC, bentuk activity log, alur data penting |
| [architecture.md](./architecture.md) | Stack, struktur folder, auth, undangan, otorisasi berlapis, data/realtime, i18n, PWA, keamanan, deployment, testing, ADR, risiko teknis |
| [roadmap.md](./roadmap.md) | Milestone, 10 tahap implementasi (0–9), detail Tahap 1 Figma, Definition of Done, backlog Fase 2 |
| [testing.md](./testing.md) | Strategi test aktual: unit Vitest, `db:check` (173 cek), E2E Playwright (10 test), matriks PERM-01..40, performa 2.000 task, review keamanan & batasan |
| [deployment.md](./deployment.md) | Runbook production: env vars, Supabase production, Resend/SMTP, Vercel, smoke test, backup/rollback, monitoring, rate limiting, status item yang menunggu kredensial |
| [uat-checklist.md](./uat-checklist.md) | Checklist UAT 26 skenario + sign-off untuk pengguna/pemilik produk (belum dijalankan) |
| [handover.md](./handover.md) | Serah-terima kondisi proyek per 24 Des 2026: status, env/rahasia, perintah verifikasi, sisa pekerjaan deploy, keputusan teknis penting, peta file |
| [skill-plan.md](./skill-plan.md) | Rencana riset skill bertahap, guardrail anti-AI-slop, aturan hemat token, log riset |
| [design/README.md](./design/README.md) | Handoff desain Tahap 1 (Editorial Desk): token, komponen, layar, responsif/i18n/izin, peta Figma |
| [skill-evals/](./skill-evals/) | Laporan evaluasi kandidat skill eksternal (`TF-SKILL-20261222-001..003`); belum ada yang diinstal |
| [../AGENTS.md](../AGENTS.md) | Panduan singkat untuk agent yang bekerja di repo ini |

## Urutan Membaca

1. `PRD.md` — apa yang dibangun dan mengapa.
2. `permissions.md` — siapa boleh melakukan apa.
3. `data-model.md` — bagaimana data dan izin disimpan/ditegakkan.
4. `architecture.md` — bagaimana aplikasi disusun.
5. `roadmap.md` — urutan pengerjaan dan gate.
6. `skill-plan.md` — cara meriset skill dan menjaga kualitas.
7. `design/README.md` — sistem desain & handoff untuk implementasi UI.

## Keputusan Baseline MVP

- Nama kerja: **Taskflow**; target tim 2–10 orang; satu workspace per akun; satu owner per workspace.
- Owner akses penuh. Member bisa melihat semua task aktif dan membuat task; edit hanya task miliknya atau task yang di-assign kepadanya; hapus ke Trash hanya task miliknya. Assignee bisa edit, tidak bisa hapus atau mengganti assignee.
- Trash, restore, hapus permanen, kelola member/undangan, dan rename workspace hanya owner.
- Field task: judul, deskripsi, status (`todo`, `in_progress`, `done`), prioritas (`low`, `medium`, `high`), assignee (maks. 1, opsional), due date (tanggal, opsional).
- Fitur MVP: auth email, invite via email, board + list + search/filter, My Tasks & quick filter, activity log, Trash & restore, realtime, quick add, drag & drop desktop + status picker mobile, PWA installable, bilingual English (default) / Indonesia.
- Stack: Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui + Supabase (Postgres, Auth, Realtime, RLS) + `next-intl`; npm; Supabase Cloud untuk development (tanpa Docker lokal).
- Responsif untuk mobile (<768px), tablet (768–1023px), desktop (≥1024px); desain Editorial Desk dibuat pada Tahap 1 (kit HTML/CSS + 47 frame Figma hasil capture; lihat `docs/design/README.md`).
- Di luar MVP: komentar, notifikasi, subtask/checklist, project/list, reminder, attachment, recurring/template, multi-assignee, transfer ownership, multi-workspace, offline sync, lokalisasi email.

## Aturan Update Dokumen

- Perubahan aturan izin harus mengubah `permissions.md` lebih dulu, lalu menyesuaikan PRD/data model/architecture.
- Perubahan skema/RPC harus konsisten di `data-model.md`, `architecture.md`, dan migrasi SQL.
- Setiap tahap yang selesai dicatat di `roadmap.md`; hasil riset skill dicatat di `skill-plan.md`.
- Dokumen ditulis dalam Bahasa Indonesia; label UI dan nama teknis tetap dalam bahasa Inggris.
