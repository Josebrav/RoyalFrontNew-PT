import XmasAsset from "../Xmas/xmasAsset";
import { t } from "../../i18n/strings";

// Arte de la Caja de Navidad desde el bucket S3 (xmas_icon_gift, xmas_reward_burst); si no carga,
// un dibujo en SVG/CSS para que nada quede roto.

function GiftSvg({ className = "" }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cg-box" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ef4444" />
          <stop offset="1" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id="cg-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="1" stopColor="#c98a12" />
        </linearGradient>
      </defs>
      <rect x="18" y="56" width="92" height="62" rx="6" fill="url(#cg-box)" />
      <rect x="12" y="40" width="104" height="22" rx="5" fill="#b91c1c" />
      <rect x="57" y="40" width="14" height="78" fill="url(#cg-gold)" />
      <path d="M64 40c-10-18-34-22-34-8 0 10 20 10 34 8zM64 40c10-18 34-22 34-8 0 10-20 10-34 8z" fill="url(#cg-gold)" />
      <circle cx="64" cy="40" r="7" fill="#fcd34d" />
    </svg>
  );
}

/**
 * Ícono web de la prenda sorpresa. El id de la prenda no cambia, pero el bastón de caramelo tiene
 * ícono propio para mujer (labios rosados): users.sexo 'M' → xmas_acc_candycane_m; hombre o sin
 * sexo → xmas_acc_candycane (mismo criterio que genderOfSexo del back).
 */
const FEMALE_ICONS = { xmas_acc_candycane: "xmas_acc_candycane_m" };
export function giftItemIconId(itemId, sexo) {
  if (!itemId) return null;
  return sexo === "M" ? FEMALE_ICONS[itemId] || itemId : itemId;
}

export function GiftBox({ className = "w-32 h-32" }) {
  return <XmasAsset id="xmas_icon_gift" alt={t("xmasGift.kicker")} className={`${className} object-contain`} fallback={<GiftSvg className={className} />} />;
}

export function RewardBurst({ className = "" }) {
  return (
    <XmasAsset
      id="xmas_reward_burst"
      alt=""
      className={`${className} object-contain`}
      fallback={<span className={`${className} cg-burst-css`} aria-hidden="true" />}
    />
  );
}
