# Handoff Desain — Editorial Desk

Tanggal: 22 Desember 2026 · File Figma: [Taskflow — Product Design (MVP)](https://www.figma.com/design/vZm4RQa5qmX8xqDR16X9bU) (`fileKey: vZm4RQa5qmX8xqDR16X9bU`).

Arah visual **Editorial Desk**: kertas hangat, tinta gelap, satu aksen persimmon, tipografi Fraunces (display) + Geist (UI) + Geist Mono (label), kartu tugas yang terasa seperti potongan kertas, dan kicker mono sebagai catatan tepi. Tidak ada gradien dekoratif, emoji ikon, atau data palsu.

## Isi folder ini

| Dokumen | Isi |
|---|---|
| [tokens.md](./tokens.md) | Token warna, tipografi, spacing, radius, elevasi, ikon, breakpoint, motion, pasangan kontras terverifikasi, bridge Tailwind v4 |
| [components.md](./components.md) | Pemetaan setiap komponen kit ke shadcn/ui + varian dan aturan pakai |
| [screens.md](./screens.md) | Inventaris 47 frame (8 board, 26 desktop, 4 tablet, 9 mobile), state wajib, dan perilaku per layar |
| [responsive-i18n-permissions.md](./responsive-i18n-permissions.md) | Aturan 3 breakpoint, bilingual EN/ID, dan matriks izin yang tercermin di UI |
| [figma-map.md](./figma-map.md) | Peta halaman & node ID Figma untuk setiap frame, metode capture, dan batasan plan Starter |

## Artefak sumber (di repo)

| Path | Peran |
|---|---|
| `design/kit/tokens.css` | Source of truth token; disalin ke `globals.css` pada Tahap 2 |
| `design/kit/components.css`, `screens.css`, `boards.css` | Seluruh gaya komponen, komposisi layar, dan board |
| `design/kit/fonts/` | 17 file woff2 (Fraunces variable + italic, Geist, Geist Mono) + `fonts.css` + `manifest.json` — untuk `next/font/local` |
| `design/data.mjs`, `ui.mjs`, `shell.mjs` | Konten contoh Studio North, ikon, avatar, badge, kartu, shell, drawer |
| `design/screens-desktop.mjs`, `screens-device.mjs`, `boards*.mjs`, `build.mjs` | Generator 47 frame HTML + `design/dist/manifest.json` + galeri (output `design/dist/` dibuat ulang saat build) |
| `design/prototype.html` + `design/proto/{proto.js,proto.css,copy.mjs}` | **Prototipe interaktif** (klik-tembus semua alur utama, desktop/tablet/mobile, EN/ID) |
| `design/figma-capture.json` | Ledger node ID hasil capture ke Figma |
| `src/app/globals.css` | Salinan token Editorial Desk untuk aplikasi + pemetaan Tailwind v4 (`@theme inline`); sinkron dengan `design/kit/tokens.css` |
| `src/assets/fonts/*.woff2` | Empat subset latin (Fraunces normal + italic, Geist, Geist Mono) untuk `next/font/local` |
| `public/icons/*`, `src/app/{icon,apple-icon}.png` | Ikon PWA & favicon hasil `npm run icons` (mark persimmon + huruf T) |

## Cara melihat

```bash
# 1. Generate 47 frame HTML + manifest + galeri ke design/dist (sekali saja / setelah ubah generator)
node design/build.mjs

# 2. Sajikan folder design/ (tanpa dependensi)
node design/server.mjs design 4173

# 3. Buka di browser
#    http://localhost:4173/prototype.html   → prototipe interaktif
#    http://localhost:4173/dist/index.html  → galeri 47 frame statis
```

- Prototipe memakai data contoh di memori (tidak ada server/DB). Tombol **Prototype** (kiri bawah) membuka panel harness: ganti persona (Raka owner, Maya/Dimas/Sari member, atau anggota yang baru diundang), ganti bahasa, lompat ke layar masuk/undangan/onboarding, dan reset demo.
- Bahasa bertahan di `localStorage` dengan kunci `taskflow.lang`; `<html lang>` ikut berubah.
- Skenario uji prototipe dan hasil QA tercatat di [screens.md](./screens.md) bagian 6.

## Catatan file Figma

- File Figma berisi **47 frame yang dapat diedit** (layer hasil capture dengan `bindVariables=true`), bukan pustaka komponen/variabel native.
- **Prototipe klik-tembus** ada di `design/prototype.html` (bukan di link prototype Figma).
- Jika ingin menjadikan token/komponen sebagai variabel & komponen native, sumbernya ada di `design/kit/tokens.css` dan `design/kit/components.css` (lihat [components.md](./components.md)); peta frame → node ID ada di [figma-map.md](./figma-map.md).
