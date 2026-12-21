// Insignias conmemorativas (Primera Navidad, Fundador): son trofeos con badgeKey y número de serie
// (ver back modules/trophies/badges). El arte está en el bucket S3 (ver utils/assetUrl.js); mientras no
// exista se dibuja un reemplazo en SVG para que nada quede roto.

import { resolveAssetUrl } from "../../utils/assetUrl";

const svg = (body) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${body}</svg>`);

const FALLBACKS = {
  founder: svg(
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#c98a12"/></linearGradient></defs>` +
      `<path d="M64 6l50 18v34c0 32-22 54-50 64C36 112 14 90 14 58V24z" fill="#1b1430" stroke="url(#g)" stroke-width="7"/>` +
      `<path d="M34 78l-6-34 20 14 16-24 16 24 20-14-6 34z" fill="url(#g)"/><rect x="34" y="82" width="60" height="9" rx="3" fill="url(#g)"/>`
  ),
  first_christmas_2026: svg(
    `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#065f46"/></linearGradient></defs>` +
      `<circle cx="64" cy="64" r="58" fill="#7f1d1d" stroke="#fcd34d" stroke-width="6"/>` +
      `<path d="M64 24l30 46H76l22 26H30l22-26H34z" fill="url(#t)"/><rect x="58" y="96" width="12" height="12" fill="#92400e"/>` +
      `<path d="M64 12l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill="#fcd34d"/>` +
      `<circle cx="52" cy="66" r="4" fill="#fcd34d"/><circle cx="74" cy="80" r="4" fill="#f87171"/><circle cx="60" cy="88" r="4" fill="#93c5fd"/>`
  ),
  christmas_2026: svg(
    `<defs><linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ef4444"/><stop offset="1" stop-color="#7f1d1d"/></linearGradient></defs>` +
      `<circle cx="64" cy="64" r="58" fill="#0f3d2e" stroke="#fcd34d" stroke-width="6"/>` +
      `<rect x="30" y="54" width="68" height="50" rx="5" fill="url(#r)"/><rect x="26" y="42" width="76" height="16" rx="4" fill="#b91c1c"/>` +
      `<rect x="58" y="42" width="12" height="62" fill="#fcd34d"/>` +
      `<path d="M64 42c-8-14-26-16-26-6 0 8 15 8 26 6zM64 42c8-14 26-16 26-6 0 8-15 8-26 6z" fill="#fcd34d"/>`
  ),
};

export function badgeFallback(badgeKey) {
  return FALLBACKS[badgeKey] || FALLBACKS.founder;
}

export function formatSerial(serial) {
  return `#${String(serial ?? 0).padStart(4, "0")}`;
}

export function formatBadgeDate(date) {
  if (!date) return "";
  return new Date(date).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

export function BadgeImage({ badgeKey, src, alt = "", className = "" }) {
  return (
    <img
      src={resolveAssetUrl(src) || badgeFallback(badgeKey)}
      alt={alt}
      className={className}
      draggable={false}
      onError={(e) => {
        if (e.currentTarget.dataset.fallback) return;
        e.currentTarget.dataset.fallback = "1";
        e.currentTarget.src = badgeFallback(badgeKey);
      }}
    />
  );
}
