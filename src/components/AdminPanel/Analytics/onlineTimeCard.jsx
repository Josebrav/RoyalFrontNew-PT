import { useEffect, useState } from "react";
import axios from "axios";
import API_URL from "../../../api/rutaApi";
import { RANK_META } from "../../../utils/rank";
import { timeAgo } from "../../../utils/activityLabel";
import { fmtShort } from "./charts";

const GLASS = "rounded-2xl border border-white/10 bg-[#16151c]/80 backdrop-blur-md shadow-[0_10px_40px_rgba(0,0,0,0.35)]";
const PERIODS = [
  { v: "all", label: "Desde el inicio" },
  { v: "30", label: "30 días" },
  { v: "7", label: "7 días" },
  { v: "1", label: "Hoy" },
];
const SORTS = [
  { v: "secs", label: "Horas totales" },
  { v: "days", label: "Días conectado" },
  { v: "avg", label: "Promedio por día" },
];

/** 3725 s -> "1 h 02 min"; < 1 h -> "45 min". */
const fmtDur = (s) => {
  const m = Math.round((s || 0) / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
};
const fmtDay = (d) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "");

const Pill = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${active ? "bg-[#f5d980] text-[#1a1a1f]" : "bg-white/[0.06] text-on-surface-variant hover:bg-white/10"}`}
  >
    {children}
  </button>
);

/** Panel: jugadores con más horas conectados, con filtros. Admins y mods. */
export default function OnlineTimeCard() {
  const [period, setPeriod] = useState("all");
  const [sort, setSort] = useState("secs");
  const [country, setCountry] = useState("");
  const [staff, setStaff] = useState(false);
  const [guests, setGuests] = useState(false);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Buscar por nick con una pequeña espera para no pedir en cada tecla.
  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    axios
      .get(`${API_URL}/admin/analytics/online-time`, {
        params: { period, sort, country: country || undefined, staff: staff ? 1 : 0, guests: guests ? 1 : 0, q: q || undefined },
        timeout: 30000,
      })
      .then((r) => {
        if (!alive) return;
        setData(r.data);
        setError("");
      })
      .catch((e) => alive && setError(e?.response?.data?.message || "No se pudo cargar el ranking de horas."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [period, sort, country, staff, guests, q]);

  const rows = data?.rows || [];
  const max = rows.reduce((m, r) => Math.max(m, r.secs), 0) || 1;

  return (
    <section className={`${GLASS} mt-5 overflow-hidden`}>
      <div className="border-b border-white/10 bg-gradient-to-r from-[#f5d980]/[0.07] to-transparent px-5 py-3.5">
        <h2 className="flex items-center gap-2 font-bold text-on-surface">
          <span className="material-symbols-outlined text-[1.15rem] text-[#f5d980]">schedule</span>
          Horas conectados
        </h2>
        <p className="mt-0.5 text-xs text-on-surface-variant">
          Los jugadores que más tiempo pasaron en la página y los juegos
          {data?.since && <> · datos desde el {fmtDay(data.since)}</>}
        </p>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-white/[0.06] px-5 py-3">
        <div className="flex flex-wrap gap-1.5">
          {PERIODS.map((p) => (
            <Pill key={p.v} active={period === p.v} onClick={() => setPeriod(p.v)}>{p.label}</Pill>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-on-surface-variant">
          Ordenar por
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-white/10 bg-[#0f0e14] px-2 py-1.5 text-xs text-on-surface">
            {SORTS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-xs text-on-surface-variant">
          País
          <select value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-lg border border-white/10 bg-[#0f0e14] px-2 py-1.5 text-xs text-on-surface">
            <option value="">Todos</option>
            {(data?.countries || []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-on-surface-variant">
          <input type="checkbox" checked={staff} onChange={(e) => setStaff(e.target.checked)} className="accent-[#f5d980]" />
          Incluir staff
        </label>
        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-on-surface-variant">
          <input type="checkbox" checked={guests} onChange={(e) => setGuests(e.target.checked)} className="accent-[#f5d980]" />
          Incluir invitados
        </label>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar nick…"
          className="ml-auto w-44 rounded-lg border border-white/10 bg-[#0f0e14] px-3 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant/60"
        />
      </div>

      <div className={`overflow-x-auto px-5 py-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
        {error ? (
          <p className="py-6 text-center text-sm text-red-300">{error}</p>
        ) : !rows.length ? (
          <p className="py-6 text-center text-sm text-on-surface-variant">{loading ? "Cargando…" : "No hay jugadores con esos filtros."}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-[0.6875rem] uppercase tracking-wider text-on-surface-variant">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Jugador</th>
                <th className="py-2 pr-2">Tiempo conectado</th>
                <th className="py-2 pr-2 text-right">Días</th>
                <th className="py-2 pr-2 text-right">Prom./día</th>
                <th className="py-2 pr-2 text-right">Fichas</th>
                <th className="py-2">Últ. vez</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr key={p.id} className="border-b border-white/[0.05] last:border-0 hover:bg-white/[0.03]">
                  <td className="py-2 pr-2 text-on-surface-variant">{i + 1}</td>
                  <td className="py-2 pr-2 whitespace-nowrap">
                    {p.online && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-green-400" title="Conectado ahora" />}
                    <a href={`/perfil/${encodeURIComponent(p.nick)}`} className="font-bold text-on-surface hover:text-primary">{p.nick}</a>
                    {RANK_META[p.rank] && p.rank !== "bronze" && (
                      <span className={`ml-1.5 rounded-md bg-gradient-to-br px-1.5 py-[1px] text-[0.5625rem] font-black uppercase ${RANK_META[p.rank].className}`}>{RANK_META[p.rank].label}</span>
                    )}
                    {p.role !== "user" && <span className="ml-1.5 rounded bg-white/10 px-1.5 py-[1px] text-[0.5625rem] font-bold uppercase text-on-surface-variant">{p.role}</span>}
                    {p.isGuest && <span className="ml-1.5 text-[0.6875rem] text-on-surface-variant">invitado</span>}
                    {p.country && <span className="ml-1.5 text-[0.6875rem] text-on-surface-variant">{p.country}</span>}
                  </td>
                  <td className="py-2 pr-2">
                    <div className="flex min-w-[190px] items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#c9a84c] to-[#f5d980]" style={{ width: `${Math.max(2, (p.secs / max) * 100)}%` }} />
                      </div>
                      <span className="w-[86px] text-right tabular-nums font-bold text-on-surface">{fmtDur(p.secs)}</span>
                    </div>
                  </td>
                  <td className="py-2 pr-2 text-right tabular-nums text-on-surface-variant">{p.days}</td>
                  <td className="py-2 pr-2 text-right tabular-nums text-on-surface-variant">{fmtDur(p.avg)}</td>
                  <td className="py-2 pr-2 text-right tabular-nums text-[#f5d980]">{fmtShort(p.chips)}</td>
                  <td className="py-2 whitespace-nowrap text-xs text-on-surface-variant">{p.online ? "Ahora" : timeAgo(p.lastSeen)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="border-t border-white/[0.06] px-5 py-2.5 text-[0.6875rem] text-on-surface-variant">
        Hasta hoy el tiempo se estima por actividad (cada bloque de 5 min con jugadas cuenta 5 min, también desde la app).
        Desde hoy se suma además el tiempo real con la web abierta; de cada día se toma el mayor. Top 100.
      </p>
    </section>
  );
}
