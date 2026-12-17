// Juego al que quería entrar un invitado (ej. royaljuegos.com/game/bingo sin sesión): RequireAuth lo
// guarda antes de mandarlo al inicio con el registro abierto, y el registro / login lo lleva directo
// ahí en vez de al inicio. Vence a los 30 minutos para no sorprender a quien se registra mucho después.
const KEY = "afterAuthPath";
const TTL_MS = 30 * 60 * 1000;

export function rememberAfterAuth(path) {
  if (!path || !path.startsWith("/game/")) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    // sin sessionStorage (modo privado): va al inicio como siempre
  }
}

/** Devuelve el destino guardado (y lo borra) o null. */
export function takeAfterAuth() {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!raw) return null;
    const { path, at } = JSON.parse(raw);
    if (typeof path !== "string" || !path.startsWith("/game/") || Date.now() - at > TTL_MS) return null;
    return path;
  } catch {
    return null;
  }
}
