import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateSiteContentText } from "../../redux/actions";
import { XMAS_SITE_KEY, isXmasSeason } from "../../utils/xmasTheme";

const OPTIONS = [
  { value: "auto", label: "Automático (1 dic – 6 ene)" },
  { value: "on", label: "Siempre encendido" },
  { value: "off", label: "Apagado" },
];

// Interruptor del tema navideño para admins/mods. Se guarda en el contenido del sitio (xmas.theme),
// así cambia para todos los jugadores sin volver a publicar el front.
export default function XmasAdminSwitch() {
  const dispatch = useDispatch();
  const current = useSelector((state) => state.siteContent?.[XMAS_SITE_KEY]?.text) || "auto";
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const onChange = async (e) => {
    const value = e.target.value;
    setSaving(true);
    setError(null);
    try {
      await dispatch(updateSiteContentText(XMAS_SITE_KEY, value));
    } catch {
      setError("No se pudo guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <label className="flex items-center gap-2 text-sm text-on-surface-variant">
      <span className="material-symbols-outlined text-[18px] text-red-400">ac_unit</span>
      <span className="whitespace-nowrap">Tema navideño</span>
      <select
        value={OPTIONS.some((o) => o.value === current) ? current : "auto"}
        onChange={onChange}
        disabled={saving}
        className="bg-surface-container border border-outline-variant/40 rounded-lg px-2 py-1.5 text-on-surface text-sm cursor-pointer"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span className="text-xs whitespace-nowrap">
        {error || (current === "auto" ? (isXmasSeason() ? "· hoy: encendido" : "· hoy: apagado") : "")}
      </span>
    </label>
  );
}
