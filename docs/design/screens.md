# Inventaris Layar & Alur

Semua frame ada di file Figma [Taskflow — Product Design (MVP)](https://www.figma.com/design/vZm4RQa5qmX8xqDR16X9bU) dan dapat digenerate ulang sebagai HTML di `design/dist/s/*.html` lewat `node design/build.mjs`. Peta node ID ada di [figma-map.md](./figma-map.md). Sumber data contoh: **Studio North**, owner Raka Wijaya, member Maya/Dimas/Sari/Theo, undangan tertunda `nina@studionorth.co` (kedaluwarsa Jum, 25 Des 2026), hari ini **Selasa, 22 Desember 2026**, 8 task aktif `T-011…T-018`, 2 item Trash `T-009`/`T-008`.

## 1. Board — halaman `00 — Cover & Foundations`

| Frame | Isi |
|---|---|
| **F-01 · Cover & index** | Sampul "Editorial Desk", ringkasan tiga halaman, indeks frame, prinsip desain |
| **F-02 · Colour & surfaces** | Ramp primitif, token semantik (background, teks, border, status, prioritas), aturan aksen persimmon & kontras |
| **F-03 · Typography** | Tiga keluarga (Fraunces/Geist/Geist Mono), skala display & teks, aturan pemakaian, contoh copy yang dihindari |
| **F-04 · Space, icons & accessibility** | Skala spacing 4px, radius, elevasi, 48 ikon, 12 pasangan kontras terverifikasi, 4 komposisi breakpoint, aturan fokus & motion |

## 2. Board — halaman `01 — Components`

| Frame | Isi |
|---|---|
| **C-01 · Buttons, inputs & controls** | Semua varian tombol (default/hover/pressed/focus/disabled/loading), tombol ikon, input, textarea, select, search, checkbox, segmented, chip, language switcher |
| **C-02 · Badges, avatars, cards & navigation** | Badge status/prioritas/due/role, pill-note, avatar (6 ukuran + warna), task card (6 state), sidebar penuh & rail, bottom nav, FAB, header tabel |
| **C-03 · Overlays, feedback & states** | Drawer, dialog, dialog konfirmasi, popover quick add, menu, bottom sheet, toast, banner, lock note, empty/error tile, skeleton, baris log aktivitas, durasi motion |
| **C-04 · Design → code handoff** | Bridge token Tailwind v4, peta komponen → shadcn/ui, matriks izin, contoh copy EN/ID + aturan i18n, peta file kit & regenerasi |

## 3. Desktop 1440×900 — halaman `02 — Product Screens`

| ID | Judul | Peran / state kunci |
|---|---|---|
| D01 | Sign in | Brand panel + form; tautan buat akun |
| D02 | Create account | Nama, email, kata sandi + catatan verifikasi |
| D03 | Check your email | Kartu terpusat, kirim ulang, ganti email |
| D04 | Create workspace | Stepper 2 langkah, input nama workspace (fokus), pemilik |
| D05 | Accept invitation | Nina diundang Raka ke Studio North; sign in / buat akun |
| D06 | Board — Owner | 3 kolom, 4 quick chip + Filters + Live, sidebar dengan Trash (2) & blok workspace |
| D07 | Board — Member | Maya: tanpa item Trash di sidebar, grup "Team" |
| D08 | Board — My tasks + Overdue | Scope `My tasks` + chip `Overdue` aktif → 1 task (T-013) |
| D09 | List — Owner | Tabel 8 task terurut due date, footer "Showing 8 of 8 active tasks" |
| D10 | Quick add — Board | Popover anchored kanan atas: judul, status, prioritas, assignee; Enter menambah |
| D11 | Task — Owner / Creator | Drawer editable penuh: field aktif, assignee bebas, footer Move to Trash / Discard / Save |
| D12 | Task — Assignee (Dimas) | Field editable, assignee **terkunci**, footer `Created by Raka Wijaya`, tanpa Trash |
| D13 | Task — Read-only (Sari) | Facts grid, deskripsi, aktivitas, catatan "Read-only for you." |
| D14 | Create task dialog | Dialog 600px: judul, deskripsi, meta grid, catatan visibilitas |
| D15 | Confirm move to Trash | Dialog destruktif ringan, judul task ditebalkan |
| D16 | Trash — Owner | 2 baris (deleted by, waktu, ID), Restore + Delete permanently, catatan aman |
| D17 | Confirm permanent delete | Dialog peringatan permanen + riwayat aktivitas ikut terhapus |
| D18 | Members — Owner | 5 anggota + email, undangan tertunda + Resend/Revoke, kartu peran, tombol Invite |
| D19 | Invite member dialog | Email (validasi), peran Member terkunci + helper |
| D20 | Settings — Owner | Kartu Workspace (rename), Profil, Bahasa; panel peran Owner + kartu Install app |
| D21 | Profile & language — Member | Profil + bahasa + Workspace terkunci; panel peran Member + kartu kontak owner |
| D22 | Board — Loading | Skeleton 3 kolom × 2 kartu, toolbar "Loading tasks…" |
| D23 | Board — Empty | Workspace baru: "A clear desk. Let's put the first task on it." + 2 CTA |
| D24 | Board — Error | "We couldn't load your board." + Try again / Open List view + meta ERR_NETWORK |
| D25 | Board — Owner (Bahasa Indonesia) | Seluruh UI D06 dalam Bahasa Indonesia (Papan, Semua tugas, dll.) |
| D26 | Members — Member | Tanpa email, tanpa aksi baris, pill `View only`, catatan izin |

## 4. Tablet — halaman `02 — Product Screens`

| ID | Ukuran | Isi |
|---|---|---|
| T01 | 768×1024 | Board portrait: rail 72px, kolom 292px, kolom ke-3 mengintip, hint geser |
| T02 | 768×1024 | Drawer owner di atas scrim (480px) |
| T03 | 1024×768 | Board landscape: rail, 3 kolom muat, toolbar satu baris |
| T04 | 1024×768 | Drawer assignee (Dimas) — assignee terkunci, tanpa Trash |

## 5. Mobile 390×844 — halaman `02 — Product Screens`

| ID | Isi |
|---|---|
| M01 | Sign in — stempel dekoratif, pill bahasa, form 46px, tombol primer penuh |
| M02 | Board owner — top bar, judul, 3 tab (All / My tasks / Overdue), kartu bertumpuk, FAB, bottom nav dengan Trash |
| M03 | Task assignee layar penuh — field editable, assignee terkunci, footer Save |
| M04 | Quick add bottom sheet — judul, status, prioritas, assignee, helper visibilitas |
| M05 | Filters sheet — quick chips, prioritas, assignee, hitungan "2 of 8 active tasks match" |
| M06 | Status picker sheet — 3 opsi dengan deskripsi + centang pilihan aktif |
| M07 | Members owner — panel anggota + email, undangan tertunda dengan Resend/Revoke, tombol undang |
| M08 | Trash owner — panel tugas terhapus dengan Restore / Delete permanently, catatan aman |
| M09 | Task read-only — facts grid, deskripsi, aktivitas, catatan read-only di footer |

## 6. Prototipe interaktif — `design/prototype.html`

Prototipe adalah aplikasi vanilla ES module yang memakai token, komponen, ikon, dan data contoh yang sama dengan frame. Semua state disimpan di memori (tidak ada server/DB) dan reset lewat panel **Prototype** di kiri bawah.

### Rute

`#/sign-in` (default) · `#/sign-up` · `#/check-email` · `#/onboarding` · `#/invite` · `#/board` · `#/list` · `#/my` · `#/members` · `#/trash` · `#/settings` · `#/task/<id>`

### Persona & peran (dock Prototype)

| Persona | Peran | Catatan uji |
|---|---|---|
| Raka Wijaya | Owner | Semua aksi: edit/hapus semua task, Trash, undang/keluarkan anggota, rename workspace |
| Maya, Dimas, Sari, Theo | Member | Dimas = assignee T-014 (edit tanpa hapus, assignee terkunci); Sari/Maya = member lain (read-only pada T-014); kreator task sendiri tetap boleh hapus |
| Nina Rahmawati | Diundang → Member | Masuk lewat alur undangan, bergabung sebagai Member, tanpa akses Trash |

### Alur yang dapat diklik

1. **Onboarding owner + undangan** — Sign in → board → `Invite member` (validasi email kosong/duplikat/anggota/tertunda) → undangan muncul di daftar Pending → Resend/Revoke → sebagai owner, buat task & assign.
2. **Penerimaan undangan** — Dock → *Invitation page* → `Create an account` (email Nina terisi) → validasi kata sandi <8 → `Check your inbox` → verifikasi (shortcut prototipe) → kartu terima undangan → `Accept & join` → board sebagai Nina (Member, tanpa Trash).
3. **Owner membuat & assign task** — `New task` / `+` di header kolom → dialog (desktop) atau sheet (mobile) → validasi judul → task muncul di kolom sesuai status, kartu, log aktivitas, hitungan sidebar.
4. **Assignee edit tanpa hapus** — Persona Dimas → buka T-014 → ubah status/prioritas/due/deskripsi → `Save changes` → log aktivitas bertambah; assignee terkunci; tidak ada tombol Trash.
5. **Member read-only** — Persona Sari → buka T-014 → facts grid tanpa input + catatan read-only.
6. **Trash owner** — Sebagai owner atau kreator, `Move to Trash` → dialog konfirmasi → item pindah ke Trash → `Restore` mengembalikan task (status, assignee, aktivitas) ke board; `Delete permanently` → dialog permanen → hilang. Member yang membuka `#/trash` melihat halaman "This page is for the owner."
7. **Kelola anggota** — Owner → Members → menu baris anggota → `Remove from workspace` → konfirmasi → anggota hilang, tugasnya menjadi Unassigned dan mendapat entri log.
8. **Ganti bahasa** — Sidebar EN/ID, Settings, pill bahasa di auth, atau dock → seluruh string (termasuk toast, dialog, format tanggal) berganti; bertahan di `localStorage` setelah reload; `<html lang>` ikut berubah.
9. **Filter & pencarian** — Scope All/My tasks, 4 quick chip, popover Filter (prioritas, assignee, "n of 8 active tasks match", Clear all) di desktop/tablet; sheet Filter + pencarian di mobile; empty state "No tasks match these filters." + Clear filters.
10. **Onboarding akun baru** — Dock → *New account → onboarding* → isi nama workspace → workspace kosong dengan empty state D23 → buat task pertama / undang rekan.
11. **Kartu & list** — Kartu/baris dapat diklik & dijangkau keyboard (Enter/Spasi); `#/list` membuka detail di atas list dan kembali ke list saat ditutup.
12. **Overlay** — Esc/scrim/X menutup dialog → sheet → menu → dock → drawer sesuai urutan tumpukan.

### Hasil QA prototipe (22 Des 2026)

- **Desktop 1440×900**: semua alur 1–12, matriks izin (Raka/Dimas/Sari), validasi (judul task, kata sandi, email undangan, nama workspace, nama tampilan), dialog konfirmasi, toast, filter/pencarian, rename workspace, ganti bahasa EN↔ID + persistensi, reset demo, onboarding, undangan — lulus; tanpa error konsol; tidak ada overflow horizontal.
- **Tablet 768×1024 & 1024×768**: rail 72px, kolom board 272px + scroll horizontal (portrait) / 3 kolom muat (landscape), drawer 480px, popover & dialog dalam viewport, email anggota tersembunyi di portrait, list 4 kolom, settings 1 kolom, baris Trash membungkus rapi.
- **Mobile 360–390×844**: board (tab, kartu, FAB, bottom nav), pencarian, sheet filter/quick add/undangan/menu anggota, detail task layar penuh (editable, assignee terkunci, read-only), Trash (restore, hapus permanen), Members (owner & member), Settings (rename, bahasa, sign out) — lulus; tanpa overflow horizontal.
- **Belum diuji otomatis**: pembaca layar nyata (NVDA/VoiceOver), zoom 200%, dan perangkat fisik; dicatat sebagai item QA Tahap 8.

### Penyederhanaan yang disengaja (prototipe vs aplikasi nyata)

- Autentikasi disimulasikan: email terdaftar → masuk sebagai anggota tersebut; email undangan tertunda → alur terima undangan; email lain/kosong → persona aktif di dock. Verifikasi email memakai tombol shortcut di halaman Check your inbox.
- Pilihan status/prioritas/assignee/tanggal memakai kontrol form native yang distil (bukan menu kustom beranimasi) agar mudah diakses & diuji; tampilan badge tetap muncul di kartu, header drawer, dan facts grid.
- Drag & drop kartu antar kolom, pagination "Load more", dan realtime belum diimplementasikan di prototipe (masuk Tahap 6–7); status diubah lewat field Status.
- Data contoh mengikuti `design/data.mjs`; aktivitas baru memakai waktu relatif ("Just now").
- Mode gelap, komentar, notifikasi, dan fitur Fase 2 lainnya tidak ada.
