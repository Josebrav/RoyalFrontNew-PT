import { useState } from "react";
import { xmasAssetUrl } from "../../utils/assetUrl";

// Imagen del tema navideño servida desde el bucket S3 (VITE_ASSETS_URL, ver utils/assetUrl.js).
// Mientras la imagen no exista, se muestra `fallback` (un dibujo en CSS), así nada queda roto.
export default function XmasAsset({ id, alt = "", className = "", fallback = null, ...rest }) {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  return (
    <img
      src={xmasAssetUrl(id)}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      draggable={false}
      {...rest}
    />
  );
}
