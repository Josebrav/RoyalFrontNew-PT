/**
 * Baja (y decodifica) imágenes antes de mostrar un cartel, para que no aparezca un recuadro vacío
 * que se va llenando. Resuelve true si todas cargaron, false si alguna falló o tardó más de timeoutMs.
 */
export function preloadImages(urls, timeoutMs = 20000) {
  const list = (urls || []).filter(Boolean);
  if (!list.length) return Promise.resolve(true);
  const one = (src) =>
    new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (img.decode) img.decode().then(() => resolve(true), () => resolve(true));
        else resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = src;
    });
  const all = Promise.all(list.map(one)).then((r) => r.every(Boolean));
  const timeout = new Promise((resolve) => setTimeout(() => resolve(false), timeoutMs));
  return Promise.race([all, timeout]);
}
