import { useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import logo from "../../assets/LogoOficial.webp";

export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.royaljuegos.app";

// La app esta solo en Google Play: el aviso sale en celulares y tablets Android, no en iPhone ni en PC.
// Los robots de Google tambien dicen "Android": a ellos no se les muestra (taparia la pagina en el buscador).
const isAndroid = () => {
  const ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
  return /android/i.test(ua) && !/bot|crawler|spider|lighthouse|google-inspectiontool/i.test(ua);
};

// Rutas donde no se muestra: el panel de administracion, las vueltas de los pagos y las paginas de
// informacion (fichas de juegos, noticias, legales...), que tienen que poder leerse sin la app.
const SKIP = /^\/(admin|mercadopago|eliminar-cuenta|privacidad|terminos-y-condiciones|cumplimiento|juegos\/|noticias|preguntas-frecuentes|about|contacto|rangos)/;

const DISMISS_KEY = "appGateDismissed";

/**
 * Pantalla completa para quien entra desde un Android: para jugar en RoyalJuegos tiene que descargar la
 * app de la Play Store. Abajo queda un link chico "seguir en la web" que solo vale por esta visita (al
 * volver a abrir la pagina sale de nuevo).
 */
export default function AppDownloadGate() {
  const location = useLocation();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  if (dismissed || !isAndroid() || SKIP.test(location.pathname)) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* sin storage: se cierra igual por esta vez */
    }
    setDismissed(true);
  };

  return createPortal(
    <div
      // keep-dark: la pantalla es oscura en los dos temas (sin esto el tema claro le oscurecia las letras)
      className="keep-dark fixed inset-0 z-[100000] flex items-center justify-center p-5 overflow-y-auto"
      style={{ background: "radial-gradient(90% 60% at 50% 20%, rgba(124,58,237,0.45), rgba(7,6,26,0.97) 70%)", backdropFilter: "blur(10px)" }}
    >
      <style>{GATE_CSS}</style>
      <div className="gate-card relative w-full max-w-sm rounded-[22px] p-[2px]">
        <div className="relative rounded-[20px] px-6 pt-7 pb-6 text-center overflow-hidden" style={{ background: "linear-gradient(180deg,#24124f 0%,#130b33 55%,#0a0820 100%)" }}>
          {/* brillo de fondo */}
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(247,205,79,0.28), transparent 65%)" }} />

          <img src={logo} alt="RoyalJuegos" className="gate-logo relative mx-auto w-56 h-auto" />

          <div className="relative mt-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[#1a1206]" style={{ background: "linear-gradient(90deg,#fff0a8,#f7cd4f)" }}>
            <span className="material-symbols-outlined text-[14px]">smartphone</span>
            Nueva app oficial
          </div>

          <h2 className="relative mt-3 text-[28px] leading-[1.05] font-black uppercase text-white" style={{ textShadow: "0 2px 0 #000, 0 0 18px rgba(167,139,250,0.6)" }}>
            Descargá
            <br />
            <span style={{ background: "linear-gradient(180deg,#fff6c9,#f7cd4f 55%,#d99a1c)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", textShadow: "none" }}>
              nuestra app
            </span>
          </h2>

          <p className="relative mt-3 text-[15px] leading-relaxed text-[#d6d0e8]">
            Para jugar en <strong className="text-[#ffe08f]">RoyalJuegos</strong> desde el celular descargá la app gratis de la Play Store.
          </p>

          <ul className="relative mt-4 grid grid-cols-3 gap-2 list-none p-0">
            {[
              ["sports_esports", "Todos tus juegos"],
              ["public", "Jugá donde quieras"],
              ["redeem", "Fichas gratis"],
            ].map(([icon, label]) => (
              <li key={icon} className="rounded-xl border border-white/10 bg-white/5 py-2.5 px-1">
                <span className="material-symbols-outlined text-[#f7cd4f] text-[22px] block">{icon}</span>
                <span className="block mt-0.5 text-[11px] font-bold leading-tight text-white/85">{label}</span>
              </li>
            ))}
          </ul>

          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="gate-play relative mt-6 flex items-center justify-center gap-3 w-full rounded-2xl bg-black py-3 px-4 no-underline active:scale-95 transition-transform"
          >
            <PlayLogo />
            <span className="text-left leading-none">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-white/80">Disponible en</span>
              <span className="block mt-1 text-[22px] font-bold text-white" style={{ fontFamily: "'Product Sans', Arial, sans-serif" }}>Google Play</span>
            </span>
          </a>

          <button type="button" onClick={dismiss} className="relative mt-4 bg-transparent border-0 text-[#b9b3d4] text-xs underline cursor-pointer">
            Seguir en la web
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Logo de Google Play a color (el triangulo de 4 colores). */
function PlayLogo() {
  return (
    <svg width="34" height="38" viewBox="0 0 40 44" aria-hidden="true">
      <path fill="#00d7fe" d="M1.1 1.3C.4 2 0 3.1 0 4.5v35c0 1.4.4 2.5 1.1 3.2L21 22 1.1 1.3z" />
      <path fill="#ffce00" d="M27.7 29 21 22l6.7-7 8 4.6c2.3 1.3 2.3 3.5 0 4.8L27.7 29z" />
      <path fill="#ff3a44" d="M27.7 29 21 22 1.1 42.7c.7.8 2 .9 3.4.1L27.7 29z" />
      <path fill="#00f076" d="M27.7 15 4.5 1.2C3.1.4 1.8.5 1.1 1.3L21 22l6.7-7z" />
    </svg>
  );
}

const GATE_CSS = `
.gate-card {
  background: linear-gradient(135deg, #fff0a8, #e6b84c 30%, #7c3aed 60%, #f7cd4f);
  box-shadow: 0 0 0 1px rgba(255,240,168,0.25), 0 20px 60px rgba(0,0,0,0.6), 0 0 50px rgba(247,205,79,0.25);
}
.gate-logo { filter: drop-shadow(0 4px 14px rgba(247,205,79,0.45)); animation: gateGlow 2.6s ease-in-out infinite; }
@keyframes gateGlow {
  0%, 100% { filter: drop-shadow(0 4px 14px rgba(247,205,79,0.35)); }
  50% { filter: drop-shadow(0 4px 22px rgba(247,205,79,0.75)); }
}
.gate-play { border: 1px solid rgba(255,255,255,0.35); box-shadow: 0 8px 24px rgba(0,0,0,0.5), 0 0 0 3px rgba(247,205,79,0.25); }
`;
