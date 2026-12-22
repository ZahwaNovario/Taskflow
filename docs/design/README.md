# Handoff Desain — Editorial Desk (Tahap 1)

Status: **Tahap 1 selesai — menunggu persetujuan desain dari user** sebelum masuk Tahap 2.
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
| `design/screens-desktop.mjs`, `screens-device.mjs`, `boards*.mjs`, `build.mjs` | Generator 47 frame HTML + `design/dist/manifest.json` + galeri |
| `design/prototype.html` + `design/proto/{proto.js,proto.css,copy.mjs}` | **Prototipe interaktif** (klik-tembus semua alur utama, desktop/tablet/mobile, EN/ID) |
| `design/figma-capture.json` | Ledger node ID hasil capture ke Figma |
| `src/app/globals.css` | Salinan token Editorial Desk untuk aplikasi + pemetaan Tailwind v4 (`@theme inline`); sinkron dengan `design/kit/tokens.css` |
| `src/assets/fonts/*.woff2` | Empat subset latin (Fraunces normal + italic, Geist, Geist Mono) untuk `next/font/local` |
| `public/icons/*`, `src/app/{icon,apple-icon}.png` | Ikon PWA & favicon hasil `npm run icons` (mark persimmon + huruf T) |

## Cara melihat

```bash
# 1. Sajikan folder design/ (tanpa dependensi)
node design/server.mjs design 4173

# 2. Buka di browser
#    http://localhost:4173/prototype.html   → prototipe interaktif
#    http://localhost:4173/dist/index.html  → galeri 47 frame statis
```

- Prototipe memakai data contoh di memori (tidak ada server/DB). Tombol **Prototype** (kiri bawah) membuka panel harness: ganti persona (Raka owner, Maya/Dimas/Sari member, atau anggota yang baru diundang), ganti bahasa, lompat ke layar masuk/undangan/onboarding, dan reset demo.
- Bahasa bertahan di `localStorage` dengan kunci `taskflow.lang`; `<html lang>` ikut berubah.
- Skenario uji prototipe dan hasil QA tercatat di [screens.md](./screens.md) bagian 6.

## Batasan yang perlu diketahui (Figma plan Starter)

- Kuota tool MCP Figma pada plan Starter habis untuk semua tool tulis/baca native (variabel, komponen, text style, prototype link, verifikasi). Satu-satunya jalur tulis yang tersedia adalah `generate_figma_design` (capture) dan `create_new_file`.
- Karena itu **file Figma berisi 47 frame yang dapat diedit** (layer hasil capture dengan `bindVariables=true`), bukan komponen/variabel native. **Prototipe klik-tembus hidup di `design/prototype.html`**, bukan di link prototype Figma.
- Jika plan di-upgrade, langkah berikutnya: buat variabel & komponen native dari `tokens.css`/`components.css`, lalu sambungkan frame dengan prototype link. Peta frame → node ID sudah tersedia di [figma-map.md](./figma-map.md).
