// Imágenes pesadas (evento de Navidad: marcos, avatares, insignias, íconos, banners) servidas desde S3,
// no desde Vercel. Se suben convertidas a WebP con el script del back (npm run assets:xmas).
//
// VITE_ASSETS_URL: carpeta base en el bucket, ej. https://royaljuegos-imagenes.s3.us-east-2.amazonaws.com/assets
//   (mañana puede ser un dominio de CloudFront: solo cambia esta variable).
// VITE_ASSETS_VERSION: número que va en la URL (?v=). Las imágenes se guardan con caché de 1 año, así
//   que al reemplazar alguna se sube este número y todos ven la nueva.
// Sin VITE_ASSETS_URL (desarrollo) se usan los PNG de public/assets/xmas, como antes.
const BASE = (import.meta.env.VITE_ASSETS_URL || "").trim().replace(/\/+$/, "");
const VERSION = (import.meta.env.VITE_ASSETS_VERSION || "").trim();

/** URL de una imagen navideña por su id (xmas_frame_lights, badge_founder...). */
export function xmasAssetUrl(id) {
  if (!id) return null;
  if (!BASE) return `/assets/xmas/${id}.png`;
  return `${BASE}/xmas/${id}.webp${VERSION ? `?v=${encodeURIComponent(VERSION)}` : ""}`;
}

/**
 * Las URL que guarda el back (trofeos e insignias: "/assets/xmas/<id>.png") pasan al bucket.
 * Cualquier otra URL (S3 del panel, Cloudinary, data:) queda igual.
 */
export function resolveAssetUrl(url) {
  const m = /^\/assets\/xmas\/([A-Za-z0-9_-]+)\.(?:png|webp)$/.exec(url || "");
  return m ? xmasAssetUrl(m[1]) : url;
}
