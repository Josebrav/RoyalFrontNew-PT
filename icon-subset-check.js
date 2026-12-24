import fs from "fs";
import path from "path";

/**
 * index.html pide a Google Fonts solo los iconos de Material Symbols que usa el sitio (icon_names=...).
 * Un icono nuevo que no esté en esa lista se ve como texto ("person" en vez del dibujo). Este chequeo
 * busca en src/ los iconos escritos dentro de <span className="material-symbols-outlined"> (texto fijo
 * o strings de un ternario) y avisa en el build si falta alguno. Solo avisa: no corta el deploy.
 */
export default function iconSubsetCheck() {
  return {
    name: "icon-subset-check",
    apply: "build",
    buildStart() {
      const html = fs.readFileSync("index.html", "utf8");
      const listed = new Set((/icon_names=([a-z0-9_,]+)/.exec(html)?.[1] || "").split(","));
      const used = new Map();
      const walk = (dir) => {
        for (const f of fs.readdirSync(dir)) {
          const p = path.join(dir, f);
          if (fs.statSync(p).isDirectory()) { if (f !== "assets") walk(p); continue; }
          if (!/\.(jsx?|tsx?)$/.test(f)) continue;
          const src = fs.readFileSync(p, "utf8");
          for (const m of src.matchAll(/material-symbols-outlined[^>]*>\s*([a-z][a-z0-9_]*)\s*</g)) used.set(m[1], p);
          for (const m of src.matchAll(/material-symbols-outlined[^>]*>\s*\{([^}]{1,120})\}/g)) {
            for (const s of m[1].matchAll(/["'`]([a-z][a-z0-9_]*)["'`]/g)) used.set(s[1], p);
          }
        }
      };
      walk("src");
      const missing = [...used].filter(([name]) => !listed.has(name));
      if (missing.length) {
        this.warn(
          `Iconos que faltan en icon_names de index.html (se verian como texto): ` +
          missing.map(([n, p]) => `${n} (${p})`).join(", ") +
          `. Agregalos a la lista en orden alfabetico.`,
        );
      }
    },
  };
}
