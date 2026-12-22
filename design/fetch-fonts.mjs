// Download the Google Fonts stylesheet + woff2 subsets for the Taskflow design kit
// so the design source and prototype render identically offline.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? "design/kit/fonts");
fs.mkdirSync(root, { recursive: true });

const CSS_URL =
  "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..900;1,9..144,400..900&family=Geist:wght@300..800&family=Geist+Mono:wght@400..700&display=swap";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const css = await fetch(CSS_URL, { headers: { "User-Agent": UA } }).then((r) => {
  if (!r.ok) throw new Error("CSS fetch failed: " + r.status);
  return r.text();
});

const urls = [...new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]))];
console.log("font files referenced:", urls.length);

let rewritten = css;
const manifest = [];
let i = 0;
for (const u of urls) {
  const ext = path.extname(new URL(u).pathname) || ".woff2";
  const name = `f${String(++i).padStart(2, "0")}${ext}`;
  const buf = Buffer.from(await fetch(u, { headers: { "User-Agent": UA } }).then((r) => {
    if (!r.ok) throw new Error("font fetch failed: " + r.status + " " + u);
    return r.arrayBuffer();
  }));
  fs.writeFileSync(path.join(root, name), buf);
  rewritten = rewritten.split(u).join("./" + name);
  manifest.push({ file: name, bytes: buf.length, source: u });
}

fs.writeFileSync(path.join(root, "fonts.css"), rewritten);
fs.writeFileSync(path.join(root, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log("saved", manifest.length, "files, total bytes", manifest.reduce((a, m) => a + m.bytes, 0));
