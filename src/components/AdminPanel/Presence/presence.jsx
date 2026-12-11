import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import API_URL from "../../../api/rutaApi";
import { RANK_META } from "../../../utils/rank";
import { activityLabel, timeAgo } from "../../../utils/activityLabel";
import StaffChat from "./staffChat";
import Avatar from "./avatar";

const fmt = (n) => new Intl.NumberFormat("es-ES").format(n || 0);
const PAGE_SIZE = 50;
const FILTERS = [
  { id: "online", label: "En línea", icon: "wifi" },
  { id: "offline", label: "Desconectados", icon: "wifi_off" },
  { id: "all", label: "Todos", icon: "groups" },
];

// Banderas como imagen (Windows no dibuja los emojis de bandera).
const Flag = ({ code }) =>
  code && /^[A-Za-z]{2}$/.test(code) ? (
    <span className="inline-flex items-center gap-1.5">
      <img src={`https://flagcdn.com/w20/${code.toLowerCase()}.png`} alt="" className="w-5 h-auto rounded-[2px] shadow" loading="lazy" />
      <span className="text-on-surface-variant text-xs font-bold">{code.toUpperCase()}</span>
    </span>
  ) : (
    <span className="text-on-surface-variant">—</span>
  );

const StatCard = ({ icon, label, value, accent }) => (
  <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md px-4 py-3.5">
    <div className={`absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl opacity-40 ${accent}`} />
    <div className="relative flex items-center gap-3">
      <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent} text-[#1a1a1f] shadow-lg`}>
        <span className="material-symbols-outlined text-[1.3rem]">{icon}</span>
      </span>
      <div>
        <p className="text-[0.6875rem] uppercase tracking-wider text-on-surface-variant font-bold">{label}</p>
        <p className="text-2xl font-black text-on-surface tabular-nums leading-tight">{fmt(value)}</p>
      </div>
    </div>
  </div>
);

/**
 * Quien esta en linea y quien no, y en que juego o pagina esta cada uno. "En linea" = latido en los
 * ultimos 5 minutos (la web lo manda cada 2 min y al cambiar de pagina). Se refresca solo cada 30 s.
 */
const Presence = () => {
  const [status, setStatus] = useState("online");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [includeBots, setIncludeBots] = useState(false);
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ total: 0, rows: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activityFilter, setActivityFilter] = useState(null);

  const load = useCallback(() => {
    return axios
      .get(`${API_URL}/admin/presence`, {
        params: { status, search: query || undefined, includeBots, limit: PAGE_SIZE, offset: page * PAGE_SIZE },
      })
      .then((res) => {
        setData(res.data);
        setError(null);
      })
      .catch(() => setError("No se pudo cargar la lista. Probá de nuevo en unos segundos."))
      .finally(() => setLoading(false));
  }, [status, query, includeBots, page]);

  useEffect(() => {
    setLoading(true);
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  // Busca al dejar de tipear (no en cada tecla).
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(0);
      setQuery(search.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => setActivityFilter(null), [status]);

  // Resumen por juego/pagina de los que estan en linea en esta pagina de resultados.
  const byActivity = {};
  const stats = { playing: 0, app: 0, staff: 0 };
  for (const r of data.rows) {
    const act = activityLabel(r.currentActivity);
    if (status === "online") {
      if (!byActivity[act.label]) byActivity[act.label] = { count: 0, isGame: act.isGame };
      byActivity[act.label].count += 1;
    }
    if (r.isOnline) {
      if (act.isGame) stats.playing += 1;
      if (/\(app\)$|^En la app$/.test(act.label)) stats.app += 1;
      if (r.role !== "user") stats.staff += 1;
    }
  }
  const rows = activityFilter ? data.rows.filter((r) => activityLabel(r.currentActivity).label === activityFilter) : data.rows;
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

  return (
    <div className="bg-background text-on-background min-h-screen pt-20 pb-12">
      <style>{`@keyframes presPing{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.4);opacity:0}}.pres-ping{animation:presPing 1.6s ease-out infinite}`}</style>
      <div className="px-4 md:px-margin-desktop max-w-container-max mx-auto">
        {/* Encabezado */}
        <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
          <div className="flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] flex items-center justify-center shadow-[0_0_30px_rgba(245,217,128,0.35)]">
              <span className="material-symbols-outlined text-[2rem]">monitoring</span>
            </span>
            <div>
              <h1 className="font-headline-lg text-headline-lg mb-0.5 bg-gradient-to-r from-[#fff3c4] via-[#f5d980] to-[#c9a84c] bg-clip-text text-transparent">
                Usuarios en línea
              </h1>
              <p className="text-on-surface-variant text-sm flex items-center gap-2">
                <span className="relative inline-flex w-2 h-2">
                  <span className="pres-ping absolute inset-0 rounded-full bg-green-400" />
                  <span className="relative w-2 h-2 rounded-full bg-green-400" />
                </span>
                En vivo · quién está conectado y en qué juego o página. Se actualiza cada 30 s.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setPage(0); setIncludeBots((v) => !v); }}
            className="flex items-center gap-2 text-xs text-on-surface-variant select-none"
          >
            <span className={`relative w-9 h-5 rounded-full transition-colors ${includeBots ? "bg-primary" : "bg-white/15"}`}>
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${includeBots ? "left-[1.1rem]" : "left-0.5"}`} />
            </span>
            Incluir bots
          </button>
        </div>

        {/* Tarjetas de resumen */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <StatCard icon="group" label={status === "online" ? "En línea" : "Usuarios"} value={data.total} accent="bg-green-400" />
          <StatCard icon="sports_esports" label="Jugando" value={stats.playing} accent="bg-[#f5d980]" />
          <StatCard icon="smartphone" label="Desde la app" value={stats.app} accent="bg-[#8ad8ff]" />
          <StatCard icon="shield_person" label="Staff conectado" value={stats.staff} accent="bg-[#d9a6ff]" />
        </div>

        {/* Filtros y búsqueda */}
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="flex p-1 rounded-2xl bg-white/[0.04] border border-white/10 backdrop-blur-md">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => { setPage(0); setStatus(f.id); }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                  status === f.id
                    ? "bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] shadow-[0_4px_18px_rgba(245,217,128,0.3)]"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[1.05rem]">{f.icon}</span>
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex-1 min-w-[12rem] relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[1.2rem]">search</span>
            <input
              id="presence-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nick…"
              className="w-full bg-white/[0.04] backdrop-blur-md border border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-on-surface outline-none focus:border-primary/70 focus:bg-white/[0.07] transition-colors"
            />
          </div>
          <span className="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-sm text-on-surface">
            <b className="text-primary">{fmt(data.total)}</b> usuarios
          </span>
        </div>

        {status === "online" && Object.keys(byActivity).length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {Object.entries(byActivity)
              .sort((a, b) => b[1].count - a[1].count)
              .map(([label, { count, isGame }]) => {
                const active = activityFilter === label;
                return (
                  <button
                    key={label}
                    onClick={() => setActivityFilter(active ? null : label)}
                    className={`flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs border transition-all ${
                      active
                        ? "bg-primary text-on-primary border-primary"
                        : isGame
                          ? "bg-[#f5d980]/10 border-[#f5d980]/30 text-[#f5d980] hover:bg-[#f5d980]/20"
                          : "bg-white/[0.05] border-white/10 text-on-surface hover:bg-white/10"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[0.95rem]">{isGame ? "sports_esports" : "language"}</span>
                    {label}
                    <b className={`min-w-[1.25rem] px-1.5 py-0.5 rounded-full text-[0.625rem] ${active ? "bg-black/20" : "bg-black/30 text-on-surface"}`}>{count}</b>
                  </button>
                );
              })}
            {activityFilter && (
              <button onClick={() => setActivityFilter(null)} className="text-xs text-on-surface-variant hover:text-on-surface underline">
                quitar filtro
              </button>
            )}
          </div>
        )}

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] items-start">
          <div className="min-w-0">
            {error && <p className="text-error text-sm mb-4">{error}</p>}

            <div className="rounded-2xl border border-white/10 bg-[#16151c]/80 backdrop-blur-md shadow-[0_10px_40px_rgba(0,0,0,0.35)] overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[0.6875rem] uppercase tracking-wider text-on-surface-variant bg-white/[0.03] border-b border-white/10">
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-4 py-3">Dónde está</th>
                    <th className="px-4 py-3">Última actividad</th>
                    <th className="px-4 py-3 text-right">Fichas</th>
                    <th className="px-4 py-3">País</th>
                    <th className="px-4 py-3">Registrado</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && data.rows.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-12 text-center text-on-surface-variant">Cargando…</td></tr>
                  ) : rows.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-12 text-center text-on-surface-variant">
                      <span className="material-symbols-outlined block text-[2rem] mb-1 opacity-60">person_off</span>
                      No hay usuarios con este filtro.
                    </td></tr>
                  ) : (
                    rows.map((u) => {
                      const act = activityLabel(u.currentActivity);
                      const rank = RANK_META[u.rank];
                      const isNew = u.createdAt && Date.now() - new Date(u.createdAt).getTime() < 86400000;
                      return (
                        <tr key={u.id} className="border-b border-white/[0.05] last:border-0 hover:bg-white/[0.04] transition-colors">
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <Avatar nick={u.nick} online={u.isOnline} />
                              <div className="min-w-0">
                                <Link to={`/perfil/${encodeURIComponent(u.nick)}`} className="font-bold text-on-surface hover:text-primary">
                                  {u.nick}
                                </Link>
                                <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                  {rank && (
                                    <span className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded-md bg-gradient-to-br ${rank.className} text-[0.5625rem] font-black uppercase tracking-wide`}>
                                      <span className="material-symbols-outlined text-[0.7rem]">{rank.icon}</span>
                                      {rank.label}
                                    </span>
                                  )}
                                  {u.role !== "user" && (
                                    <span className="px-1.5 py-[1px] rounded-md bg-[#d9a6ff]/15 border border-[#d9a6ff]/30 text-[#e3c2ff] text-[0.5625rem] font-black uppercase tracking-wide">{u.role}</span>
                                  )}
                                  {isNew && <span className="px-1.5 py-[1px] rounded-md bg-green-400/15 border border-green-400/30 text-green-300 text-[0.5625rem] font-black uppercase tracking-wide">nuevo</span>}
                                  {u.isBot && <span className="px-1.5 py-[1px] rounded-md bg-white/10 text-on-surface-variant text-[0.5625rem] font-black uppercase">bot</span>}
                                  {u.banned && <span className="px-1.5 py-[1px] rounded-md bg-error/20 text-error text-[0.5625rem] font-black uppercase">baneado</span>}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            {u.isOnline ? (
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                                  act.isGame ? "bg-[#f5d980]/[0.12] border border-[#f5d980]/30 text-[#f5d980]" : "bg-white/[0.06] border border-white/10 text-on-surface"
                                }`}
                              >
                                <span className="material-symbols-outlined text-[0.95rem]">{act.isGame ? "sports_esports" : "language"}</span>
                                {act.label}
                              </span>
                            ) : (
                              <span className="text-on-surface-variant text-xs">Última vez: {act.label}</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className={`text-xs ${u.isOnline ? "text-green-300" : "text-on-surface-variant"}`}>{timeAgo(u.lastSeen)}</span>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap text-right">
                            <span className="inline-flex items-center gap-1 font-bold tabular-nums text-[#f5d980]">
                              {fmt(u.chips)}
                              <span className="material-symbols-outlined text-[0.95rem]">toll</span>
                            </span>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap"><Flag code={u.lastCountry} /></td>
                          <td className="px-4 py-2.5 whitespace-nowrap text-on-surface-variant text-xs">{timeAgo(u.createdAt)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {pages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-4 text-sm">
                <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/10 hover:bg-white/10 disabled:opacity-40">
                  <span className="material-symbols-outlined text-[1rem]">chevron_left</span>Anterior
                </button>
                <span className="text-on-surface-variant">Página {page + 1} de {pages}</span>
                <button disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)} className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/10 hover:bg-white/10 disabled:opacity-40">
                  Siguiente<span className="material-symbols-outlined text-[1rem]">chevron_right</span>
                </button>
              </div>
            )}
          </div>

          <StaffChat />
        </div>
      </div>
    </div>
  );
};

export default Presence;
