# Komponen → shadcn/ui

Rujukan visual: **C-01 · Buttons, inputs & controls**, **C-02 · Badges, avatars, cards & navigation**, **C-03 · Overlays, feedback & states**, **C-04 · Design → code handoff** (halaman `01 — Components`). Spesimen di kit: `design/kit/components.css` (`.btn`, `.input`, `.select`, `.card`, `.badge`, `.avatar`, `.chip`, `.seg`, `.dialog`, `.drawer`, `.sheet`, `.menu`, `.popover`, `.log`, `.banner`, `.tile`, `.sk`, `.bnav`, `.fab`, dll.).

Prinsip: setiap spesimen di halaman Components menjadi **tepat satu komponen** di `src/components/`. Varian adalah props CVA; state adalah data, bukan nama class. shadcn/ui dikustomisasi sekali di `src/components/ui/`; komponen fitur tidak menulis hex mentah.

## 1. Peta komponen

| Spesimen kit | Basis | Varian Taskflow | Catatan implementasi |
|---|---|---|---|
| Button `.btn` | shadcn `Button` | `primary` (persimmon-600), `secondary`, `ghost`, `danger` (red-600), `dangerSoft` (red-100/red-700), `dark`, `onDark`; ukuran `sm` / default / `lg` / ikon (`ibtn`); `block`, `loading` | Radius 10 (12 di `lg`); label 600; satu aksi primer per view; fokus `--focus-ring`; label putih hanya di atas persimmon-600/700 atau red-600/700 |
| Input, Textarea `.input`, `.textarea` | shadcn `Input`, `Textarea` | state default, fokus, error, disabled, locked, filled; tinggi 40 / 46 mobile | Label selalu di atas; helper atau error di bawah; placeholder bukan pengganti label; ikon lead/trail opsional |
| Select `.select` | shadcn `Select` | status, prioritas, assignee, due date; varian `locked` untuk assignee | Trigger meniru shell Input; item menu 34px (44px di mobile) dengan centang pada pilihan aktif. Di prototipe memakai `<select>` native yang distil (`select-wrap`) agar dapat diuji keyboard |
| DropdownMenu `.menu` | shadcn `DropdownMenu` | aksi baris, aksi anggota, picker | `shadow-pop`, radius 12, padding 6; item bahaya merah red-700; item tinggi 34 |
| Dialog `.dialog` | shadcn `Dialog` | 460px (konfirmasi) / 500–600px (undang, buat task); header ikon destruktif | Scrim `ink-950/62%`; focus trap; Esc menutup; judul = accessible name; ikon bahaya di tile `red-100/red-700` |
| Sheet, Drawer `.drawer`, `.sheet` | shadcn `Sheet` | drawer detail task 560 / 480 / layar penuh; bottom sheet mobile untuk picker, filter, quick add | Header & footer sticky; hanya body yang scroll; scrim & Esc menutup; drawer desktop animasi 220ms dari kanan, sheet dari bawah |
| Popover `.popover` | shadcn `Popover` | Quick add (404px desktop), panel Filter (368px) | Teranchor ke tombol pemicu; Enter mengirim; menjadi Sheet di bawah 768px |
| Badge `.badge` | custom `<Badge>` (CVA) | status: `todo` / `progress` / `done`; prioritas: `low` / `medium` / `high` (bar bertingkat); due: `today` / `overdue`; peran: `accent` / `neutral`; `pill-note` (meta, accent/blue/green/red) | Mono 10/600 uppercase, tinggi 22, titik atau bar + kata; tidak mengandalkan warna saja (selalu ada teks) |
| Avatar `.avatar` | shadcn `Avatar` | `xs 22` · `sm 24` · default 28 · `lg 36` · `xl 48` · `xxl 64`; warna per member id (`av-rw`, `av-mk`, `av-dp`, `av-sw`, `av-th`, `av-nr`) + `av-un` | Fallback inisial saja; warna ditetapkan per id anggota, bukan acak per render |
| Task card `.card` | custom `<TaskCard>` | default / `overdue` (garis kiri merah) / `today` (garis kiri amber) / `done` / `selected` / `compact`; `data-task-id` + `data-testid` di root | Struktur: badge prioritas + chip due → judul → footer avatar/assignee + ID mono. Menjadi tombol (`role="button"`) di prototipe |
| Tabs, Segmented `.seg` | shadcn `Tabs` distil | scope `All tasks` / `My tasks`; bahasa `EN` / `ID` (dark & light); settings bahasa | Track paper-200; opsi aktif putih 600 dengan shadow lembut; versi `dark` untuk sidebar |
| Chip filter `.chip` | custom `<FilterChip>` (`aria-pressed`) | quick filter (assigned/created/overdue/today dengan hitungan), `Filters` dengan badge jumlah | `on` = persimmon-100/200 + teks persimmon-700; selalu punya angka mono |
| Table `.table` | shadcn `Table` | list view desktop → kartu bertumpuk di mobile; tabel Members | Header mono 10 uppercase di paper-50; baris 60px; hover paper-25; di tablet kolom prioritas & assignee disembunyikan |
| Toast | Sonner (shadcn `Sonner`) | sukses, info; undo ditambahkan saat Trash (Tahap 7) | Permukaan ink-950, ikon persimmon-400, bottom-center desktop / di atas nav & dock mobile, `aria-live="polite"`, ±4–5 detik |
| Skeleton `.sk`, `.sk-card` | shadcn `Skeleton` | board loading (3 kolom, 2 kartu per kolom), list | Isi paper-200; tanpa loop shimmer; spinner hanya di samping teks |
| Banner `.banner` | custom `<Banner>` | `info`, `success`, `warn`, `danger` | Untuk error jaringan, sukses bulk, dsb. |
| Lang switcher `.lang-pill`, `.seg.dark` | custom `<LanguageSwitcher>` | auth (pill), sidebar (seg dark), settings (seg penuh), dock prototipe | Memanggil `setLocale` + menyimpan `taskflow.lang` |

## 2. State wajib (C-03)

| State | Representasi | Frame |
|---|---|---|
| Loading | Skeleton kartu per kolom + toolbar "Loading tasks…" | D22 |
| Empty (workspace baru) | Kartu empty-state dengan tile aksen, kicker, judul Fraunces, dua CTA | D23 |
| Empty (filter tanpa hasil) | Judul "No tasks match these filters." + `Clear filters` | D08 (sebagian), prototipe |
| Error | Kartu error dengan tile bahaya, `Try again`, `Open List view`, meta `ERR_NETWORK`, banner offline saat ada data | D24 |
| Sukses | Toast ink-950 + `aria-live` | prototipe |
| Fokus / hover / disabled | `--focus-ring` 3px cobalt; hover persimmon-700 / paper-50; disabled paper-200 + ink-400 | F-04, C-01 |
| Konfirmasi | Dialog `Move to Trash` (destruktif ringan) dan `Delete permanently` (permanen, bahasa tegas) | D15, D17 |
| Read-only | Facts grid + catatan "Read-only for you." di footer drawer | D13, M09 |
| Locked | Assignee terkunci untuk assignee non-creator + helper penjelasan | D12, M03 |

## 3. Aksesibilitas komponen

- Semua kontrol dapat dijangkau keyboard; cincin fokus 3px `--focus-ring`; urutan tab mengikuti urutan visual.
- Kartu tugas dan baris list di prototipe `role="button"` + `tabindex="0"`; Enter/Spasi membuka detail.
- Tombol ikon selalu memiliki `title`/`aria-label`; ikon dekoratif `aria-hidden`.
- Dialog `role="dialog"`/`alertdialog` + `aria-modal` + `aria-labelledby`; drawer `aria-label` judul task; toast `role="status" aria-live="polite"`.
- `label` elemen form selalu terlihat (bukan placeholder); error dihubungkan lewat `aria-invalid` + `aria-describedby` saat implementasi.
- Target sentuh mobile minimal 44×44 (tombol `lg` 48, input 46, tab 36 tinggi dengan area tap lebih).
- Bahasa Indonesia 15–30% lebih panjang: tombol & chip tumbuh, jangan ellipsis label; hanya judul yang boleh dipotong.

## 4. Aturan Anti-AI-Slop (dari F-03 / skill-plan)

- Tanpa gradien dekoratif acak, emoji ikon, lorem ipsum, data palsu, atau copy klise ("Supercharge…", "Oops! Something went wrong").
- Copy contoh selalu nyata dan spesifik studio: nama orang, task, tanggal, dan aktivitas masuk akal (Studio North, 22 Des 2026).
- Satu aksen (persimmon) untuk aksi & brand; warna lain hanya untuk status/prioritas.
- shadcn default tidak dipakai mentah — radius, shadow, font, dan warna mengikuti token Editorial Desk.
