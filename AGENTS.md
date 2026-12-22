# Taskflow — Project Agent Guide

## Start Here

- Status: **Tahap 0–9 selesai di lokal**; go-live production menunggu kredensial/akses pemilik (Supabase production, Vercel, Resend/SMTP, UAT). Lihat [docs/roadmap.md](docs/roadmap.md) bagian 8, [docs/testing.md](docs/testing.md), [docs/deployment.md](docs/deployment.md), [docs/uat-checklist.md](docs/uat-checklist.md).
- **Cara kerja:** kerjakan satu tahap, **berhenti di akhir tahap, dan laporkan progress** sebelum lanjut ke tahap berikutnya.
- Baca [docs/README.md](docs/README.md) untuk urutan dokumen. Jangan memuat semua dokumen panjang sekaligus; baca bagian yang relevan dengan tugas.
- Source of truth: [docs/permissions.md](docs/permissions.md) untuk izin, [docs/data-model.md](docs/data-model.md) untuk skema/RPC, [docs/architecture.md](docs/architecture.md) untuk keputusan teknis, [docs/PRD.md](docs/PRD.md) untuk perilaku produk, [docs/design/README.md](docs/design/README.md) + `design/kit/tokens.css` (disalin ke `src/app/globals.css`) untuk desain. Frame Figma hanya referensi visual (keterbatasan plan Starter); FigCraft tidak dipakai di proyek ini.

## Aturan Produk yang Tidak Boleh Dilanggar

- Role global hanya `owner` dan `member`; tepat satu owner per workspace; satu akun satu workspace di MVP.
- Member boleh membuat task dan melihat semua task aktif. Edit hanya untuk owner, creator, atau assignee. Hapus ke Trash hanya owner atau creator. Assignee tidak boleh menghapus atau mengganti assignee.
- Hanya owner yang boleh melihat Trash, restore, hapus permanen, mengelola member/undangan, dan mengganti nama workspace.
- Izin ditegakkan di server + database (RPC `SECURITY DEFINER` + RLS). UI yang menyembunyikan tombol bukan pengaman. Tabel aplikasi tidak boleh menerima DML langsung dari client.
- `service_role` key dan secret lain hanya di server; tidak pernah di kode client atau variabel `NEXT_PUBLIC_*`.
- Semua teks UI harus tersedia dalam `en` (default) dan `id`; tidak ada teks hardcoded.
- Responsif wajib untuk **mobile (<768px), tablet (768–1023px), desktop (≥1024px)**; tablet portrait dan landscape ikut dicek.
- Jangan menambah fitur Fase 2 (komentar, notifikasi, project, subtask, dll.) tanpa persetujuan user dan pembaruan PRD/izin lebih dulu.
- Setiap perubahan perilaku/arsitektur memperbarui dokumen terkait di PR yang sama.

## Desain dan Kode

- Desain berasal dari sistem **Editorial Desk** Tahap 1 (`docs/design/`, `design/kit/`, frame Figma). Sebelum memakai tool Figma, baca skill resmi Figma MCP yang diwajibkan lebih dulu.
- Ikuti token dan komponen Figma; jangan menciptakan warna, spacing, atau komponen di luar token tanpa persetujuan.
- Hindari AI slop: tidak ada gradien dekoratif acak, emoji sebagai ikon, data palsu, lorem ipsum, copy klise, atau shadcn default tanpa kustomisasi token. Detail: [docs/skill-plan.md](docs/skill-plan.md).
- Kode sederhana, TypeScript strict, validasi Zod di boundary, error terpetakan ke i18n, tanpa abstraksi/dependency yang belum perlu.
- Environment: Node 26.8.1 + npm 12.0.2 (pnpm, Docker, Supabase CLI global tidak tersedia). Gunakan Supabase Cloud untuk development; migrasi via `npx supabase`. Jangan berasumsi ada Supabase lokal.

## Skill dan Riset

- Cek skill internal yang diiklankan sesi lebih dulu. Jangan scan folder skill.
- Untuk Figma, gunakan resource/skill resmi Figma MCP (mis. `figma-use`, `figma-generate-design`, `figma-generate-library` sesuai kebutuhan).
- Skill eksternal hanya boleh di-**discovery/evaluasi read-only** dulu; jangan clone, unduh, jalankan, atau memuatnya dengan tool `skill` sebelum evaluasi dan persetujuan eksplisit user. Ikuti kebijakan skill global dan catat di [docs/skill-plan.md](docs/skill-plan.md).
- Riset dilakukan just-in-time saat tahap membutuhkannya; jangan meriset semua tahap di awal. Jika skill kurang di tengah jalan, cari saat itu juga.

## Hemat Token

- Baca file secara bertarget (`grep` dulu, lalu baca bagian yang perlu); jangan dump seluruh dokumen/log ke chat.
- Laporkan ringkasan hasil dan keputusan, bukan isi mentah.
- Batch panggilan independen; hindari riset/verifikasi berulang yang sudah tercatat.
- Brief subagent harus sempit dan meminta ringkasan, bukan output panjang.
- Muat skill secara progresif; jangan mengulang riset kandidat yang sudah ada.

## Gate Sebelum Menandai Selesai

- Lint, typecheck, dan build lulus (setelah scaffold tersedia).
- Test izin ditambah/diperbarui untuk perubahan otorisasi; test UI/E2E untuk alur yang berubah.
- UI dicek di tiga breakpoint; bandingkan dengan Figma bila relevan.
- Tidak ada secret, teks hardcoded, atau dokumen yang tertinggal.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
