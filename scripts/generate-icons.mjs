// Generates the PWA icons, favicon and Apple touch icon from the Editorial Desk brand mark
// (persimmon tile + Fraunces "T", see F-02 / C-02). Usage: npm run icons
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const iconsDir = path.join(root, "public", "icons");
const appDir = path.join(root, "src", "app");
fs.mkdirSync(iconsDir, { recursive: true });

const PERSIMMON = "#c7441d";

function markSvg(size, { rounded = true, glyph = 0.6 } = {}) {
  const radius = rounded ? Math.round(size * 0.22) : 0;
  const fontSize = Math.round(size * glyph);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${radius}" fill="${PERSIMMON}"/>
  <text x="${size / 2}" y="${size / 2}" dy="0.035em" text-anchor="middle" dominant-baseline="central"
    font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${fontSize}" fill="#ffffff">T</text>
</svg>`;
}

const jobs = [
  { file: path.join(iconsDir, "icon-192.png"), svg: markSvg(192) },
  { file: path.join(iconsDir, "icon-512.png"), svg: markSvg(512) },
  // Maskable: full-bleed square, glyph inside the 80% safe zone.
  { file: path.join(iconsDir, "icon-maskable-512.png"), svg: markSvg(512, { rounded: false, glyph: 0.46 }) },
  { file: path.join(appDir, "icon.png"), svg: markSvg(64) },
  { file: path.join(appDir, "apple-icon.png"), svg: markSvg(180, { rounded: false, glyph: 0.54 }) },
];

for (const job of jobs) {
  await sharp(Buffer.from(job.svg)).png().toFile(job.file);
  console.log("wrote", path.relative(root, job.file));
}
