# Responsif, Bilingual & Izin

Dokumen ini merangkum tiga aturan lintas-layar yang diwujudkan di kit, frame Figma, dan prototipe. Sumber aturan: [PRD.md](../PRD.md), [permissions.md](../permissions.md), dan board F-04 / C-04.

## 1. Responsif — tiga kategori, empat komposisi

| Kategori PRD | Lebar | Komposisi kit | Yang berubah |
|---|---|---|---|
| Mobile | `< 768px` (acuan 390×844) | Top bar (`m-top`: logo + nama workspace, cari, pengaturan, avatar) · konten scroll · bottom nav 72px (4 item: Board, My tasks, Members, Trash untuk owner / Settings untuk member) · FAB 54px di kanan bawah (18px dari tepi, 86px dari bawah) | Sidebar hilang; board → daftar kartu dengan tab `All tasks` / `My tasks` / `Overdue`; filter & quick add → bottom sheet; detail task → layar penuh dengan footer sticky; tabel → panel bertumpuk; dialog konfirmasi tetap dialog terpusat (lebar penuh minus 28px) |
| Tablet portrait | `768–1023px` (acuan 768×1024) | Rail sidebar 72px (ikon saja, tooltip) | Padding halaman 24px; board memakai kolom tetap 272–292px dan **scroll horizontal** dengan kolom ke-3 mengintip; drawer 480px; chip `Created by me`/`Due today` pindah ke popover Filter; email anggota & kolom prioritas/assignee disembunyikan; settings satu kolom; halaman `Live` disembunyikan |
| Tablet landscape | `1024–1279px` (acuan 1024×768) | Rail sidebar 72px | Tiga kolom board muat tanpa scroll (≈291px); toolbar satu baris penuh (4 chip + Filters + Live); drawer 480px; email anggota terlihat; list menampilkan 4 kolom (Tasks, Status, Due date, aksi) |
| Desktop penuh | `≥ 1280px` (acuan 1440×900) | Sidebar 244px: logo, blok workspace (nama, "5 members · 8 tasks"), grup Workspace & Manage, switch bahasa EN/ID, user + sign out | Tiga kolom fluida gap 20px padding 32px; drawer 560px; dialog 460–600px; popover filter 368px di kanan atas; members 4 kolom dengan email; settings 2 kolom (form + panel peran) |

### Aturan implementasi responsif

- Konten tidak boleh overflow horizontal di lebar mana pun (kecuali scroll horizontal yang disengaja pada board tablet). Semua frame sudah diukur: `documentElement.scrollWidth ≤ viewport`.
- Di mobile, `100dvh` dipakai untuk kerangka aplikasi; konten scroll di dalam, bottom nav & FAB tetap.
- Drawer/sheet/dialog: tutup lewat Esc, klik scrim, tombol X/Close; fokus kembali ke pemicu.
- Frame static memakai ukuran px tetap agar capture deterministik; aturan fluid ada di prototipe (`design/proto/proto.css`).

### Matriks frame per layar

| Layar | Desktop (1440×900) | Tablet | Mobile (390×844) |
|---|---|---|---|
| Sign in | D01 | T01–T02 memakai shell board; auth responsif di prototipe | M01 |
| Create account / verifikasi / onboarding / undangan | D02–D05 | auth responsif (tanpa brand panel <1024) | auth responsif |
| Board | D06 owner · D07 member · D08 filter · D25 ID | T01 portrait · T03 landscape | M02 owner |
| List | D09 | rail + 4 kolom | kartu bertumpuk (prototipe) |
| Quick add / buat task | D10 popover · D14 dialog | dialog 480 | M04 sheet |
| Detail task | D11 owner/creator · D12 assignee · D13 read-only | T02 portrait · T04 landscape (assignee) | M03 assignee · M06 status sheet · M09 read-only |
| Filter | D08 + popover di prototipe | popover | M05 sheet |
| Konfirmasi Trash / hapus permanen | D15 · D17 | dialog | dialog |
| Trash | D16 | rail + baris | M08 |
| Members | D18 owner · D26 member | rail + tanpa email | M07 owner |
| Undang anggota | D19 dialog | dialog | sheet (prototipe) |
| Settings / profil | D20 owner · D21 member | rail 1 kolom | Settings mobile (prototipe) |
| State loading / kosong / error | D22 · D23 · D24 | — | — |

## 2. Bilingual — English (default) & Bahasa Indonesia

- **Default `en`**; `id` satu sakelar di sidebar (desktop), pill bahasa di halaman auth, segmen di Settings (desktop & mobile), dan panel dock prototipe.
- Semua teks yang terlihat pengguna berasal dari kamus: `design/data.mjs` (`copy`, kunci navigasi/aksi umum) dan `design/proto/copy.mjs` (seluruh string prototipe, ±230 kunci per bahasa). Tidak ada string hardcoded di prototipe — termasuk label ARIA, placeholder, toast, dan teks dialog konfirmasi.
- Di aplikasi nyata (Tahap 2+): `next-intl` dengan namespace `common, auth, onboarding, nav, board, task, status, priority, due, filters, list, trash, members, settings, errors, toasts, a11y`. Kunci contoh ada di C-04.
- **Persistensi**: prototipe menyimpan pilihan di `localStorage['taskflow.lang']` dan memperbarui `<html lang>`; aplikasi nyata memakai urutan `profile.locale → localStorage → browser → en`.
- **Format tanggal** mengikuti bahasa: `Tue, 22 Dec 2026` / `Sel, 22 Des 2026`; rentang `Yesterday · 16:43` / `Kemarin · 16.43`; label `Overdue · 6d` / `Terlambat · 6 hr` (gunakan ICU plural saat implementasi).
- Data pengguna tidak diterjemahkan: ID tugas (`T-014`), email, nama orang, nama workspace. Label "You"/"Anda" diterjemahkan.
- Teks Indonesia lebih panjang: tombol dan chip tumbuh; label tidak dipotong ellipsis (hanya judul task).
- **Yang perlu dicek saat implementasi**: pesan email transaksional tetap English di MVP (di luar scope lokalisasi email, lihat roadmap Fase 2), dan nama hari/bulan di email tidak mengikuti locale aplikasi.

## 3. Izin yang tercermin di UI

Sumber kebenaran: [permissions.md](../permissions.md). UI hanya menyembunyikan/mengunci kontrol sebagai kenyamanan; server (RPC `SECURITY DEFINER`) dan RLS tetap memeriksa setiap panggilan.

| Aksi | Owner | Member · creator | Member · assignee | Member lain |
|---|---|---|---|---|
| Lihat board/list & detail task | ya | ya | ya | ya |
| Buat task | ya | ya | ya | ya |
| Edit judul, deskripsi, status, prioritas, due date | ya | ya | ya | tidak (read-only) |
| Assign / ganti / kosongkan assignee | ya | ya | terkunci | tidak |
| Pindahkan ke Trash | ya | ya | terkunci (tanpa tombol) | tidak |
| Halaman Trash, restore, hapus permanen | ya | tidak | tidak | tidak |
| Direktori anggota (nama & peran) | ya | ya | ya | ya |
| Lihat email anggota lain | ya | tidak | tidak | tidak |
| Undang / kirim ulang / cabut undangan | ya | tidak | tidak | tidak |
| Keluarkan anggota | ya | tidak | tidak | tidak |
| Ganti nama workspace | ya | tidak | tidak | tidak |
| Edit profil & bahasa sendiri | ya | ya | ya | ya |

Perwujudan di layar:

- **D11 / T02 (owner/creator)**: semua field aktif, assignee dapat diganti, footer punya `Move to Trash` + `Discard` + `Save changes`.
- **D12 / T04 / M03 / T04 (assignee non-creator)**: field editable, assignee terkunci dengan ikon gembok + helper "Only the owner or creator can change the assignee.", footer menampilkan `Created by Raka Wijaya` tanpa tombol Trash.
- **D13 / M09 (member lain)**: facts grid read-only, tanpa input, catatan "Read-only for you." Keanggotaan aktivitas tetap terlihat.
- **D26 / mobile members (member)**: tanpa kolom email, tanpa tombol undang/aksi baris, pill `View only`, catatan izin.
- **Akses langsung ke `#/trash` oleh member** (prototipe): halaman `This page is for the owner.` + tombol kembali; sidebar member tidak menampilkan item Trash.
- **Settings member (D21)**: kartu Workspace terkunci dengan nama owner; kartu profil & bahasa tetap aktif.
- **Hapus anggota (owner)**: dialog menjelaskan bahwa tugas yang ditugaskan kepadanya tetap di papan dan menjadi **Unassigned**; riwayat aktivitas disimpan. Di prototipe, tugas tersebut langsung kehilangan assignee dan mendapat entri log.
- **Undangan**: selalu jatuh sebagai Member (peran terkunci di dialog); email valid, tidak boleh duplikat anggota atau undangan tertunda; kedaluwarsa 7 hari.
- **State error izin** (Tahap 5+): mutasi ditolak → drawer memuat ulang data terbaru → pesan `error.forbidden` dari i18n, bukan crash.

## 4. Aturan produk yang tidak boleh dilanggar di UI

- Role global hanya `owner` dan `member`; tepat satu owner per workspace; satu akun satu workspace di MVP.
- Anggota yang dihapus langsung kehilangan akses; emailnya tidak lagi terlihat; tugasnya menjadi unassigned.
- `service_role` key tidak pernah ada di kode client / `NEXT_PUBLIC_*` (relevan Tahap 2+).
- Tidak ada fitur Fase 2 di desain: komentar, notifikasi, project, subtask, attachment, multi-assignee, dark mode.
