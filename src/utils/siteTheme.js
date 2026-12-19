import { useSyncExternalStore } from "react";

// Tema del sitio: "light" (blanco y amarillo, el de siempre desde dic 2026) o "dark" (los colores
// oscuros de antes). Se recuerda en este navegador. index.html aplica la clase antes de pintar
// (theme-light / theme-dark en <html>) para que no parpadee al cargar.
const KEY = "rg_theme";
const listeners = new Set();

export function getSiteTheme() {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applySiteTheme(theme) {
  const root = document.documentElement;
  const dark = theme === "dark";
  root.classList.toggle("theme-dark", dark);
  root.classList.toggle("dark", dark);
  root.classList.toggle("theme-light", !dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#0b0b10" : "#ffd21f");
}

export function setSiteTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* sin storage: vale solo para esta visita */
  }
  applySiteTheme(theme);
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useSiteTheme() {
  return useSyncExternalStore(subscribe, getSiteTheme, () => "light");
}
