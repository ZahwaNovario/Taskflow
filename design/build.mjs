// Taskflow design kit — build script.
// Emits one deterministic HTML page per artboard into design/dist/s/, plus a gallery and manifest.
// Usage: node design/build.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { boards } from "./boards.mjs";
import { desktopScreens } from "./screens-desktop.mjs";
import { tabletScreens, mobileScreens } from "./screens-device.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, "dist");
const outDir = path.join(dist, "s");
fs.mkdirSync(outDir, { recursive: true });
// Capture ledger written after the frames were imported into Figma (design/figma-capture.json).
const capturePath = path.join(here, "figma-capture.json");
const capture = fs.existsSync(capturePath) ? JSON.parse(fs.readFileSync(capturePath, "utf8")) : { frames: {} };

export const FIGMA = {
  fileKey: "vZm4RQa5qmX8xqDR16X9bU",
  url: "https://www.figma.com/design/vZm4RQa5qmX8xqDR16X9bU",
  pages: { foundation: "0:1", component: "2:4", screens: "2:5" }
};

const TARGET_PAGE = {
  foundation: FIGMA.pages.foundation,
  component: FIGMA.pages.component,
  auth: FIGMA.pages.screens,
  desktop: FIGMA.pages.screens,
  tablet: FIGMA.pages.screens,
  mobile: FIGMA.pages.screens
};

const items = [
  ...boards.map((b) => ({ ...b, w: 1600, h: null })),
  ...desktopScreens.map((s) => ({ ...s, w: s.w || 1440, h: s.h || 900 })),
  ...tabletScreens,
  ...mobileScreens
];

const seen = new Set();
for (const it of items) {
  if (seen.has(it.id)) throw new Error(`Duplicate frame id: ${it.id}`);
  if (seen.has(it.slug)) throw new Error(`Duplicate frame slug: ${it.slug}`);
  seen.add(it.id);
  seen.add(it.slug);
  if (!TARGET_PAGE[it.group]) throw new Error(`Unknown group ${it.group} on ${it.id}`);
}

function page(it) {
  const title = it.title;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1600">
<title>${title.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%23C7441D'/%3E%3Ctext x='16' y='23' font-family='Georgia,serif' font-size='21' font-weight='600' text-anchor='middle' fill='%23fff'%3ET%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="../../kit/tokens.css">
<link rel="stylesheet" href="../../kit/components.css">
<link rel="stylesheet" href="../../kit/screens.css">
<link rel="stylesheet" href="../../kit/boards.css">
<style>
  html, body { margin: 0; padding: 0; background: #f5f1e8; }
  body { width: fit-content; min-width: 100%; }
  .frame { margin: 0; }
</style>
</head>
<body data-frame-id="${it.id}">
${it.html}
<script src="https://mcp.figma.com/mcp/html-to-design/capture.js" async></script>
</body>
</html>
`;
}

for (const it of items) {
  fs.writeFileSync(path.join(outDir, `${it.slug}.html`), page(it), "utf8");
}

const manifest = {
  name: "Taskflow — Editorial Desk design kit",
  generatedAt: new Date().toISOString(),
  figma: FIGMA,
  counts: {
    boards: items.filter((i) => i.group === "foundation" || i.group === "component").length,
    desktop: desktopScreens.length,
    tablet: tabletScreens.length,
    mobile: mobileScreens.length,
    total: items.length
  },
  frames: items.map((it) => {
    const cap = capture.frames?.[it.id] || null;
    return {
      id: it.id,
      slug: it.slug,
      title: it.title,
      group: it.group,
      w: it.w,
      h: it.h,
      file: `s/${it.slug}.html`,
      targetPage: TARGET_PAGE[it.group],
      figmaNodeId: cap?.nodeId ?? null,
      figmaUrl: cap?.url ?? null
    };
  })
};
fs.writeFileSync(path.join(dist, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");

// ---------- Gallery (local preview only) ----------
const groups = [
  ["Foundations — page 00", "foundation"],
  ["Components — page 01", "component"],
  ["Desktop 1440×900 — page 02", "desktop"],
  ["Tablet — page 02", "tablet"],
  ["Mobile 390×844 — page 02", "mobile"]
];
const gallerySection = groups
  .map(([label, g]) => {
    const list = items.filter((i) => (g === "desktop" ? i.group === "desktop" || i.group === "auth" : i.group === g));
    if (!list.length) return "";
    return `<h2>${label} <span>${list.length}</span></h2><div class="grid">${list
      .map((it) => {
        const scale = g === "mobile" ? 0.5 : g === "tablet" ? 0.36 : g === "desktop" ? 0.28 : 0.22;
        const w = Math.round(it.w * scale);
        const hBox = g === "mobile" ? 422 : g === "tablet" ? 370 : g === "desktop" ? 252 : 300;
        return `<a class="card" href="s/${it.slug}.html" target="_blank" rel="noopener">
        <div class="thumb" style="width:${w}px;height:${hBox}px"><iframe src="s/${it.slug}.html" loading="lazy" style="width:${it.w}px;height:${Math.max(it.h || 1400, 900)}px;transform:scale(${scale});transform-origin:0 0;border:0" tabindex="-1"></iframe></div>
        <div class="cap"><b>${it.id}</b><span>${it.title.replace(/^[A-Z]\d+ · /, "")}</span><em>${it.title}</em></div>
      </a>`;
      })
      .join("")}</div>`;
  })
  .join("\n");

const gallery = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Taskflow — Design kit gallery</title>
<style>
  body { margin: 0; padding: 36px 40px 60px; background: #f5f1e8; color: #1b1a17; font-family: "Segoe UI", system-ui, sans-serif; }
  h1 { font-family: Georgia, serif; font-size: 40px; letter-spacing: -0.02em; margin: 0 0 6px; }
  p.lede { color: #4a453c; margin: 0 0 26px; font-size: 14px; }
  h2 { font-family: "Consolas", monospace; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #6a6357; margin: 34px 0 12px; border-bottom: 2px solid #1b1a17; padding-bottom: 8px; }
  h2 span { color: #c7441d; margin-left: 6px; }
  .grid { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
  .card { display: block; text-decoration: none; color: inherit; background: #fff; border: 1px solid #dcd4c5; border-radius: 12px; overflow: hidden; box-shadow: 0 6px 18px -10px rgba(27,26,23,.2); }
  .card:hover { border-color: #c7441d; }
  .thumb { overflow: hidden; background: #f5f1e8; }
  .thumb iframe { pointer-events: none; }
  .cap { padding: 9px 12px 10px; display: grid; grid-template-columns: auto 1fr; gap: 2px 8px; align-items: baseline; }
  .cap b { font-family: "Consolas", monospace; font-size: 11px; color: #c7441d; }
  .cap span { font-size: 12.5px; font-weight: 600; }
  .cap em { grid-column: 1 / -1; font-style: normal; font-size: 10.5px; color: #8a8377; font-family: "Consolas", monospace; }
</style></head><body>
<h1>Taskflow — Editorial Desk</h1>
<p class="lede">${items.length} frames: ${manifest.counts.boards} boards · ${desktopScreens.length} desktop · ${tabletScreens.length} tablet · ${mobileScreens.length} mobile. Click a card to open the raw artboard page. Protocol: <a href="../prototype.html">design/prototype.html</a>.</p>
${gallerySection}
</body></html>`;
fs.writeFileSync(path.join(dist, "index.html"), gallery, "utf8");

console.log(`Built ${items.length} frames → design/dist/s (${manifest.counts.boards} boards, ${desktopScreens.length} desktop, ${tabletScreens.length} tablet, ${mobileScreens.length} mobile)`);
for (const it of items) console.log(`  ${it.id.padEnd(5)} ${String(it.w).padStart(4)}×${String(it.h ?? "auto").padEnd(4)} ${it.group.padEnd(10)} ${it.slug}`);
