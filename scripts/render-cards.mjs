import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const outDir = resolve(root, "assets/cards");
mkdirSync(outDir, { recursive: true });

const projects = JSON.parse(readFileSync(resolve(root, "projects.json"), "utf8"));

// Simple icon paths (stroke-based, 24x24 viewBox)
const ICONS = {
  pulse:    "M2 12h4l2-6 4 12 2-6h8",
  chat:     "M4 5h16v10H8l-4 4V5z M8 9h8 M8 12h5",
  quill:    "M4 20c4-10 8-14 16-16-2 8-6 12-16 16z M9 15l3 3",
  terminal: "M4 6l6 6-6 6 M12 18h8",
};

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Wrap description to ~38 chars per line, max 4 lines
function wrap(text, width = 38, maxLines = 4) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > width) {
      lines.push(line.trim());
      line = w;
    } else {
      line = (line + " " + w).trim();
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s+\S*$/, "") + "…";
  }
  return lines;
}

function card(p) {
  const descLines = wrap(p.description);
  const descSvg = descLines
    .map((l, i) => `<text x="32" y="${150 + i * 26}" class="desc">${esc(l)}</text>`)
    .join("\n  ");

  const icon = ICONS[p.icon] ?? ICONS.terminal;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300" role="img" aria-label="${esc(p.alt)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b1220"/>
      <stop offset="1" stop-color="#111827"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#7dd3fc" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#7dd3fc" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="clip"><rect width="400" height="300" rx="12"/></clipPath>
  </defs>

  <rect width="400" height="300" rx="12" fill="url(#bg)"/>
  <g clip-path="url(#clip)">
    <circle cx="52" cy="52" r="40" fill="url(#glow)"/>
    <circle cx="360" cy="40" r="2" fill="#7dd3fc" opacity="0.7"/>
    <circle cx="330" cy="90" r="1.5" fill="#7dd3fc" opacity="0.5"/>
    <circle cx="370" cy="170" r="1.5" fill="#7dd3fc" opacity="0.6"/>
    <circle cx="350" cy="240" r="2" fill="#7dd3fc" opacity="0.4"/>
  </g>

  <g transform="translate(32,32)">
    <path d="${icon}" fill="none" stroke="#93c5fd" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>

  <text x="32" y="96" class="title">${esc(p.title)}</text>
  <g stroke="#475569" stroke-width="1.5" stroke-linecap="round">
    <path d="M32 112 l6 -6 l6 6"/>
    <path d="M44 112 l6 -6 l6 6"/>
    <path d="M56 112 l6 -6 l6 6"/>
  </g>
  <text x="32" y="130" class="stack">${esc(p.stack)}</text>

  ${descSvg}

  <line x1="32" y1="248" x2="368" y2="248" stroke="#1f2937" stroke-width="1"/>
  <text x="32" y="272" class="footer">${esc(p.footer)}</text>

  <style>
    .title  { fill:#f8fafc; font: 700 30px 'Helvetica Neue', Arial, sans-serif; }
    .stack  { fill:#94a3b8; font: italic 13px 'Helvetica Neue', Arial, sans-serif; }
    .desc   { fill:#cbd5e1; font: 15px 'Helvetica Neue', Arial, sans-serif; }
    .footer { fill:#7dd3fc; font: 13px 'Helvetica Neue', Arial, sans-serif; }
  </style>
</svg>
`;
}

const images = [];
for (const p of projects) {
  writeFileSync(resolve(outDir, `${p.slug}.svg`), card(p));
  images.push(`<a href="${p.url}"><img src="./assets/cards/${p.slug}.svg" width="400" alt="${esc(p.alt)}"></a>`);
  console.log(`wrote assets/cards/${p.slug}.svg`);
}

console.log("\n<!-- paste into README -->\n<p align=\"center\">\n" + images.join("\n") + "\n</p>");