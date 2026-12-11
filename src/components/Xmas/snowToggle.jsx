import { t } from "../../i18n/strings";
import { setSnowEnabled, useSnowEnabled, useXmasActive } from "../../utils/xmasTheme";

// Botón de la barra superior para apagar/prender la nieve (se recuerda en este navegador).
export default function SnowToggle() {
  const active = useXmasActive();
  const snow = useSnowEnabled();
  if (!active) return null;
  const label = snow ? t("xmas.snowOff") : t("xmas.snowOn");
  return (
    <button
      type="button"
      onClick={() => setSnowEnabled(!snow)}
      title={label}
      aria-label={label}
      aria-pressed={snow}
      className={`hud-btn hud-btn-logout xmas-snow-toggle flex-shrink-0 ${snow ? "is-on" : ""}`}
    >
      <span className="hud-btn-inner">
        <span className="material-symbols-outlined text-[20px]">{snow ? "ac_unit" : "cloud_off"}</span>
      </span>
    </button>
  );
}
