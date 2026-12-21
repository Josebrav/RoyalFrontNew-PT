import { useEffect, useState } from "react";
import axios from "axios";
import API_URL from "../api/rutaApi";
import { xmasAssetUrl } from "./assetUrl";

/**
 * Cosméticos (marcos, avatares 2D, insignias y prendas). El back decide quién tiene qué (modulo
 * cosmetics); acá solo se piden y se dibujan. Las imágenes navideñas salen del bucket S3
 * (VITE_ASSETS_URL, ver utils/assetUrl.js). Las prendas (accesorios) NO se dibujan en la web: se desbloquean en el
 * inventario del RoyalStore (Unity) y el avatar las luce cuando el jugador se las pone ahí.
 */
export const cosmeticImage = (id) => xmasAssetUrl(id);

/**
 * Dónde cae el avatar dentro de cada marco. Cada PNG (512x512, hecho con IA) tiene el hueco con otro
 * tamaño y en otra posición, así que se midió uno por uno: `side` es el lado del cuadrado (en px del PNG)
 * que ocupa el avatar y (cx, cy) su centro. Ese cuadrado tapa todo el hueco y sus bordes quedan bajo la
 * banda del marco, sin asomar por fuera. Si se reemplaza la imagen de un marco hay que volver a medirlo.
 */
const FRAME_PX = 512;
const fit = (side, cx, cy) => {
  const pct = (v) => `${(v / side) * 100}%`;
  return { width: pct(FRAME_PX), height: pct(FRAME_PX), left: pct(side / 2 - cx), top: pct(side / 2 - cy) };
};
const FRAME_FIT = {
  xmas_frame_candycane: fit(406, 256, 238),
  xmas_frame_wreath: fit(377, 256, 226),
  xmas_frame_lights: fit(382, 256, 235),
  xmas_frame_snowflake: fit(388, 256, 248),
  xmas_frame_gifts: fit(380, 257, 225),
  xmas_frame_reindeer: fit(373, 275, 277),
  xmas_frame_goldstar: fit(377, 256, 253),
  xmas_frame_royal: fit(347, 256, 260),
  // Caja de Navidad (25 dic).
  xmas_frame_royalgift: fit(368, 256, 270),
};
/** Marco sin medir: hueco centrado del 72% (1 / 0,72 ≈ 1,39). */
export const FRAME_SCALE = 1.39;
const DEFAULT_FIT = fit(FRAME_PX / FRAME_SCALE, FRAME_PX / 2, FRAME_PX / 2);

// ---- Lo que tiene puesto cada jugador, pedido en tandas (GET /cosmetics/equipped?ids=...) ----

const TTL_MS = 2 * 60 * 1000;
const EMPTY = Object.freeze({ frame: null, avatar: null });
const cache = new Map(); // userId -> { value, at }
const pending = new Set();
const listeners = new Set();
let timer = null;
const CHANGED = "cosmetics:changed";

function flush() {
  timer = null;
  const ids = [...pending];
  pending.clear();
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    axios
      .get(`${API_URL}/cosmetics/equipped`, { params: { ids: batch.join(",") } })
      .then(({ data }) => {
        const now = Date.now();
        for (const id of batch) cache.set(id, { value: data?.[id] || EMPTY, at: now });
      })
      .catch(() => {
        const now = Date.now();
        for (const id of batch) if (!cache.has(id)) cache.set(id, { value: EMPTY, at: now });
      })
      .finally(() => listeners.forEach((fn) => fn()));
  }
}

function request(userId) {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < TTL_MS) return;
  pending.add(userId);
  if (!timer) timer = setTimeout(flush, 60);
}

/** Avisa que el jugador cambió lo que tiene puesto (o ganó algo): se vuelve a pedir. */
export function notifyCosmeticsChanged(userId, equipped) {
  if (userId) {
    if (equipped) cache.set(userId, { value: { ...EMPTY, ...equipped }, at: Date.now() });
    else cache.delete(userId);
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** { frame, avatar } que tiene puesto `userId` (null mientras carga o si no tiene nada). */
export function useEquippedCosmetics(userId) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!userId) return undefined;
    const update = () => setTick((n) => n + 1);
    const onChanged = () => {
      request(userId);
      update();
    };
    listeners.add(update);
    window.addEventListener(CHANGED, onChanged);
    request(userId);
    return () => {
      listeners.delete(update);
      window.removeEventListener(CHANGED, onChanged);
    };
  }, [userId]);
  return (userId && cache.get(userId)?.value) || null;
}

/** El avatar a mostrar: el navideño si tiene uno puesto, si no el de siempre. */
export const avatarSrcWith = (equipped, defaultSrc) => (equipped?.avatar ? cosmeticImage(equipped.avatar) : defaultSrc);

// ---- Capas encima del avatar ----

function LayerImg({ src, style, fallback = null }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src) return null;
  if (failed) return fallback;
  return <img src={src} alt="" draggable={false} onError={() => setFailed(true)} className="absolute pointer-events-none select-none" style={style} />;
}

/**
 * Marco encima del avatar. Va dentro de un contenedor `relative` del mismo tamaño que el avatar y SIN
 * overflow-hidden (el marco sobresale hasta ~25% por lado). Si la imagen del marco todavía no existe se
 * ve un borde navideño provisorio.
 */
export function CosmeticFrame({ equipped, radius = "20%" }) {
  if (!equipped?.frame) return null;
  return (
    <>
      {equipped.frame && (
        <LayerImg
          src={cosmeticImage(equipped.frame)}
          style={{
            ...(FRAME_FIT[equipped.frame] || DEFAULT_FIT),
            // El preflight de Tailwind pone `img { max-width: 100% }`: achicaba el marco al ancho del avatar.
            maxWidth: "none",
            maxHeight: "none",
            zIndex: 3,
          }}
          fallback={
            <span
              className="absolute pointer-events-none"
              style={{
                inset: "-6%",
                zIndex: 3,
                borderRadius: radius,
                border: "3px solid transparent",
                background: "linear-gradient(#0000,#0000) padding-box, repeating-linear-gradient(45deg,#e11d48 0 8px,#f8fafc 8px 16px,#16a34a 16px 24px) border-box",
              }}
            />
          }
        />
      )}
    </>
  );
}

// ---- Mis cosméticos ----

export const fetchMyCosmetics = () => axios.get(`${API_URL}/cosmetics/me`).then(({ data }) => data);

export const equipCosmetic = (userId, type, itemId) =>
  axios.post(`${API_URL}/cosmetics/equip`, { type, itemId }).then(({ data }) => {
    notifyCosmeticsChanged(userId, data?.equipped);
    return data;
  });

export const RARITY = {
  common: { label: "Común", color: "#94a3b8" },
  rare: { label: "Raro", color: "#38bdf8" },
  epic: { label: "Épico", color: "#a855f7" },
  legendary: { label: "Legendario", color: "#f59e0b" },
};
