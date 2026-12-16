import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { t } from "../../i18n/strings";
import useChristmasEvent from "../../utils/useChristmasEvent";
import {
  SPOT_PAD,
  arrowStyle,
  computePlacement,
  useIsDesktop,
  useTargetRect,
} from "../Missions/missionsTour";

/**
 * Aviso del evento de Navidad, con el mismo formato que el tour de misiones:
 * resalta el botón "Navidad" del menú lateral y lleva al jugador a /navidad.
 *
 * - Solo mientras el evento esté activo (GET /events/navidad/me -> active).
 * - Una sola vez por navegador (localStorage al ir al evento o cerrar).
 * - No sale dentro de los juegos ni si ya está en /navidad.
 * - En mobile no hay menú lateral: el globo sale centrado.
 */
const TOUR_KEY = "xmas:tour:v1";
const TOUR_DELAY_MS = 2600;
const ACCENT = "#e11d48";
const TARGET = 'aside a[href="/navidad"]';

const wasSeen = () => {
  try {
    return localStorage.getItem(TOUR_KEY) === "1";
  } catch {
    return false;
  }
};

const markSeen = () => {
  try {
    localStorage.setItem(TOUR_KEY, "1");
  } catch {
    // sin localStorage (modo privado) el aviso puede volver a salir en la próxima visita
  }
};

export default function ChristmasTour() {
  const currentUser = useSelector((state) => state.currentUser);
  const location = useLocation();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const { data: xmas } = useChristmasEvent(currentUser?.id);
  const eventActive = !!xmas?.active;

  const [active, setActive] = useState(false);
  const startedRef = useRef(false);
  const tipRef = useRef(null);
  const [tipSize, setTipSize] = useState({ width: 320, height: 180 });
  const rect = useTargetRect(isDesktop ? TARGET : null, active);

  const inGame = location.pathname.includes("/game");
  const onEvent = location.pathname === "/navidad";

  // Arranca una sola vez, un rato después de que haya sesión y el evento esté activo.
  useEffect(() => {
    if (!currentUser?.id || !eventActive) return undefined;
    if (startedRef.current || wasSeen() || inGame || onEvent) return undefined;
    startedRef.current = true;
    const timer = setTimeout(() => setActive(true), TOUR_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, eventActive]);

  const finish = useCallback(() => {
    markSeen();
    setActive(false);
  }, []);

  // Si cierra sesión, entra a un juego o llega a /navidad, se oculta.
  useEffect(() => {
    if (!active) return;
    if (onEvent) finish();
    else if (!currentUser?.id || inGame || !eventActive) setActive(false);
  }, [active, currentUser?.id, inGame, onEvent, eventActive, finish]);

  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setTipSize((prev) =>
      Math.abs(prev.width - r.width) > 0.5 || Math.abs(prev.height - r.height) > 0.5
        ? { width: r.width, height: r.height }
        : prev
    );
  }, [active, rect]);

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, finish]);

  if (!active) return null;

  const position = computePlacement(rect, tipSize.width, tipSize.height);
  const arrow = rect ? arrowStyle(position.side, rect, position, tipSize.width, tipSize.height) : null;

  const go = () => {
    finish();
    navigate("/navidad");
  };

  return createPortal(
    <>
      {rect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[90] rounded-2xl border-2"
          style={{
            top: rect.top - SPOT_PAD,
            left: rect.left - SPOT_PAD,
            width: rect.width + SPOT_PAD * 2,
            height: rect.height + SPOT_PAD * 2,
            borderColor: `${ACCENT}cc`,
            boxShadow: `0 0 0 9999px rgba(5, 5, 10, 0.78), 0 0 28px ${ACCENT}80`,
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 z-[90] bg-[rgba(5,5,10,0.78)]" />
      )}

      <div
        ref={tipRef}
        role="dialog"
        aria-label={t("xmas.tour.title")}
        className="fixed z-[91] w-80 max-w-[calc(100vw-2rem)] rounded-2xl border bg-surface-container-high/95 p-4 shadow-2xl backdrop-blur-md"
        style={{
          left: position.left,
          top: position.top,
          borderColor: `${ACCENT}88`,
          boxShadow: `0 0 24px ${ACCENT}45`,
        }}
      >
        {arrow && <span aria-hidden="true" style={{ position: "absolute", ...arrow }} />}

        <span
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-white"
          style={{ background: `linear-gradient(135deg, ${ACCENT}, ${ACCENT}b3)` }}
        >
          <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            ac_unit
          </span>
          {t("xmas.tour.badge")}
        </span>

        <h3 className="mt-2 text-base font-bold leading-tight text-white">{t("xmas.tour.title")}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant">
          {isDesktop ? t("xmas.tour.body") : t("xmas.tour.bodyMobile")}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={finish}
            className="cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant hover:text-white"
          >
            {t("xmas.tour.skip")}
          </button>
          <button
            type="button"
            onClick={go}
            className="inline-flex items-center gap-1 rounded-lg gold-gradient px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#0A0A0F] gold-glow cursor-pointer border-0 hover:brightness-110 active:scale-95 transition-all"
          >
            {t("xmas.tour.go")}
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>
      </div>
    </>,
    document.body
  );
}
