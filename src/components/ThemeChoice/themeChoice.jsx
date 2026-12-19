import { useState } from "react";
import { useLocation } from "react-router-dom";
import { t } from "../../i18n/strings";
import { setSiteTheme } from "../../utils/siteTheme";

// Cartel que aparece UNA vez a quien ya había entrado antes del diseño nuevo (index.html marca
// rg_theme_ask y lo deja en oscuro): elige quedarse en oscuro o pasar al claro. A los nuevos no
// se les muestra: arrancan en claro directamente.
const ASK_KEY = "rg_theme_ask";

function shouldAsk() {
  try {
    return localStorage.getItem(ASK_KEY) === "1";
  } catch {
    return false;
  }
}

function MiniPreview({ dark }) {
  return (
    <div className={`tc-prev ${dark ? "tc-prev-dark" : "tc-prev-light"}`} aria-hidden="true">
      <div className="tc-prev-nav">
        <span className="tc-prev-logo" />
        <span className="tc-prev-link" />
        <span className="tc-prev-link" />
        <span className="tc-prev-btn" />
      </div>
      <div className="tc-prev-body">
        <span className="tc-prev-card" />
        <span className="tc-prev-card" />
        <span className="tc-prev-card" />
      </div>
    </div>
  );
}

export default function ThemeChoice() {
  const [open, setOpen] = useState(shouldAsk);
  const location = useLocation();
  // dentro de un juego no se interrumpe: aparece en la próxima página normal
  if (!open || location.pathname.startsWith("/game/")) return null;

  const choose = (theme) => {
    try {
      localStorage.removeItem(ASK_KEY);
    } catch {
      /* nada */
    }
    setSiteTheme(theme);
    setOpen(false);
  };

  return (
    <div className="tc-overlay" role="dialog" aria-modal="true" aria-labelledby="tc-title">
      <div className="tc-card">
        <h2 id="tc-title" className="tc-title">{t("tema.titulo")}</h2>
        <p className="tc-text">{t("tema.texto")}</p>
        <div className="tc-options">
          <button type="button" className="tc-option tc-option-light" onClick={() => choose("light")}>
            <MiniPreview />
            <span className="tc-option-label">
              <span className="material-symbols-outlined">light_mode</span>
              {t("tema.claro")}
            </span>
          </button>
          <button type="button" className="tc-option tc-option-dark" onClick={() => choose("dark")}>
            <MiniPreview dark />
            <span className="tc-option-label">
              <span className="material-symbols-outlined">dark_mode</span>
              {t("tema.oscuro")}
            </span>
          </button>
        </div>
        <p className="tc-note">{t("tema.nota")}</p>
      </div>
    </div>
  );
}
