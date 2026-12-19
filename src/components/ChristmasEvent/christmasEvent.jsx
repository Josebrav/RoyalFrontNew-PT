import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import { getGameBySlug } from "../../data/gamesCatalog";
import { getUserByEmail } from "../../redux/actions";
import { playCoinSound } from "../../utils/coinSound";
import { swalThemeConfig } from "../../utils/formatters";
import { RARITY, cosmeticImage } from "../../utils/cosmetics";
import { xmasAssetUrl } from "../../utils/assetUrl";
import { timeLeft } from "../../utils/useMissions";
import { useSiteTheme } from "../../utils/siteTheme";
import useChristmasEvent, { claimChristmasMission, claimChristmasSteps, formatNumber } from "../../utils/useChristmasEvent";

const RED = "#e11d48";
const GREEN = "#16a34a";
const GOLD = "#facc15";

const TIER = {
  easy: { label: "Fácil", color: "#22c55e" },
  medium: { label: "Media", color: "#38bdf8" },
  hard: { label: "Difícil", color: "#f43f5e" },
};
// En modo claro las etiquetas de dificultad van más oscuras para leerse sobre blanco
const TIER_TEXT_LIGHT = { easy: "#15803d", medium: "#0369a1", hard: "#be123c" };
// Fondo de cada recuadro grande: en claro, blanco con un toque del color arriba
const sectionBg = (light, color) =>
  light ? `linear-gradient(180deg, ${color}1a, #ffffff 120px)` : `linear-gradient(180deg, ${color}1f, rgba(13,15,31,0.6) 45%)`;

const TYPE_LABEL = { frame: "Marco", accessory: "Prenda del avatar", avatar: "Avatar", badge: "Insignia" };

const dateFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long" });

/** Imagen navideña (bucket S3) con un ícono de respaldo mientras el archivo no existe. */
function XmasImg({ src, icon = "redeem", className = "", iconClass = "text-[28px]", color = GOLD }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) {
    return (
      <span className={`material-symbols-outlined ${iconClass} ${className}`} style={{ color, fontVariationSettings: "'FILL' 1" }}>
        {icon}
      </span>
    );
  }
  return <img src={src} alt="" className={className} loading="lazy" onError={() => setFailed(true)} />;
}

const itemIcon = (type) => ({ frame: "crop_square", accessory: "checkroom", avatar: "face", badge: "military_tech" })[type] || "redeem";

/** Premio principal de la casilla (el primer cosmético que no sea insignia, o las fichas). */
function StepPrize({ step, size = "w-12 h-12" }) {
  const item = step.items.find((i) => i.type !== "badge") || step.items[0];
  if (!item) return <XmasImg src={xmasAssetUrl("xmas_icon_chips")} icon="toll" className={`${size} object-contain`} />;
  return <XmasImg src={cosmeticImage(item.id)} icon={itemIcon(item.type)} className={`${size} object-contain`} color={RARITY[item.rarity]?.color} />;
}

function MissionRow({ mission, onClaim, busy }) {
  const navigate = useNavigate();
  const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
  const tier = TIER[mission.tier] || TIER.easy;
  const game = mission.gameSlug ? getGameBySlug(mission.gameSlug) : null;
  const ready = mission.completed && !mission.claimed;
  const light = useSiteTheme() === "light";
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-xl border ${mission.claimed ? "opacity-60" : ""}`}
      style={{
        borderColor: ready ? "rgba(34,197,94,0.6)" : `${tier.color}44`,
        background: light
          ? (ready ? "linear-gradient(90deg, #e9f9ee, #fffbe6)" : `linear-gradient(90deg, ${tier.color}12, #ffffff 60%)`)
          : ready ? "linear-gradient(90deg, rgba(34,197,94,0.16), rgba(250,204,21,0.06))" : `linear-gradient(90deg, ${tier.color}14, rgba(255,255,255,0.01))`,
        boxShadow: light ? "0 1px 3px rgba(60,40,0,0.08)" : "none",
      }}
    >
      <span className="w-11 h-11 rounded-xl flex-shrink-0 inline-flex items-center justify-center" style={{ background: `${tier.color}33` }}>
        <XmasImg src={xmasAssetUrl("xmas_icon_mission")} icon="ac_unit" className="w-9 h-9 object-contain" iconClass="text-[24px]" color={tier.color} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-white leading-snug">
          <span className="text-[0.625rem] uppercase font-black mr-1.5 px-1.5 py-[1px] rounded" style={{ background: `${tier.color}33`, color: light ? TIER_TEXT_LIGHT[mission.tier] || tier.color : tier.color }}>
            {tier.label}
          </span>
          {mission.title}
        </p>
        <div className={`mt-1.5 h-2 w-full ${light ? "bg-[#ece6d6]" : "bg-[#0a0b18] border border-white/5"} rounded-full overflow-hidden`}>
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${RED}, ${GOLD})` }} />
        </div>
        <p className="mt-1 text-[0.6875rem] text-on-surface-variant tabular-nums">
          {formatNumber(mission.progress)} / {formatNumber(mission.target)}
          <span className={`${light ? "text-sky-700" : "text-sky-200"} font-bold`}> · +{formatNumber(mission.reward)} copos</span>
        </p>
      </div>
      {mission.claimed ? (
        <span className={`text-[0.6875rem] font-bold uppercase ${light ? "text-green-700" : "text-green-400"} flex-shrink-0`}>Cobrada</span>
      ) : ready ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => onClaim(mission)}
          className="px-3 py-1.5 text-xs rounded-lg bg-gradient-to-r from-[#22c55e] to-[#facc15] text-[#0A0A0F] font-black uppercase flex-shrink-0 cursor-pointer border-0 hover:brightness-110 disabled:opacity-60"
        >
          Cobrar
        </button>
      ) : (
        <button
          type="button"
          onClick={() => navigate(game?.playPath || "/juegos")}
          className="px-3 py-1.5 text-xs rounded-lg bg-gradient-to-r from-[#e11d48] to-[#16a34a] text-white font-bold uppercase flex-shrink-0 cursor-pointer border-0 hover:brightness-110"
        >
          Jugar
        </button>
      )}
    </div>
  );
}

function StepCell({ step, state, onClaim, busy }) {
  const claimable = state === "open";
  const claimed = state === "claimed";
  const light = useSiteTheme() === "light";
  return (
    <button
      type="button"
      disabled={!claimable || busy}
      onClick={() => claimable && onClaim(step)}
      title={step.items.map((i) => `${TYPE_LABEL[i.type]}: ${i.name}`).concat(`${formatNumber(step.chips)} fichas`).join(" · ")}
      className={`relative aspect-square rounded-xl border-2 flex flex-col items-center justify-center gap-1 p-1.5 transition-transform ${claimable ? "cursor-pointer hover:scale-105 animate-pulse" : "cursor-default"}`}
      style={{
        borderColor: claimed ? `${GREEN}aa` : claimable ? GOLD : light ? "rgba(120,90,20,0.18)" : "rgba(255,255,255,0.12)",
        background: light
          ? claimed
            ? "linear-gradient(180deg, #dcfce7, #ffffff)"
            : claimable
              ? "linear-gradient(180deg, #fef3c7, #ffe4e6)"
              : "linear-gradient(180deg, #ffffff, #f4efe2)"
          : claimed
            ? "linear-gradient(180deg, rgba(22,163,74,0.25), rgba(13,15,31,0.8))"
            : claimable
              ? "linear-gradient(180deg, rgba(250,204,21,0.25), rgba(225,29,72,0.25))"
              : "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(13,15,31,0.8))",
        boxShadow: claimable ? `0 0 18px ${GOLD}88` : "none",
      }}
    >
      <span className={`absolute top-1 left-1.5 text-[0.625rem] font-black ${light ? "text-[#6b5a2e]" : "text-white/80"}`}>{step.step}</span>
      {step.trophy && <span className="absolute top-1 right-1.5 material-symbols-outlined text-[14px]" style={{ color: GOLD, fontVariationSettings: "'FILL' 1" }}>emoji_events</span>}
      <div className={state === "locked" ? "opacity-40 grayscale" : ""}>
        <StepPrize step={step} size="w-10 h-10 sm:w-12 sm:h-12" />
      </div>
      {claimed ? (
        <span className={`material-symbols-outlined text-[16px] ${light ? "text-green-600" : "text-green-400"}`} style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
      ) : (
        <span className="text-[0.625rem] font-bold tabular-nums" style={{ color: claimable ? (light ? "#b45309" : GOLD) : light ? "#64748b" : "#94a3b8" }}>
          {claimable ? "¡Abrir!" : `${formatNumber(step.points)} ❄`}
        </span>
      )}
    </button>
  );
}

/** Página /navidad: copos, misiones navideñas de hoy y el Calendario de Adviento Royal (24 casillas). */
export default function ChristmasEvent() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state);
  const { data, error } = useChristmasEvent(currentUser?.id);
  const [busy, setBusy] = useState(false);
  const light = useSiteTheme() === "light";
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const refreshChips = () => currentUser?.email && dispatch(getUserByEmail(currentUser.email)).catch(() => {});

  const showPrizes = (res) => {
    const items = res.items || [];
    const html = `
      <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center">
        ${items
          .map(
            (i) => `<div style="width:96px;text-align:center">
              <img src="${cosmeticImage(i.id)}" onerror="this.style.visibility='hidden'" style="width:72px;height:72px;object-fit:contain"/>
              <div style="font-size:11px;font-weight:700;color:${RARITY[i.rarity]?.color || "#fff"}">${i.name}</div>
              <div style="font-size:10px;opacity:.7">${TYPE_LABEL[i.type] || ""}</div>
            </div>`,
          )
          .join("")}
      </div>
      ${res.chips ? `<p style="margin-top:12px">+${formatNumber(res.chips)} fichas</p>` : ""}
      ${res.trophy ? `<p style="margin-top:6px">🏆 Trofeo "Navidad 2026" en tu perfil</p>` : ""}
      ${items.some((i) => i.type === "frame" || i.type === "avatar") ? `<p style="margin-top:10px;font-size:12px;opacity:.8">Ponete marcos y avatares desde tu perfil, en "Cosméticos".</p>` : ""}
      ${items.some((i) => i.type === "accessory") ? `<p style="margin-top:4px;font-size:12px;opacity:.8">Las prendas quedan en tu inventario del RoyalStore.</p>` : ""}`;
    Swal.fire({ title: res.steps.length > 1 ? `¡Abriste ${res.steps.length} casillas!` : `¡Casilla ${res.steps[0]} abierta!`, html, icon: "success", ...swalThemeConfig });
  };

  const handleClaimStep = async (step = null) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await claimChristmasSteps(currentUser.id, step?.step ?? null);
      playCoinSound();
      refreshChips();
      showPrizes(res);
    } catch (e) {
      Swal.fire({ title: "Navidad", text: e?.response?.data?.message || "No se pudo abrir la casilla", icon: "error", ...swalThemeConfig });
    } finally {
      setBusy(false);
    }
  };

  const handleClaimMission = async (mission) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await claimChristmasMission(mission.id);
      playCoinSound();
      Swal.fire({ title: "¡Misión cumplida!", text: `Ganaste ${formatNumber(res.copos)} copos.`, icon: "success", timer: 2500, showConfirmButton: false, ...swalThemeConfig });
    } catch (e) {
      Swal.fire({ title: "Navidad", text: e?.response?.data?.message || "No se pudo cobrar la misión", icon: "error", ...swalThemeConfig });
    } finally {
      setBusy(false);
    }
  };

  const claimed = new Set(data?.claimedSteps || []);
  const reached = new Set(data?.reachedSteps || []);
  const stateOf = (s) => (claimed.has(s.step) ? "claimed" : reached.has(s.step) ? "open" : "locked");
  const prev = data?.nextStep ? data.steps.find((s) => s.step === data.nextStep.step - 1)?.points || 0 : 0;
  const pct = data?.nextStep ? Math.min(100, Math.round(((data.points - prev) / (data.nextStep.points - prev)) * 100)) : 100;
  const notStarted = data && new Date(data.startsAt).getTime() > now && !data.active;

  return (
    <div className="bg-background text-on-background min-h-screen pt-20 pb-16">
      <div className="px-4 md:px-margin-desktop max-w-5xl mx-auto">
        {/* Cabecera */}
        <header className="relative rounded-2xl overflow-hidden border mb-6" style={{ borderColor: `${GOLD}55`, background: `linear-gradient(135deg, ${RED}55, #0d0f1f 55%, ${GREEN}55)` }}>
          <XmasImg src={xmasAssetUrl("xmas_banner_home")} icon="" className="absolute inset-0 w-full h-full object-cover opacity-60 hidden md:block" />
          <XmasImg src={xmasAssetUrl("xmas_banner_mobile")} icon="" className="absolute inset-0 w-full h-full object-cover opacity-60 md:hidden" />
          <div className="relative p-5 md:p-8">
            <h1 className="text-3xl md:text-4xl font-black tracking-tight flex items-center gap-3">
              <span className="material-symbols-outlined text-[36px]" style={{ color: "#e0f2fe", fontVariationSettings: "'FILL' 1" }}>ac_unit</span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#fecaca] via-[#fde68a] to-[#bbf7d0]">{data?.name || "Navidad Royal"}</span>
            </h1>
            <p className="text-white/85 mt-2 max-w-2xl text-sm md:text-base">
              Cada jugada te da <b>copos ❄</b> (los mismos puntos que la XP VIP). Cumplí las misiones navideñas para sumar más y abrí las 24
              casillas del Calendario de Adviento Royal: marcos, avatares, prendas para tu avatar del RoyalStore, insignias, fichas y un trofeo final.
            </p>
            {data && (
              <p className="text-xs text-white/70 mt-2">
                Del {dateFmt.format(new Date(data.startsAt))} al {dateFmt.format(new Date(new Date(data.endsAt).getTime() - 1))} · Podés reclamar premios hasta el{" "}
                {dateFmt.format(new Date(new Date(data.claimUntil).getTime() - 1))}
              </p>
            )}
          </div>
        </header>

        {error && <p className="text-error mb-4">{error}</p>}
        {!data && !error && (
          <div className="h-24 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        )}

        {data?.preview && (
          <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 mb-6 text-center text-amber-100 text-sm">
            Vista previa para el staff: el evento todavía no empezó para los jugadores. Lo que juntes y reclames ahora es real.
          </div>
        )}

        {data && notStarted && (
          <div className="rounded-xl border border-white/10 p-4 mb-6 text-center text-white">
            El evento empieza en <b>{timeLeft(data.startsAt, now)}</b>. ¡Preparate!
          </div>
        )}

        {data && (
          <>
            {/* Copos y progreso */}
            <section className="rounded-2xl border p-5 mb-6 flex flex-col md:flex-row md:items-center gap-4" style={{ borderColor: "#7dd3fc55", background: light ? "linear-gradient(180deg, #e0f2fe, #ffffff)" : "linear-gradient(180deg, rgba(125,211,252,0.10), rgba(13,15,31,0.6))" }}>
              <div className="flex items-center gap-3">
                <XmasImg src={xmasAssetUrl("xmas_icon_xp")} icon="ac_unit" className="w-14 h-14 object-contain" iconClass="text-[40px]" color="#7dd3fc" />
                <div>
                  <p className="text-[0.6875rem] uppercase font-bold tracking-widest text-on-surface-variant">Tus copos</p>
                  <p className="text-3xl font-black text-white tabular-nums">{formatNumber(data.points)}</p>
                </div>
              </div>
              <div className="flex-1">
                {data.nextStep ? (
                  <>
                    <p className="text-sm text-white mb-1">
                      Próxima casilla: <b>{data.nextStep.step}</b> · te faltan <b>{formatNumber(data.nextStep.points - data.points)}</b> copos
                    </p>
                    <div className={`h-3 w-full ${light ? "bg-[#e2e8f0]" : "bg-[#0a0b18] border border-white/10"} rounded-full overflow-hidden`}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: light ? "linear-gradient(90deg, #38bdf8, #7dd3fc)" : "linear-gradient(90deg, #7dd3fc, #e0f2fe)" }} />
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-white">¡Llegaste al final del calendario!</p>
                )}
              </div>
              {data.claimableSteps?.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleClaimStep(null)}
                  className="px-5 py-3 rounded-xl font-black uppercase text-[#0A0A0F] border-0 cursor-pointer hover:brightness-110 disabled:opacity-60"
                  style={{ background: `linear-gradient(90deg, ${GOLD}, #fb923c)`, boxShadow: `0 0 18px ${GOLD}88` }}
                >
                  Abrir {data.claimableSteps.length} {data.claimableSteps.length === 1 ? "casilla" : "casillas"}
                </button>
              )}
            </section>

            {/* Misiones navideñas */}
            <section className="rounded-2xl border p-5 mb-6" style={{ borderColor: `${RED}55`, background: sectionBg(light, RED) }}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-[24px]" style={{ color: RED, fontVariationSettings: "'FILL' 1" }}>redeem</span>
                  Misiones navideñas de hoy
                </h2>
                {data.active && (
                  <span className="text-xs text-on-surface-variant">
                    Se renuevan en <b className="text-white">{timeLeft(data.missions.resetsAt, now)}</b>
                  </span>
                )}
              </div>
              {data.active ? (
                <div className="flex flex-col gap-3">
                  {data.missions.list.map((m) => (
                    <MissionRow key={m.id} mission={m} onClaim={handleClaimMission} busy={busy} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-on-surface-variant">Las misiones navideñas aparecen mientras dura el evento.</p>
              )}
            </section>

            {/* Calendario */}
            <section className="rounded-2xl border p-5" style={{ borderColor: `${GREEN}55`, background: sectionBg(light, GREEN) }}>
              <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
                <XmasImg src={xmasAssetUrl("xmas_icon_calendar")} icon="calendar_month" className="w-7 h-7 object-contain" iconClass="text-[24px]" color={GREEN} />
                Calendario de Adviento Royal
              </h2>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 sm:gap-3">
                {data.steps.map((s) => (
                  <StepCell key={s.step} step={s} state={stateOf(s)} onClaim={handleClaimStep} busy={busy} />
                ))}
              </div>
              <div className="flex flex-wrap gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => navigate(currentUser?.nick ? `/perfil/${currentUser.nick}` : "/perfil")}
                  className={`px-4 py-2 rounded-lg text-xs font-bold uppercase cursor-pointer ${light ? "text-[#14532d] border border-[#16a34a55] bg-[#f0fdf4] hover:bg-[#dcfce7]" : "text-white border border-white/20 bg-white/5 hover:bg-white/10"}`}
                >
                  Ponerme marcos y avatares
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/royalstore")}
                  className={`px-4 py-2 rounded-lg text-xs font-bold uppercase cursor-pointer ${light ? "text-[#14532d] border border-[#16a34a55] bg-[#f0fdf4] hover:bg-[#dcfce7]" : "text-white border border-white/20 bg-white/5 hover:bg-white/10"}`}
                >
                  Probarme las prendas (RoyalStore)
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
