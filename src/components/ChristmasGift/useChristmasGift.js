import { useEffect, useState } from "react";
import axios from "axios";
import API_URL from "../../api/rutaApi";

// Caja de Navidad 2026 (back: modules/christmas-gift). Un estado compartido para el aviso de App y el
// regalo del home, así se pide una sola vez y los dos se enteran al abrirla.
//   state: available | claimed | not_eligible | not_started | ended
const listeners = new Set();
let current = { userId: null, data: null, loading: false };

function set(next) {
  current = { ...current, ...next };
  listeners.forEach((fn) => fn(current));
}

export function refreshChristmasGift(userId) {
  if (!userId) return Promise.resolve(null);
  set({ userId, loading: true });
  return axios
    .get(`${API_URL}/christmas-gift/me`)
    .then(({ data }) => {
      if (current.userId === userId) set({ data, loading: false });
      return data;
    })
    .catch(() => {
      if (current.userId === userId) set({ data: null, loading: false });
      return null;
    });
}

/** Abre la caja. Devuelve { alreadyClaimed, balance, gift }. */
export async function claimChristmasGift(userId) {
  const { data } = await axios.post(`${API_URL}/christmas-gift/claim`);
  if (current.userId === userId) {
    set({ data: { ...(current.data || {}), state: "claimed", gift: data.gift } });
  }
  return data;
}

export const OPEN_CHRISTMAS_GIFT = "christmas-gift:open";
/** Pide al modal (montado en App) que se abra. Lo usa el regalo del home. */
export const openChristmasGiftModal = () => window.dispatchEvent(new CustomEvent(OPEN_CHRISTMAS_GIFT));

export default function useChristmasGift(user) {
  const userId = user?.id && !user?.isGuest ? user.id : null;
  const [state, setState] = useState(current);

  useEffect(() => {
    listeners.add(setState);
    return () => listeners.delete(setState);
  }, []);

  useEffect(() => {
    if (!userId) return;
    if (current.userId !== userId || (!current.data && !current.loading)) refreshChristmasGift(userId);
  }, [userId]);

  const data = state.userId === userId ? state.data : null;
  return { data, loading: state.userId === userId && state.loading, userId };
}
