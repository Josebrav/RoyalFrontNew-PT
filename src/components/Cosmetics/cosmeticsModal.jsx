import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CosmeticFrame, RARITY, cosmeticImage, equipCosmetic, fetchMyCosmetics } from "../../utils/cosmetics";

const TABS = [
  { type: "frame", label: "Marcos", icon: "crop_square" },
  { type: "avatar", label: "Avatares", icon: "face" },
  { type: "badge", label: "Insignias", icon: "military_tech" },
  { type: "accessory", label: "Prendas", icon: "checkroom" },
];

function ItemImg({ id, icon }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="material-symbols-outlined text-[32px] text-white/60" style={{ fontVariationSettings: "'FILL' 1" }}>
        {icon}
      </span>
    );
  }
  return <img src={cosmeticImage(id)} alt="" className="w-full h-full object-contain" onError={() => setFailed(true)} />;
}

/**
 * "Mis cosméticos" del perfil propio: marcos y avatares navideños que se ponen en la web, insignias
 * ganadas y las prendas que quedaron desbloqueadas en el RoyalStore.
 */
export default function CosmeticsModal({ open, onClose, userId, avatarSrc }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("frame");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    fetchMyCosmetics()
      .then(setData)
      .catch((e) => setError(e?.response?.data?.message || "No se pudieron cargar tus cosméticos"));
  }, [open]);

  if (!open) return null;

  const items = (data?.items || []).filter((i) => i.type === tab);
  const equippedId = tab === "frame" ? data?.equipped?.frame : tab === "avatar" ? data?.equipped?.avatar : null;
  const canEquip = tab === "frame" || tab === "avatar";

  const equip = async (itemId) => {
    if (busy || !canEquip) return;
    setBusy(true);
    setError("");
    try {
      setData(await equipCosmetic(userId, tab, itemId));
    } catch (e) {
      setError(e?.response?.data?.message || "No se pudo poner");
    } finally {
      setBusy(false);
    }
  };

  const preview = data?.equipped || null;
  const previewSrc = preview?.avatar ? cosmeticImage(preview.avatar) : avatarSrc;

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#facc15]/40 bg-gradient-to-b from-[#1a0f1f] to-[#0d0f1f] p-5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-black flex items-center gap-2">
            <span className="material-symbols-outlined text-[#facc15]" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
            Mis cosméticos
          </h2>
          <button type="button" onClick={onClose} className="material-symbols-outlined text-white/70 hover:text-white bg-transparent border-0 cursor-pointer">
            close
          </button>
        </div>

        {/* Vista previa */}
        <div className="flex justify-center mb-5">
          <div className="relative w-24 h-24">
            <div className="w-full h-full overflow-hidden bg-surface-container-lowest" style={{ borderRadius: "20%" }}>
              {previewSrc && <img src={previewSrc} alt="" className="w-full h-full object-contain object-bottom" />}
            </div>
            <CosmeticFrame equipped={preview} />
          </div>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {TABS.map((t) => (
            <button
              key={t.type}
              type="button"
              onClick={() => setTab(t.type)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase flex items-center gap-1 border cursor-pointer ${tab === t.type ? "bg-[#facc15] text-[#0A0A0F] border-[#facc15]" : "bg-white/5 text-white border-white/15"}`}
            >
              <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        {error && <p className="text-error text-sm mb-3">{error}</p>}
        {!data && !error && <p className="text-sm text-on-surface-variant">Cargando…</p>}

        {tab === "accessory" && data && (
          <p className="text-xs text-on-surface-variant mb-3">
            Las prendas se ponen en el avatar desde el RoyalStore. Las que ganaste ya están en tu inventario.
          </p>
        )}

        {data && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {canEquip && (
              <button
                type="button"
                disabled={busy}
                onClick={() => equip(null)}
                className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer bg-white/5 ${!equippedId ? "border-[#facc15]" : "border-white/10"}`}
              >
                <span className="material-symbols-outlined text-[28px] text-white/60">block</span>
                <span className="text-[0.6875rem] font-bold">{tab === "avatar" ? "Mi avatar" : "Sin marco"}</span>
              </button>
            )}
            {items.map((i) => {
              const r = RARITY[i.rarity] || RARITY.common;
              const on = equippedId === i.id;
              return (
                <button
                  key={i.id}
                  type="button"
                  disabled={busy || !canEquip}
                  onClick={() => equip(i.id)}
                  className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center gap-1 p-2 bg-white/5 ${canEquip ? "cursor-pointer hover:scale-105 transition-transform" : "cursor-default"}`}
                  style={{ borderColor: on ? "#facc15" : `${r.color}66`, boxShadow: on ? "0 0 14px rgba(250,204,21,0.5)" : "none" }}
                >
                  <div className="w-14 h-14 flex items-center justify-center">
                    <ItemImg id={i.id} icon={TABS.find((t) => t.type === i.type)?.icon} />
                  </div>
                  <span className="text-[0.6875rem] font-bold text-center leading-tight">{i.name}</span>
                  <span className="text-[0.625rem] font-bold uppercase" style={{ color: r.color }}>
                    {on ? "Puesto" : r.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {data && !items.length && (
          <div className="text-center text-sm text-on-surface-variant mt-4">
            Todavía no tenés {TABS.find((t) => t.type === tab)?.label.toLowerCase()}.{" "}
            <button type="button" onClick={() => navigate("/navidad")} className="text-[#facc15] underline bg-transparent border-0 cursor-pointer">
              Ganalos en el evento de Navidad
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
