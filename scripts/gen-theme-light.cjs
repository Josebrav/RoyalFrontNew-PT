// Genera src/theme-light.css: ajustes del modo claro para colores escritos a mano en los
// componentes (pensados para fondo oscuro). Correr con: node scripts/gen-theme-light.cjs
// Lee los colores que se usan en src/ (salvo el panel de admin, que queda siempre oscuro).
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "src");
const OUT = path.join(SRC, "theme-light.css");

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) {
      if (name !== "AdminPanel") walk(p, out);
    } else if (/\.(jsx|js)$/.test(name)) out.push(p);
  }
  return out;
}
const code = walk(SRC).map((f) => fs.readFileSync(f, "utf8")).join("\n");

const toRgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (rgb) => {
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
};
function rgb2hsl([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hsl2hex(h, s, l) {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const t = (x) => {
    x = (x + 1) % 1;
    return x < 1 / 6 ? p + (q - p) * 6 * x : x < 1 / 2 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p;
  };
  return "#" + [t(h + 1 / 3), t(h), t(h - 1 / 3)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
}
/** Mismo tono, oscurecido hasta que se lea sobre blanco (contraste ~4.5:1). */
function darken(hex) {
  const [h, s] = rgb2hsl(toRgb(hex));
  let out = hex;
  for (let l = 0.5; l > 0.05; l -= 0.01) {
    out = hsl2hex(h, Math.min(1, s * 1.05), l);
    if (lum(toRgb(out.slice(1))) < 0.16) break;
  }
  return out;
}
const esc = (cls) => cls.replace(/[[\]#/.:%()]/g, (c) => "\\" + c);

// Fondos oscuros escritos a mano: en claro pasan a tarjeta blanca.
const darkHex = new Set();
for (const m of code.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
  const h = m[1].toLowerCase();
  if (lum(toRgb(h)) < 0.03) darkHex.add(h);
}
const darkSel = [];
for (const h of darkHex) {
  for (const v of [h, h.toUpperCase()]) {
    darkSel.push(`[class*="bg-[#${v}]"]`, `[class*="to-[#${v}]"]`, `[class*="via-[#${v}]"]`);
  }
  // En el atributo style el navegador guarda los colores como rgb(r, g, b), no en hex.
  darkSel.push(`[style*="rgb(${toRgb(h).map((c) => Math.round(c * 255)).join(", ")})"]`);
}
darkSel.push(".glass-card", '[class*="bg-black/"]:not(.absolute):not(.fixed)', '[class*="bg-[#0A0A0F]/"]', '[class*="bg-[#0a0b18]/"]');
const DARK = `:is(${darkSel.join(", ")})`;

// Clases de fondo/degradado translucidas usadas (from-[#ec4899]/20, bg-[#8b5cf6]/15...): sobre blanco
// quedan pastel, asi que esas NO cuentan como "fondo de color sólido".
const translucent = [...new Set([...code.matchAll(/\b(?:from|via|to|bg)-(?:\[#[0-9a-fA-F]{6}\]|[a-z]+-\d{2,3}|white|black)\/(?:\d{1,3}|\[[0-9.]+\])/g)].map((m) => m[0]))];
const TRANSLUCENT = translucent.map((c) => "." + esc(c)).join(", ");
// Fondos de color sólido: el texto blanco se queda blanco.
const COLORED = `:is(.force-dark, .keep-dark, .gold-gradient, .royal-gold-gradient, .game-card-overlay, .xmas-banner, .rg-nav, .swal2-popup, ` +
  `[class*="bg-gradient-"]:not(.bg-clip-text):not(:is(${TRANSLUCENT})), [class*="bg-[#"]:not(:is(${TRANSLUCENT})), [class*="bg-black/"].absolute, [class*="bg-black/"].fixed, ` +
  `[class*="bg-black/"][class*="inset-"], [class*="bg-gradient-"].absolute[class*="from-black"], [class*="bg-gradient-"].absolute[class*="from-[#0"], [style*="background"]:not([style*="rgba("]), ` +
  `[class*="bg-primary"]:not([class*="bg-primary/"]), [class*="bg-error"]:not([class*="bg-error/"]), ` +
  ["red", "green", "emerald", "blue", "sky", "cyan", "teal", "purple", "violet", "fuchsia", "pink", "rose", "amber", "yellow", "orange", "indigo", "lime"]
    .flatMap((c) => [500, 600, 700, 800, 900].map((n) => `.bg-${c}-${n}`)).join(", ") +
  `)`;
const KEEP = `${COLORED}:not(${DARK})`;

// Truco: cada color "de modo claro" es una variable heredable. La raiz en claro la define con el
// color oscurecido; dentro de un fondo de color sólido (KEEP) se anula con "initial", y entonces
// var(--x, original) usa el color original. Asi los selectores grandes aparecen una sola vez.
const textHex = new Set();
for (const m of code.matchAll(/\btext-\[#([0-9a-fA-F]{6})\]/g)) textHex.add(m[1]);
const tw = {
  "green-300": "86efac", "green-400": "4ade80", "amber-50": "fffbeb", "amber-100": "fef3c7", "amber-200": "fde68a",
  "amber-300": "fcd34d", "amber-400": "fbbf24", "yellow-200": "fef08a", "yellow-300": "fde047", "yellow-400": "facc15",
  "emerald-200": "a7f3d0", "emerald-300": "6ee7b7", "emerald-400": "34d399", "sky-200": "bae6fd", "sky-300": "7dd3fc",
  "red-300": "fca5a5", "red-400": "f87171", "cyan-300": "67e8f9", "cyan-400": "22d3ee", "purple-300": "d8b4fe",
  "purple-400": "c084fc", "pink-300": "f9a8d4", "violet-300": "c4b5fd", "zinc-200": "e4e4e7", "zinc-300": "d4d4d8",
  "gray-300": "d1d5db", "blue-300": "93c5fd", "orange-300": "fdba74", "teal-300": "5eead4",
};
const colorVars = []; // [nombre, valor en claro]
const colorRules = [];
for (const h of [...textHex].sort()) {
  const lo = h.toLowerCase();
  if (lum(toRgb(lo)) < 0.3) continue;
  const v = `--lt-${h}`;
  if (!colorVars.some(([n]) => n === v)) colorVars.push([v, darken(lo)]);
  colorRules.push(`html.theme-light .${esc(`text-[#${h}]`)} { color: var(${v}, #${lo}); }`);
}
for (const [k, h] of Object.entries(tw)) {
  if (lum(toRgb(h)) < 0.3) continue;
  colorVars.push([`--lt-${k}`, darken(h)]);
  colorRules.push(`html.theme-light .text-${k} { color: var(--lt-${k}, #${h}); }`);
}
// Variantes con opacidad usadas (text-white/70, bg-white/5, border-white/10...)
const alphas = (prefix) => [...new Set([...code.matchAll(new RegExp(`\\b${prefix}-white\\/(\\[?[0-9.]+\\]?)`, "g"))].map((m) => m[1]))];
const alphaVal = (a) => (a.startsWith("[") ? a.slice(1, -1) : String(Number(a) / 100));

const baseVars = [
  ["--lt-white", "var(--site-ink)"],
  ["--lt-white-soft", "rgb(92 86 71)"],
  ["--lt-bg-white", "rgba(60, 45, 0, 0.045)"],
  ["--lt-border-white", "rgba(60, 45, 0, 0.12)"],
  ["--lt-grad-text", "linear-gradient(90deg, #a86f00, #c2417a 50%, #0369a1)"],
];
// Paleta de Tailwind con opacidad (text-amber-200/80...): mismo color oscurecido.
for (const m of new Set([...code.matchAll(/\btext-([a-z]+-\d{2,3})\/(\d{1,3})\b/g)].map((x) => x[0]))) {
  const [, k, a] = /text-([a-z]+-\d{2,3})\/(\d{1,3})/.exec(m);
  if (!tw[k] || lum(toRgb(tw[k])) < 0.3) continue;
  if (!colorVars.some(([n]) => n === `--lt-${k}`)) colorVars.push([`--lt-${k}`, darken(tw[k])]);
  const [r, g, b] = toRgb(tw[k]).map((c) => Math.round(c * 255));
  colorRules.push(`html.theme-light .${esc(m)} { color: var(--lt-${k}, rgb(${r} ${g} ${b} / ${Number(a) / 100})); }`);
}
const allVars = [...baseVars, ...colorVars];

let css = `/* GENERADO por scripts/gen-theme-light.cjs - no editar a mano.
   Modo claro: los componentes escritos para fondo oscuro (text-white, bg-white/5, tarjetas con
   fondo #0d0f1f...) se pasan a tarjeta blanca y tinta oscura. Lo que tiene fondo de color sólido
   (botones dorados, degradados, imagenes) conserva sus colores. El panel de admin no se toca. */\n\n`;

css += `html.theme-light {\n${allVars.map(([n, v]) => `  ${n}: ${v};`).join("\n")}\n}\n`;
css += `html.theme-light ${KEEP} {\n${allVars.map(([n]) => `  ${n}: initial;`).join("\n")}\n}\n`;
css += `html.theme-light ${DARK}:not(.force-dark):not(.force-dark *):not(.keep-dark):not(.keep-dark *) {
  background: #ffffff !important;
  border-top-color: #ece6d6 !important;
  border-right-color: #ece6d6 !important;
  border-bottom-color: #ece6d6 !important;
  box-shadow: 0 6px 18px -12px rgba(120, 90, 0, 0.35) !important;
${allVars.map(([n, v]) => `  ${n}: ${v};`).join("\n")}
}\n\n`;

css += `html.theme-light ${DARK}:not([class*="border-l-"]):not([style*="border-left"]):not(.force-dark):not(.force-dark *):not(.keep-dark):not(.keep-dark *) { border-left-color: #ece6d6 !important; }\n`;
css += `html.theme-light .text-white { color: var(--lt-white, #fff); }\n`;
for (const a of alphas("text")) css += `html.theme-light .${esc(`text-white/${a}`)} { color: var(--lt-white-soft, rgb(255 255 255 / ${alphaVal(a)})); }\n`;
for (const a of alphas("bg")) css += `html.theme-light .${esc(`bg-white/${a}`)} { background-color: var(--lt-bg-white, rgb(255 255 255 / ${alphaVal(a)})); }\n`;
for (const a of alphas("border")) css += `html.theme-light .${esc(`border-white/${a}`)} { border-color: var(--lt-border-white, rgb(255 255 255 / ${alphaVal(a)})); }\n`;
const dirs = { r: "right", l: "left", t: "top", b: "bottom", tr: "top right", tl: "top left", br: "bottom right", bl: "bottom left" };
for (const [k, d] of Object.entries(dirs)) {
  css += `html.theme-light .bg-clip-text.text-transparent.bg-gradient-to-${k} { background-image: var(--lt-grad-text, linear-gradient(to ${d}, var(--tw-gradient-stops))); }\n`;
}
css += `html.theme-light footer img.grayscale { filter: none !important; }\n`;
css += `html.theme-light .watermark-bg { color: rgba(168, 117, 0, 0.05); }\n\n`;
css += colorRules.join("\n") + "\n";

fs.writeFileSync(OUT, css);
console.log(`theme-light.css: ${darkHex.size} fondos oscuros, ${colorRules.length} colores de texto, ${css.length} bytes`);
