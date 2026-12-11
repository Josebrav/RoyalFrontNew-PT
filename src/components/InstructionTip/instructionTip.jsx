/**
 * Cartel flotante de instrucciones / "NUEVO!" (globo con flechita), con el estilo del aviso
 * original del chat general. Es solo presentación: quién lo muestra decide cuándo (ver
 * seenFlag.js para el "visto una sola vez por navegador") y dónde (positionClassName).
 *
 * Props:
 * - badge:      texto de la pastilla dorada (p. ej. t("chat.new.badge")).
 * - headline:   título en negrita.
 * - hint:       texto chico debajo del título.
 * - icon:       ícono de Material Symbols de la pastilla (default "auto_awesome").
 * - onOpen:     click en el cartel (normalmente abre la función que se anuncia).
 * - onDismiss:  click en la X.
 * - dismissLabel: aria-label de la X.
 * - positionClassName: clases de posición fija del globo (z-index, right/bottom, ancho).
 * - arrowClassName: posición de la flechita (default abajo a la derecha).
 */
export default function InstructionTip({
  badge,
  headline,
  hint,
  icon = "auto_awesome",
  onOpen,
  onDismiss,
  dismissLabel,
  positionClassName = "fixed z-[61] right-4 bottom-[9.5rem] md:bottom-[5.75rem] w-64 max-w-[calc(100vw-2rem)]",
  arrowClassName = "-bottom-1.5 right-9",
}) {
  return (
    <div role="status" aria-live="polite" className={positionClassName}>
      <div className="relative">
        <button
          type="button"
          onClick={onOpen}
          className="w-full text-left rounded-xl border border-primary/50 bg-surface-container-high/95 backdrop-blur-md shadow-2xl gold-glow p-4 pr-9 cursor-pointer hover:border-primary/80 transition-colors"
        >
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full gold-gradient text-[#0A0A0F] text-[10px] font-extrabold uppercase tracking-widest">
            <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              {icon}
            </span>
            {badge}
          </span>
          <p className="mt-2 text-white font-bold text-sm leading-tight">{headline}</p>
          {hint && <p className="mt-1 text-on-surface-variant text-[11px] leading-snug">{hint}</p>}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center bg-transparent border-0 text-on-surface-variant hover:text-white hover:bg-surface-variant/40 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">close</span>
        </button>
        <span
          aria-hidden="true"
          className={`absolute ${arrowClassName} w-3 h-3 rotate-45 bg-surface-container-high border-b border-r border-primary/50`}
        />
      </div>
    </div>
  );
}
