import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import useChristmasEvent, { christmasVisible, formatNumber } from "../../utils/useChristmasEvent";

/** Tarjeta del inicio del evento de Navidad: copos, próxima casilla y misiones/casillas por cobrar. */
export default function ChristmasCard() {
  const navigate = useNavigate();
  const { currentUser } = useSelector((state) => state);
  const { data } = useChristmasEvent(currentUser?.id);
  if (!currentUser?.id || !christmasVisible(data)) return null;
  const pending = (data.claimableSteps?.length || 0) + (data.claimableMissions || 0);

  return (
    <button
      type="button"
      onClick={() => navigate("/navidad")}
      className="flex-shrink-0 w-full text-left rounded-xl border p-3 cursor-pointer hover:brightness-110 transition"
      style={{ borderColor: "#facc1566", background: "linear-gradient(135deg, rgba(225,29,72,0.35), #0d0f1f 55%, rgba(22,163,74,0.35))" }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-white text-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-sky-200" style={{ fontVariationSettings: "'FILL' 1" }}>ac_unit</span>
          Navidad Royal
          {pending > 0 && (
            <span className="bg-[#e11d48] text-white text-[0.625rem] font-bold rounded-full min-w-[18px] h-[18px] inline-flex items-center justify-center px-1">
              {pending}
            </span>
          )}
        </span>
        <span className="text-[0.6875rem] text-white/80 tabular-nums">{formatNumber(data.points)} copos</span>
      </div>
      <p className="text-[0.6875rem] text-white/70 mt-1">
        {data.nextStep
          ? `Casilla ${data.nextStep.step}: te faltan ${formatNumber(data.nextStep.points - data.points)} copos`
          : "¡Completaste el calendario!"}
      </p>
    </button>
  );
}
