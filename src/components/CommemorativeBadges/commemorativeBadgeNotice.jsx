import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import axios from "axios";
import API_URL from "../../api/rutaApi";
import { BadgeImage, formatSerial } from "./badgeUtils";

/**
 * Reclama las insignias conmemorativas (Primera Navidad, Fundador) una vez por sesión y, si el
 * servidor entrega alguna nueva, muestra el cartel "¡Recibiste una insignia!" (una por vez).
 */
export default function CommemorativeBadgeNotice() {
  const { currentUser } = useSelector((state) => state);
  const userId = currentUser?.id;
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    if (!userId || currentUser?.isGuest) return;
    const key = `rg_badges_claimed_${userId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    axios
      .post(`${API_URL}/trophies/badges/claim`)
      .then(({ data }) => {
        if (Array.isArray(data?.granted) && data.granted.length) setQueue(data.granted);
      })
      .catch(() => sessionStorage.removeItem(key));
  }, [userId, currentUser?.isGuest]);

  const badge = queue[0];
  if (!badge) return null;
  const close = () => setQueue((q) => q.slice(1));

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4" onClick={close}>
      <div
        className="glass-card rounded-xl p-8 shadow-2xl relative max-w-sm w-full text-center space-y-5 border border-amber-400/40 select-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-glow-spot -top-20 -left-20 pointer-events-none"></div>
        <BadgeImage
          badgeKey={badge.badgeKey}
          src={badge.imageUrl}
          alt={badge.title}
          className="mx-auto w-36 h-36 object-contain drop-shadow-[0_0_24px_rgba(250,204,21,0.45)] relative z-10"
        />
        <div className="space-y-2 relative z-10">
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300">Insignia conmemorativa</p>
          <h2 className="font-headline-md text-headline-md text-white">
            ¡{badge.title} {formatSerial(badge.serial)}!
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            {badge.description} No se va a poder conseguir nunca más: ya está en tu perfil.
          </p>
          <Link to="/perfil" onClick={close} className="inline-block text-sm text-[#c9a84c] underline underline-offset-2">
            Ver mi perfil
          </Link>
        </div>
        <button
          onClick={close}
          className="gold-gradient gold-glow gold-glow-hover w-full py-3.5 px-4 rounded-lg font-headline-sm text-headline-sm text-[#0A0A0F] uppercase tracking-wider transition-all duration-300 transform active:scale-[0.98] cursor-pointer relative z-10"
        >
          ¡Genial!
        </button>
      </div>
    </div>,
    document.body
  );
}
