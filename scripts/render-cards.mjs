import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "assets/cards");
mkdirSync(outDir, { recursive: true });
const projects = JSON.parse(readFileSync(resolve(root, "projects.json"), "utf8"));

const ICONS = {
  pulse: '<path d="M2 18h7l3-9 6 17 4-11 2 3h6"/>',
  chat: '<path d="M3 5h18v13H11l-5 5v-5H3z"/><path d="M24 12h5v12h-3v4l-5-4h-7v-3"/>',
  quill: '<path d="M27 3C17 5 10 13 8 24c9-2 17-9 19-21zM4 29l17-19"/>',
  terminal: '<path d="M16 2l12 7v14l-12 7-12-7V9z"/><path d="M10 12l5 4-5 4M17 21h6"/>',
};

// [x, y, radius] of the drifting lights
const DOTS = [[352,42,1.6],[390,88,1],[318,70,1.2],[372,136,1.4],[60,306,1],[398,268,1.2]]
  .map(([x, y, r], i) => `<circle class="d" style="animation-delay:-${(i * 0.9).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}"/>`)
  .join("");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// A "\n" in a description forces a line break; long lines still wrap on their own.
function wrap(text, width = 44) {
  return text.split("\n").flatMap((part) => {
    const lines = [];
    let line = "";
    for (const word of part.split(/\s+/).filter(Boolean)) {
      if (line && `${line} ${word}`.length > width) {
        lines.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    return line ? [...lines, line] : lines;
  });
}

function card(p) {
  const lines = wrap(p.description);
  if (lines.length > 4) console.warn(`${p.slug}: description is ${lines.length} lines, only 4 fit`);
  const desc = lines.slice(0, 4)
    .map((l, i) => `<text x="30" y="${180 + i * 25}" font-size="16" fill="#a9bdd1">${esc(l.replace(/'/g, "’"))}</text>`)
    .join("");
  const footerColor = p.slug === "vitalisx" ? "#e8d9a8" : "#8aa8c8";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="340" viewBox="0 0 420 340" font-family="Cinzel, 'Trajan Pro', Georgia, serif">
<style>.g{animation:p 3.5s ease-in-out infinite}.d{fill:#b4dcff;animation:p 5s ease-in-out infinite}@keyframes p{0%,100%{opacity:.2}50%{opacity:.9}}@media (prefers-reduced-motion:reduce){.g,.d{animation:none}}</style>
<defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="#141b24"/><stop offset="1" stop-color="#080b0e"/></linearGradient><radialGradient id="s"><stop stop-color="#64b4ff" stop-opacity=".45"/><stop offset="1" stop-color="#64b4ff" stop-opacity="0"/></radialGradient></defs>
<rect x="4" y="4" width="412" height="332" fill="url(#b)" stroke="#8a9aaa" stroke-width="1.5"/>
<rect x="9" y="9" width="402" height="322" fill="none" stroke="#7896b4" stroke-opacity=".22"/>
<path d="M4 4h20L4 24zM416 336h-20l20-20z" fill="#c8d8e8"/>
<circle class="g" cx="52" cy="52" r="42" fill="url(#s)"/>${DOTS}
<g transform="translate(36 36)" fill="none" stroke="#d8ecff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[p.icon] ?? ICONS.terminal}</g>
<text x="30" y="108" font-size="27" font-weight="600" letter-spacing="1" fill="#e4f0fc">${esc(p.title)}</text>
<path d="M30 130l7-9 5 9 5-9 5 9 5-9 7 9" fill="none" stroke="#6a8aaa" stroke-width="1.3"/>
<text x="30" y="153" font-size="13" font-style="italic" fill="#7f9ab5">${esc(p.stack)}</text>
${desc}
<path d="M30 285h360" stroke="#7896b4" stroke-opacity=".3"/>
<text x="30" y="311" font-size="14" letter-spacing=".5" fill="${footerColor}">${esc(p.footer)}</text>
</svg>`;
}

// Images on GitHub hold a single link, so demo and download links get their own buttons.
function button(p) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="60" viewBox="0 0 200 60" font-family="Cinzel, 'Trajan Pro', Georgia, serif" text-anchor="middle">
<defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="#141b24"/><stop offset="1" stop-color="#080b0e"/></linearGradient></defs>
<rect x="2" y="2" width="196" height="56" fill="url(#b)" stroke="#8a9aaa" stroke-width="1.5"/>
<rect x="6" y="6" width="188" height="48" fill="none" stroke="#7896b4" stroke-opacity=".22"/>
<path d="M2 2h12L2 14zM198 58h-12l12-12z" fill="#c8d8e8"/>
<text x="100" y="24" font-size="11" font-style="italic" fill="#7f9ab5">${esc(p.title)}</text>
<text x="100" y="44" font-size="15" font-weight="600" letter-spacing=".5" fill="#e4f0fc">${esc(p.demo.label)} ↗</text>
</svg>`;
}

// English cards are <slug>.svg, French ones are <slug>.fr.svg
for (const lang of ["en", "fr"]) {
  const ext = lang === "en" ? "svg" : "fr.svg";
  const images = [];
  const buttons = [];
  for (const base of projects) {
    const p = lang === "en" ? base : { ...base, ...base.fr };
    if (lang !== "en" && base.demo) p.demo = { ...base.demo, label: base.fr?.demoLabel ?? base.demo.label };
    writeFileSync(resolve(outDir, `${p.slug}.${ext}`), card(p));
    images.push(`<a href="${p.url}"><img src="./assets/cards/${p.slug}.${ext}" width="400" alt="${esc(p.alt)}"></a>`);
    if (p.demo) {
      writeFileSync(resolve(outDir, `${p.slug}-demo.${ext}`), button(p));
      buttons.push(`<a href="${p.demo.url}"><img src="./assets/cards/${p.slug}-demo.${ext}" width="195" alt="${esc(`${p.title}: ${p.demo.label}`)}"></a>`);
    }
  }
  console.log(`\n<!-- paste into ${lang === "en" ? "README.md" : "README.fr.md"} -->\n<p align="center">\n${images.join("\n")}\n</p>\n<p align="center">\n${buttons.join("\n")}\n</p>`);
}
