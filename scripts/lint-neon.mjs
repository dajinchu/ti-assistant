#!/usr/bin/env node
// Checks stylesheets and TSX inline styles against DESIGN.md.
//   node scripts/lint-neon.mjs            → report everything
//   node scripts/lint-neon.mjs --changed  → only files changed vs HEAD
// A line can opt out with a trailing comment: /* neon-ok: reason */ or
// // neon-ok: reason (on the same line or the next one)
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const changedOnly = process.argv.includes("--changed");

const list = (cmd) =>
  execSync(cmd, { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
let files = list(
  "git ls-files --cached --others --exclude-standard -- 'app/**/*.scss' 'src/**/*.scss' 'public/*.css' 'app/**/*.tsx' 'src/**/*.tsx'",
);
if (changedOnly) {
  const changed = new Set(
    list("git diff --name-only HEAD; git ls-files --others --exclude-standard"),
  );
  files = files.filter((f) => changed.has(f));
}

// Beam widths allowed as raw values (tokens are always fine).
const BEAMS = new Set(["0", "1px", "2px", "3.5px", "2.5px"]);
const isBeamValue = (v) =>
  BEAMS.has(v) || /var\(--(beam|frame-beam|border-size|fb|t)\b/.test(v) || /^calc\(var\(--beam/.test(v);

const RULES = [
  {
    id: "radius",
    why: "No rounded rectangles; only circles (50%/100%) or 0.",
    css: /border(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*([^;]+)/,
    tsx: /borderRadius\s*:\s*["'`]?([^,}"'`]+)/,
    bad: (v) => {
      const t = v.trim().replace(/^["'`]|["'`,]+$/g, "");
      return !/^(0|0px|0rem|50%|100%|9999px|inherit|unset|initial)(?![\w.])/.test(t) && !/var\(|size \/ 2/.test(t);
    },
  },
  {
    id: "beam",
    why: "Border widths are beam tokens: --beam-hair 1px, --beam 2px, --beam-heavy 3.5px.",
    css: /(?<![-\w])border(?:-(?:top|right|bottom|left))?(?:-width)?\s*:\s*([^;]+)/,
    tsx: /\bborder(?:Top|Right|Bottom|Left)?(?:Width)?\s*:\s*["'`]([^"'`]+)/,
    bad: (v) => {
      const w = v.trim().split(/\s+/)[0];
      if (/^(none|0|inherit|unset|initial|transparent|solid|dashed|dotted)$/.test(w)) return false;
      if (!/^[\d.]/.test(w) && !/^var|^calc/.test(w)) return false;
      return !isBeamValue(w);
    },
  },
  {
    id: "inset-bar",
    why: "Inset accent lines are beam widths (1px, 2px, 3.5px or the heavy 2.5px-on-1px-border).",
    css: /inset\s+(-?[\d.]+(?:px|rem)?)\s+(-?[\d.]+(?:px|rem)?)\s+0\b/,
    bad: (a, b) => [a, b].some((x) => x && !/^-?0(px|rem)?$/.test(x) && !BEAMS.has(x.replace(/^-/, ""))),
  },
  {
    id: "weight",
    why: "Jura has two weights: 500 and 700.",
    css: /font-weight\s*:\s*([^;!]+)/,
    tsx: /fontWeight\s*:\s*["'`]?(\d{3}|bold|normal)/,
    bad: (v) => !/^(500|700|inherit|unset|initial|normal|bold|var\()/.test(v.trim()),
  },
  {
    id: "font",
    why: "Use the font tokens (--main-font, --primary-font, --numeral-font, --tab-font).",
    css: /font-family\s*:\s*([^;]+)/,
    tsx: /fontFamily\s*:\s*["'`]([^"'`]+)/,
    bad: (v) => !/var\(--|inherit|unset|initial/.test(v),
  },
  {
    id: "raster-icon",
    why: "UI images are stroked SVG; PNG/WebP only for map artwork (systems, flags).",
    css: /url\(["']?([^)"']+\.(?:png|webp|jpe?g|gif))/,
    tsx: /["'`](\/images\/[^"'`]+\.(?:png|webp|jpe?g|gif))/,
    bad: (v) => !/\/images\/(systems|flags|pwa)\/|favicon|apple-touch|android-chrome/.test(v),
  },
  {
    id: "blur",
    why: "No blur (a raster effect). Dim what's behind with page colour instead.",
    css: /(?:backdrop-)?filter\s*:[^;]*blur\(\s*([^)]+)\)/,
    tsx: /(?:backdropFilter|filter)\s*:[^,}]*blur\(([^)]*)\)/,
    bad: (v) => !/^0(px|rem)?$/.test(v.trim()),
  },
  {
    id: "nested-has",
    why: ":has() inside :has() is invalid CSS; the browser drops the whole rule.",
    css: /:has\((?:[^()]|\([^()]*\))*:has\(/,
    bad: () => true,
  },
  {
    id: "glow-level",
    why: "Text glows use the three phosphor levels: var(--glow-1/2/3) or neon.glow (one 4.8px bloom; 0.8rem only in level 3).",
    css: /text-shadow:\s*0\s+0\s+([\d.]+(?:px|rem)?)/,
    bad: (v) => !["4.8px", "0.8rem"].includes(v),
  },
  {
    id: "icon-glow-level",
    why: "Icons, lines and frames bloom with filter: url(#phosphor), the same bloom as text (--glow-1). No drop-shadow glows.",
    css: /drop-shadow\(/,
    bad: () => true,
  },
  {
    id: "left-bar",
    why: "No thick left-edge accent bars (an old-design holdover). Frame the whole box, or mark state with colour and glow.",
    css: /inset\s+(var\(--beam[a-z-]*\)|[1-9][\d.]*(px|rem))\s+0\s+0\s|border-left:\s*(var\(--beam|[1-9])/,
    bad: () => true,
  },
  {
    id: "cross-module",
    why: "A module styles only its own classes. Don't select another module's classes ([class*=\"__X\"]); have the child style itself for a data-attribute context (DESIGN.md, CSS architecture).",
    css: /\[class[*$^|~]?=\s*["']?[\w-]*__/,
    bad: () => true,
  },
  {
    id: "important",
    why: "No !important: global CSS is layered below modules, so a rule that loses is in the wrong file.",
    css: /!important/,
    bad: () => true,
  },
  {
    id: "doubled-class",
    why: "No doubled classes (.X.X) to win specificity.",
    css: /\.([A-Za-z][\w-]*)\.\1(?![\w-])/,
    bad: () => true,
  },
  {
    id: "token-redefined",
    why: "Shared tokens are defined once, in public/tokens.css.",
    css: /^\s*--(neon-[\w-]+|glow-\d|beam(-[\w-]+)?|panel-\d|hue-[\w-]+|sc-\d[\w-]*|[a-z]+-faction-(color|border)|[a-z]+-tech-color|(muted|dimmed|between|passed)-text|disabled-(fg|bg)|background-color|foreground-color)\s*:/,
    bad: () => true,
    skip: (f) => f === "public/tokens.css",
  },
  {
    id: "scanline",
    why: "No raster screen effects (use neon.raster for a local fill).",
    css: /repeating-linear-gradient\(\s*(0deg|180deg|to bottom)/,
    bad: () => true,
  },
];

let count = 0;
const byRule = {};
for (const f of files) {
  const isTsx = f.endsWith(".tsx");
  const lines = readFileSync(ROOT + f, "utf8").split("\n");
  lines.forEach((line, i) => {
    // An exception comment counts on its own line or the line before or after (Prettier
    // moves a trailing comment there when it wraps a long line).
    if (/neon-ok/.test(line) || /neon-ok/.test(lines[i + 1] ?? "") || /neon-ok/.test(lines[i - 1] ?? "") || /^\s*(\/\/|\*|\/\*)/.test(line)) return;
    for (const r of RULES) {
      if (r.skip?.(f)) continue;
      const re = isTsx ? r.tsx : r.css;
      if (!re) continue;
      const m = line.match(re);
      if (m && r.bad(...m.slice(1))) {
        count++;
        (byRule[r.id] ||= []).push(`${f}:${i + 1}  ${line.trim().slice(0, 100)}`);
      }
    }
  });
}

for (const r of RULES) {
  const hits = byRule[r.id];
  if (!hits) continue;
  console.log(`\n✗ ${r.id} (${hits.length}) — ${r.why}`);
  for (const h of hits) console.log("  " + h);
}
console.log(count ? `\n${count} problem(s). See DESIGN.md.` : "✓ neon lint clean");
process.exitCode = count ? 1 : 0;
void relative;
