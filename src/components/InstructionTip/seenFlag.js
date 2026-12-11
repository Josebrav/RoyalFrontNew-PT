/**
 * Helpers para guardar en localStorage que un cartel de instrucciones ya se vio.
 * Si localStorage no está disponible (modo privado) el cartel puede volver a salir en la
 * próxima visita; nunca lanza error.
 */
export const wasSeen = (storageKey) => {
  try {
    return localStorage.getItem(storageKey) === "1";
  } catch {
    return false;
  }
};

export const markSeen = (storageKey) => {
  try {
    localStorage.setItem(storageKey, "1");
  } catch {
    // sin localStorage (modo privado) el cartel puede volver a salir en la próxima visita
  }
};
