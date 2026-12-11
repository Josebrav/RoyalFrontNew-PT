import { useEffect, useState, useSyncExternalStore } from "react";
import { useSelector } from "react-redux";

// Tema navideño de todo el sitio (nieve, colores, gorrito en el logo, banner con cuenta regresiva).
// Se enciende solo del 1 de diciembre al 6 de enero, hora Argentina (UTC-3), todos los años
// (hasta el 14 el banner cuenta para el arranque del evento, el 15).
// El admin puede forzarlo desde el Panel de Operaciones: guarda "on" / "off" / "auto" en el
// contenido del sitio (clave xmas.theme), así se apaga o se prende sin tocar código.
// Para probarlo antes de fecha: entrar con ?navidad=1 (y ?navidad=0 para volver a lo normal).

export const XMAS_SITE_KEY = "xmas.theme";
export const XMAS_ASSETS = "/assets/xmas"; // mismas imágenes que la rama del evento (public/assets/xmas/<id>.png)
const AR_OFFSET_MS = -3 * 60 * 60 * 1000;
const PREVIEW_KEY = "rg_xmas_preview";
const SNOW_KEY = "rg_xmas_snow";

/** Fecha "de pared" en Argentina: se leen día/mes/año con los getters UTC. */
const arWall = (now) => new Date(now + AR_OFFSET_MS);

/** ¿Está dentro de la temporada (1 dic 00:00 a 6 ene 23:59, hora AR)? */
export function isXmasSeason(now = Date.now()) {
  const d = arWall(now);
  return d.getUTCMonth() === 11 || (d.getUTCMonth() === 0 && d.getUTCDate() <= 6);
}

/** Momento (ms) de las 00:00 hora AR de una fecha dada. */
const arMidnight = (year, month, day) => Date.UTC(year, month, day) - AR_OFFSET_MS;

/**
 * A qué cuenta el banner: hasta el 14 dic, al arranque del evento (15 dic 00:00); después
 * Navidad (25 dic 00:00) y luego Año Nuevo (1 ene 00:00).
 * Del 1 al 6 de enero ya no hay cuenta: se saluda por el año nuevo.
 */
export function xmasCountdownTarget(now = Date.now()) {
  const d = arWall(now);
  const year = d.getUTCFullYear();
  if (d.getUTCMonth() === 0) return { kind: "newYearDone", year, target: null };
  // Antes del 15: cuenta para el arranque del evento (anticipo para que la gente vuelva ese día).
  if (d.getUTCDate() < 15) return { kind: "eventStart", year: year + 1, target: arMidnight(year, 11, 15) };
  const christmas = arMidnight(year, 11, 25);
  if (now < christmas) return { kind: "christmas", year: year + 1, target: christmas };
  return { kind: "newYear", year: year + 1, target: arMidnight(year + 1, 0, 1) };
}

/** Lee ?navidad=1 / ?navidad=0 una vez y lo recuerda en este navegador. */
function readPreview() {
  try {
    const param = new URLSearchParams(window.location.search).get("navidad");
    if (param === "1") localStorage.setItem(PREVIEW_KEY, "1");
    if (param === "0") localStorage.removeItem(PREVIEW_KEY);
    return localStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}
const previewOn = typeof window !== "undefined" ? readPreview() : false;

/** Decide si el tema va: interruptor del admin primero, después la vista previa, después la fecha. */
export function resolveXmasActive(setting, now = Date.now()) {
  const value = String(setting || "auto").trim().toLowerCase();
  if (value === "off") return previewOn;
  if (value === "on") return true;
  return previewOn || isXmasSeason(now);
}

/** Anticipo: del 1 al 14 de diciembre (hora AR) solo se muestra el banner contando hasta el 15. */
export function isXmasTeaser(now = Date.now()) {
  const d = arWall(now);
  return d.getUTCMonth() === 11 && d.getUTCDate() < 15;
}

/** Hook: ¿va el banner del inicio? En temporada, o en el anticipo (salvo que el admin lo haya apagado). */
export function useXmasBannerVisible() {
  const setting = useSelector((state) => state.siteContent?.[XMAS_SITE_KEY]?.text);
  const active = useXmasActive();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(id);
  }, []);
  const off = String(setting || "").trim().toLowerCase() === "off";
  return active || (!off && isXmasTeaser(now));
}

/** Hook: ¿está activo el tema navideño ahora? Revisa la fecha cada minuto (se prende/apaga solo). */
export function useXmasActive() {
  const setting = useSelector((state) => state.siteContent?.[XMAS_SITE_KEY]?.text);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(id);
  }, []);
  return resolveXmasActive(setting, now);
}

// ---- Preferencia de nieve (por navegador) ----
// "on" / "off" elegido por el jugador; sin elegir, la nieve va salvo que el sistema pida menos movimiento.
const listeners = new Set();
const readSnowPref = () => {
  try {
    return localStorage.getItem(SNOW_KEY);
  } catch {
    return null;
  }
};
const reducedMotionQuery =
  typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

const snowSnapshot = () => {
  const pref = readSnowPref();
  if (pref === "on") return true;
  if (pref === "off") return false;
  return !reducedMotionQuery?.matches;
};
const subscribeSnow = (cb) => {
  listeners.add(cb);
  reducedMotionQuery?.addEventListener?.("change", cb);
  return () => {
    listeners.delete(cb);
    reducedMotionQuery?.removeEventListener?.("change", cb);
  };
};

export function setSnowEnabled(on) {
  try {
    localStorage.setItem(SNOW_KEY, on ? "on" : "off");
  } catch {
    /* sin localStorage: solo dura esta visita */
  }
  listeners.forEach((cb) => cb());
}

/** Hook: ¿el jugador quiere ver la nieve? */
export const useSnowEnabled = () => useSyncExternalStore(subscribeSnow, snowSnapshot, () => false);
