import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import API_URL from "../api/rutaApi";
import { notifyCosmeticsChanged } from "./cosmetics";

// Aviso entre componentes (página del evento, menú lateral, tarjeta del inicio) de que cambió el progreso.
const CHANGED = "christmas:changed";
export const notifyChristmasChanged = () => window.dispatchEvent(new Event(CHANGED));

/**
 * Evento de Navidad del jugador (GET /events/navidad/me): copos, casillas, misiones de hoy.
 * `refreshKey` vuelve a pedirlo cuando cambia (ej. la ruta, al salir de un juego).
 */
export default function useChristmasEvent(userId, refreshKey) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    if (!userId) return Promise.resolve();
    return axios
      .get(`${API_URL}/events/navidad/me`)
      .then(({ data: res }) => {
        setData(res);
        setError(null);
      })
      .catch((e) => setError(e?.response?.data?.message || "No se pudo cargar el evento de Navidad"));
  }, [userId]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  useEffect(() => {
    window.addEventListener(CHANGED, load);
    return () => window.removeEventListener(CHANGED, load);
  }, [load]);

  return { data, error, reload: load };
}

/** Reclama una casilla (o todas las abiertas si step es null). */
export const claimChristmasSteps = (userId, step = null) =>
  axios.post(`${API_URL}/events/navidad/claim`, step == null ? {} : { step }).then(({ data }) => {
    notifyChristmasChanged();
    if (data?.items?.length) notifyCosmeticsChanged(userId);
    return data;
  });

export const claimChristmasMission = (missionId) =>
  axios.post(`${API_URL}/events/navidad/missions/${encodeURIComponent(missionId)}/claim`).then(({ data }) => {
    notifyChristmasChanged();
    return data;
  });

export const formatNumber = (n) => Number(n || 0).toLocaleString("es-AR");

/** El evento se muestra en el menú y el inicio mientras se puedan sumar copos o reclamar premios. */
export const christmasVisible = (data) => !!(data && (data.active || data.claimOpen));
