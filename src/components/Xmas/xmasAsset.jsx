import { useState } from "react";
import { XMAS_ASSETS } from "../../utils/xmasTheme";

// Imagen del tema navideño servida desde public/assets/xmas/<id>.png (Cloudinary está deshabilitado).
// Mientras la imagen no exista, se muestra `fallback` (un dibujo en CSS), así nada queda roto.
export default function XmasAsset({ id, alt = "", className = "", fallback = null, ...rest }) {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  return (
    <img
      src={`${XMAS_ASSETS}/${id}.png`}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      draggable={false}
      {...rest}
    />
  );
}
