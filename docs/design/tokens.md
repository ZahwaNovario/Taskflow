# Token Desain — Editorial Desk

Source of truth: `design/kit/tokens.css`. Board rujukan di Figma: **F-02 · Colour & surfaces**, **F-03 · Typography**, **F-04 · Space, icons & accessibility** (halaman `00 — Cover & Foundations`).

## 1. Warna

### Primitif

| Ramp | Nilai |
|---|---|
| Paper (netral hangat) | `25 #fcfbf8` · `50 #faf7f1` · `100 #f5f1e8` · `150 #ede8dc` · `200 #e9e2d5` · `300 #dcd4c5` · `400 #c6bcaa` |
| Ink | `300 #b4ac9e` · `400 #8a8377` · `500 #6a6357` · `600 #4a453c` · `700 #35312b` · `900 #1b1a17` · `950 #151310` |
| Persimmon (brand) | `100 #fbe7df` · `200 #f6cdbd` · `400 #ee7a54` · `500 #e4552b` · `600 #c7441d` · `700 #a53816` |
| Cobalt | `100 #e6ecfd` · `500 #2f5bea` · `600 #2347c4` · `700 #1c3aa3` |
| Amber | `100 #fbf0d7` · `500 #d08a0a` · `600 #a56a05` · `700 #855403` |
| Green | `100 #dff2e8` · `500 #35906a` · `600 #2a7355` · `700 #1f5c44` |
| Red | `100 #fbe3df` · `500 #d4483b` · `600 #b7372c` · `700 #942a21` |

Primitif **tidak** dipakai langsung di komponen; selalu lewat token semantik.

### Semantik

| Grup | Token | Nilai |
|---|---|---|
| Background | `--bg-canvas` | paper-100 · `--bg-surface` #fff · `--bg-quiet` paper-50 · `--bg-inset` paper-150 · `--bg-subtle` paper-200 · `--bg-inverse` ink-950 |
| Aksen | `--bg-accent` persimmon-600 · `--bg-accent-hover` persimmon-700 · `--bg-accent-soft` persimmon-100 · `--brand-persimmon` persimmon-500 (hanya brand mark) |
| Navigasi | `--bg-nav` ink-950 · `--bg-nav-hover` #26231f · `--bg-nav-active` paper-50 · `--bg-scrim` rgba(21,19,16,.56) |
| Teks | `--text-primary` ink-900 · `--text-secondary` ink-600 · `--text-muted` ink-500 · `--text-faint` ink-400 · `--text-on-inverse` paper-50 · `--text-on-inverse-muted` ink-300 · `--text-accent` persimmon-700 · `--text-on-dark-accent` persimmon-400 |
| Border/fokus | `--border-subtle` paper-150 · `--border-default` paper-300 · `--border-strong` ink-900 · `--border-focus` cobalt-500 · `--focus-ring` `0 0 0 3px rgba(47,91,234,.28)` |
| Status | todo `paper-200 / ink-600 / ink-400` · progress `cobalt-100 / cobalt-700 / cobalt-500` · done `green-100 / green-700 / green-600` |
| Prioritas | low `paper-200 / ink-600` · medium `amber-100 / amber-700` · high `red-100 / red-700` |
| Feedback | success `green-700 / green-100` · warning `amber-700 / amber-100` · danger `red-600`/`red-700` + `red-100` · info `cobalt-600 / cobalt-100` |

### Aturan aksen (tidak boleh dilanggar)

- Tombol primer: latar `persimmon-600` dengan label putih (**4.91:1**). Hover/tekan → `persimmon-700` (#a53816) / `#8a2f12`.
- `persimmon-500` hanya untuk logo/brand mark dan titik dekoratif; jangan untuk latar tombol berlabel putih.
- Teks aksen di atas kertas memakai `--text-accent` (persimmon-700); di panel gelap memakai persimmon-400.

### Pasangan kontras terverifikasi (F-04)

| Pasangan | Rasio | Dipakai untuk |
|---|---|---|
| ink-900 #1B1A17 on paper-100 #F5F1E8 | 15.44:1 | Teks utama di kanvas |
| ink-600 #4A453C on paper-100 | 8.44:1 | Body copy sekunder |
| ink-500 #6A6357 on paper-100 | 5.27:1 | Kicker, meta di kanvas |
| ink-500 #6A6357 on #FFFFFF | 5.94:1 | Placeholder, teks redup di field |
| ink-300 #B4AC9E on ink-950 #151310 | 8.24:1 | Teks sekunder di sidebar |
| ink-400 #8A8377 on ink-950 | 4.94:1 | Label redup di panel gelap |
| paper-50 #FAF7F1 on ink-950 | 17.34:1 | Teks sidebar & cover |
| #FFFFFF on persimmon-600 #C7441D | 4.91:1 | Label tombol primer |
| persimmon-700 #A53816 on paper-100 | 5.86:1 | Kicker/tautan aksen di kertas |
| persimmon-400 #EE7A54 on ink-950 | 6.66:1 | Aksen di panel gelap |
| ink-600 #4A453C on paper-200 #E9E2D5 | 7.39:1 | Badge netral (To do, Low) |
| red-700 #942A21 on red-100 #FBE3DF | 6.57:1 | Overdue & prioritas High |

Semua pasangan teks kecil memenuhi WCAG AA (≥4.5:1). Badge status/prioritas lain memakai pola ramp yang sama (cobalt-700/cobalt-100, green-700/green-100, amber-700/amber-100) dan wajib dicek ulang bila nilainya diubah.

## 2. Tipografi

Tiga keluarga, semuanya file lokal (`design/kit/fonts/`) — tidak ada request runtime ke Google Fonts:

| Peran | Font | Aturan |
|---|---|---|
| Display | **Fraunces** (variable, termasuk italic) | Hanya ≥18px: judul halaman, judul dialog, judul task di drawer, display auth, pernyataan empty-state. Tidak pernah di tombol, label, badge, atau tabel. |
| UI | **Geist** | Semua kontrol, judul kartu tugas, paragraf, label, helper, sel tabel. Tracking rapat hanya untuk heading. |
| Mono | **Geist Mono** | Kicker, ID tugas, hitungan, tanggal di chip, header tabel, timestamp, meta aktivitas. Uppercase hanya di ukuran kicker (+0.06–0.09em). |

### Skala

| Token | Ukuran / line-height | Pakai |
|---|---|---|
| `t-hero` | 64 / 0.95 · -2.8% | Hero auth (desktop) |
| `t-d1` | 48 / 52 | Display besar |
| `t-d2` | 40 / 44 | — |
| `t-d3` | 32 / 36 | Judul kartu auth, empty state (tablet 32/36) |
| `t-d4` | 26 / 31 | Judul dialog, judul task |
| `t-d5` | 21 / 27 | Sub-judul panel |
| `t-d6` | 18 / 24 | Judul kecil display |
| `page-title` | 36 / 40 · -2.2% | Judul halaman aplikasi (tablet 32/36, mobile `m-title` 30/34) |
| `h1/h2/h3` | 20/26 · 16/22 · 14/20 (600) | Heading UI |
| `body-l` / `body` | 16/26 · 15/24 (ink-600) | Lede, deskripsi task, body dialog |
| `ui` / `ui-m` / `ui-sb` | 14/20 (400–600) | Default antarmuka |
| `sm` / `sm-m` | 13/18 | Helper, log aktivitas |
| `cap` / `cap-m` | 12/16 | Meta padat, chip tanggal |
| `kicker` | 11/16 mono 500 +0.09em uppercase | Eyebrow, label seksi |
| `mono-m/s/xs` | 12/16 · 11/16 · 10/14 | Angka, ID, header tabel |

Aturan nada: tanpa tanda seru, tanpa emoji, tanpa istilah basa-basi. Katakan apa yang terjadi dan langkah berikutnya.

## 3. Spacing, radius, elevasi

- **Spacing**: basis 4px — `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80` (`--space-1…20`).
- **Grid konten**: padding halaman 32px (desktop), 24px (tablet), 16px (mobile); sidebar 244px / rail 72px; board gap 20px (16 tablet).
- **Radius**: `sm 6` (tanda kecil), `md 10` (tombol, input, select), `lg 14` (kartu, tile), `xl 20` (dialog, kartu auth), `full 999` (chip, badge, avatar, FAB).
- **Elevasi**:
  - `--shadow-card`: `0 1px 2px rgba(27,26,23,.05), 0 8px 24px -8px rgba(27,26,23,.1)` — kartu tugas, panel.
  - `--shadow-pop`: `0 1px 2px …08, 0 12px 32px -8px …18` — popover, menu, toast.
  - `--shadow-raised`: `0 2px 6px …08, 0 24px 56px -12px …24` — dialog, drawer (drawer: `-28px 0 64px rgba(21,19,16,.28)`).

## 4. Ikon

- Set 48 ikon garis 24×24, stroke 1.75–2.2, ujung & sambungan bulat, warna `currentColor` (definisi di `design/ui.mjs` → `ICONS`; spesimen di F-04).
- Ukuran lazim: 13–16 (badge/meta), 18–19 (navigasi, tombol), 24 (FAB), 28 (tile empty-state).
- Tidak memakai emoji sebagai ikon. Ikon dekoratif `aria-hidden="true"`; tombol ikon selalu punya `title`/`aria-label`.

## 5. Breakpoint

Tiga kategori PRD — mobile `<768px`, tablet `768–1023px`, desktop `≥1024px` — dengan satu penghalusan di kit (F-04): **tablet landscape 1024–1279px** masih memakai rail sidebar, dan **layout desktop penuh dimulai ≥1280px**.

| Nama | Lebar | Shell | Frame acuan | Deteksi di prototipe |
|---|---|---|---|---|
| Mobile | `< 768px` | Top bar + bottom nav (4 item) + FAB + bottom sheet; task layar penuh | M01–M09 (390×844) | `bp = mobile` |
| Tablet portrait | `768–1023px` | Rail sidebar 72px; board kolom 272–292px geser horizontal (kolom ke-3 mengintip); drawer 480px | T01–T02 (768×1024) | `bp = tablet` |
| Tablet landscape | `1024–1279px` | Rail sidebar; 3 kolom muat; drawer 480px; email anggota terlihat | T03–T04 (1024×768) | `bp = tablet` |
| Desktop penuh | `≥ 1280px` | Sidebar penuh 244px; 3 kolom fluida; drawer 560px; dialog 460–600px | D01–D26 (1440×900) | `bp = desktop` |

Di prototipe: `bpNow()` → `mobile < 768`, `tablet < 1280`, `desktop ≥ 1280`. Pada 768–899 toolbar membungkus, kolom board 272px dengan scroll horizontal, dan chip `Created by me`/`Due today` disembunyikan di toolbar (tetap ada di popover Filter); label `Live` disembunyikan.

## 6. Motion

| Durasi | Objek | Perilaku |
|---|---|---|
| 160ms | Menu & popover | Fade + naik 4px dari tepi anchor |
| 220ms | Drawer & sheet | Geser dari kanan (desktop) / bawah (mobile); scrim fade 8px |
| 280ms | Dialog | Fade + skala 0.98 → 1; keluar 160ms |
| 120ms | Hover kartu/tombol | Perubahan warna/border/elevasi |

`prefers-reduced-motion: reduce` → fade saja tanpa perpindahan (prototipe mematikan animasi drawer/dialog/popover/sheet).

## 7. Bridge ke Tailwind v4 (Tahap 2)

`src/app/globals.css` menyalin token dari `design/kit/tokens.css` lalu memetakan nama Tailwind lewat `@theme inline` (lihat C-04):

```css
@import "tailwindcss";
@theme inline {
  --color-canvas: var(--bg-canvas);
  --color-surface: var(--bg-surface);
  --color-quiet: var(--bg-quiet);
  --color-ink: var(--text-primary);
  --color-muted: var(--text-muted);
  --color-accent: var(--brand-persimmon);
  --color-accent-strong: var(--persimmon-600);
  --color-accent-soft: var(--bg-accent-soft);
  --radius-md: 10px; --radius-lg: 14px; --radius-xl: 20px;
  --font-display: "Fraunces", Georgia, serif;
  --font-sans: "Geist", system-ui, sans-serif;
  --font-mono: "Geist Mono", Consolas, monospace;
  --shadow-card: var(--shadow-card);
  --shadow-raised: var(--shadow-raised);
}
```

- Font dimuat via `next/font/local` dari file woff2 yang sama.
- shadcn/ui dikustomisasi sekali di `src/components/ui/`; komponen fitur tidak menulis hex mentah.
- Status/prioritas/due adalah komponen kecil dengan test — bukan logika warna inline di halaman.
