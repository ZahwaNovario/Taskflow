// Taskflow design kit — shared helpers for the 1600px specimen boards.
import { esc } from "./ui.mjs";

export const sec = (no, title, note, inner, cls = "") =>
  `<section class="bd-sec${cls ? " " + cls : ""}"><div class="bd-sec-head"><span class="no">${no}</span><h2>${title}</h2>${note ? `<span class="note">${note}</span>` : ""}</div>${inner}</section>`;

export function sheet({ id, slug, title, group, kicker, heading, lede, body }) {
  const [a, b] = id.split("-");
  const page = group === "foundation" ? "00 — Cover &amp; Foundations" : "01 — Components";
  const html = `<div class="frame bd" data-screen="${id}" data-title="${esc(title)}">
    <header class="bd-mast">
      <div>
        <div class="k">${kicker}</div>
        <h1>${heading}</h1>
        <p class="lede">${lede}</p>
      </div>
      <div class="bd-meta">
        <div class="idx">${a} <span>—</span> ${b}</div>
        <div class="rule"></div>
        <div class="who">Taskflow · Editorial Desk</div>
        <div class="who">${page}</div>
      </div>
    </header>
    ${body}
  </div>`;
  return { id, slug, title, group, html };
}

export function sw({ name, hex, use, v, dark = false, big = false, tag = "" }) {
  return `<div class="sw${big ? " big" : ""}">
    <div class="sw-chip" style="background:${hex}">${tag ? `<span class="tag">${tag}</span>` : ""}</div>
    <div class="sw-name">${name}</div>
    <div class="sw-hex">${hex.toUpperCase()}${v ? ` · var(${v})` : ""}</div>
    ${use ? `<div class="sw-use">${use}</div>` : ""}
  </div>`;
}

export function pair({ chipHtml, hexText, ratio, aa = true, title, style = "" }) {
  return `<div class="pair" style="${style}">
    <span class="pchip">${chipHtml}</span>
    <div class="pinfo"><div class="pt">${title}</div><div class="ps">${hexText}</div></div>
    <span class="ratio${aa ? "" : " warn"}">${ratio}${aa ? " · AA" : " · non-text"}</span>
  </div>`;
}

export const specLabel = (t, s = "") =>
  `<div class="spec-label"><span class="t">${t}</span>${s ? `<span class="s">${s}</span>` : ""}</div>`;

export const specBox = (label, sub, inner, cls = "") =>
  `<div class="spec-box${cls ? " " + cls : ""}">${specLabel(label, sub)}${inner}</div>`;

export const tyRow = (token, meta, spec, useTitle, useText, specStyle = "") =>
  `<div class="ty-row">
    <div class="tk">${token}<small>${meta}</small></div>
    <div class="spec" style="${specStyle}">${spec}</div>
    <div class="use"><b>${useTitle}</b>${useText}</div>
  </div>`;

export const yes = (txt = "Allow") => `<span class="yes">${esc(txt)}</span>`;
export const no = (txt = "Deny") => `<span class="no">${esc(txt)}</span>`;
export const lock = (txt = "Locked") => `<span class="lock">${esc(txt)}</span>`;
