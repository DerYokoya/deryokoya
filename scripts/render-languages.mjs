import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const user = process.env.GH_USER || "DerYokoya";
const token = process.env.GITHUB_TOKEN;
// Optional comma-separated language names to leave out, e.g. "HTML,CSS"
const hidden = new Set((process.env.HIDE_LANGS || "").split(",").map((s) => s.trim()).filter(Boolean));
const COLORS = ["#4cc9f0", "#d94e64", "#f2b84b", "#9b6bff", "#52b788", "#8fa8c8"];

async function api(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/vnd.github+json", ...(token && { Authorization: `Bearer ${token}` }) },
  });
  // Stop on any error so a partial result never overwrites a good card
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${url}`);
  return res.json();
}

const totals = {};
for (let page = 1; ; page++) {
  const repos = await api(`https://api.github.com/users/${user}/repos?type=owner&per_page=100&page=${page}`);
  for (const repo of repos.filter((r) => !r.fork)) {
    for (const [name, bytes] of Object.entries(await api(repo.languages_url))) {
      if (!hidden.has(name)) totals[name] = (totals[name] || 0) + bytes;
    }
  }
  if (repos.length < 100) break;
}

const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
const sum = sorted.reduce((s, [, b]) => s + b, 0);
if (!sum) throw new Error("No language data found");
const rest = sorted.slice(5).reduce((s, [, b]) => s + b, 0);
const langs = [...sorted.slice(0, 5), ...(rest ? [["Other", rest]] : [])]
  .map(([name, bytes], i) => ({ name, share: bytes / sum, color: COLORS[i] }));

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const height = 130 + Math.ceil(langs.length / 2) * 28;

let x = 30;
const bar = langs.map((l) => {
  const w = l.share * 480;
  const rect = `<rect x="${x.toFixed(2)}" y="82" width="${w.toFixed(2)}" height="12" fill="${l.color}"/>`;
  x += w;
  return rect;
}).join("");

const legendFor = (label) => langs.map((l, i) => {
  const lx = 30 + (i % 2) * 252;
  const ly = 126 + Math.floor(i / 2) * 28;
  return `<circle cx="${lx + 5}" cy="${ly - 5}" r="5" fill="${l.color}"/><text x="${lx + 18}" y="${ly}" fill="#e4f0fc">${esc(label.name(l.name))}</text><text x="${lx + 228}" y="${ly}" text-anchor="end" fill="#8aa8c8">${label.pct((l.share * 100).toFixed(1))}</text>`;
}).join("\n");

const draw = (title, subtitle, legend) => `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="${height}" viewBox="0 0 540 ${height}" font-family="Cinzel, 'Trajan Pro', Georgia, serif" font-size="14">
<defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="#141b24"/><stop offset="1" stop-color="#080b0e"/></linearGradient><clipPath id="c"><rect x="30" y="82" width="480" height="12" rx="6"/></clipPath></defs>
<rect x="4" y="4" width="532" height="${height - 8}" fill="url(#b)" stroke="#8a9aaa" stroke-width="1.5"/>
<rect x="9" y="9" width="522" height="${height - 18}" fill="none" stroke="#7896b4" stroke-opacity=".22"/>
<path d="M4 4h20L4 24zM536 ${height - 4}h-20l20-20z" fill="#c8d8e8"/>
<text x="30" y="43" font-size="20" font-weight="600" letter-spacing="1" fill="#e4f0fc">${title}</text>
<text x="30" y="64" font-size="12" font-style="italic" fill="#7f9ab5">${subtitle}</text>
<g clip-path="url(#c)">${bar}</g>
${legend}
</svg>
`;

mkdirSync(resolve(root, "assets"), { recursive: true });
writeFileSync(resolve(root, "assets/languages.svg"), draw(
  "Most Used Languages", "Public repositories",
  legendFor({ name: (n) => n, pct: (v) => `${v}%` })));
writeFileSync(resolve(root, "assets/languages.fr.svg"), draw(
  "Langages les plus utilisés", "Repos publics",
  legendFor({ name: (n) => (n === "Other" ? "Autres" : n), pct: (v) => `${v.replace(".", ",")} %` })));
console.log(langs.map((l) => `${l.name} ${(l.share * 100).toFixed(1)}%`).join(", "));
