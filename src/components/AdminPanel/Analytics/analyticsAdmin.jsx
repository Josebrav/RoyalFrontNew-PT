import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import API_URL from "../../../api/rutaApi";
import { getGameBySlug } from "../../../data/gamesCatalog";
import { RANK_META } from "../../../utils/rank";
import { timeAgo } from "../../../utils/activityLabel";
import OnlineTimeCard from "./onlineTimeCard";
import { HBars, Heatmap, Legend, LineChart, SERIES, SplitBar, StackedBars, fmt, fmtShort, seqColor } from "./charts";

const GLASS = "rounded-2xl border border-white/10 bg-[#16151c]/80 backdrop-blur-md shadow-[0_10px_40px_rgba(0,0,0,0.35)]";
const RANGES = [
  { d: 7, label: "7 días" },
  { d: 30, label: "30 días" },
  { d: 90, label: "90 días" },
];
const EXTRA_GAME_NAMES = {
  bingo: "Bingo",
  tikibingo: "Video Bingo Tiki",
  neonparty: "Video Bingo Neon Party",
  parchis: "Parchís",
  "royal-ruleta": "Ruleta",
  "ruleta-multiplicador": "Ruleta Multiplicador",
  bicho: "Juego del Bicho",
  gemasofgold: "Gemas of Gold",
  minas: "Minas",
};
const gameName = (slug) => getGameBySlug(slug)?.name || EXTRA_GAME_NAMES[slug] || slug;
const DEVICE = { app: "App Android", android: "Navegador Android", ios: "iPhone / iPad", pc: "Computadora" };
const METHOD = { email: "Con mail", google: "Con Google", guest: "Invitado" };
const SEXO = { H: "Hombres", M: "Mujeres", "?": "Sin dato" };
const SOURCE = {
  admin: "Cargadas por el staff",
  daily_bonus: "Bono diario",
  welcome: "Bienvenida",
  prize: "Premios del ranking",
  mission: "Misiones",
  tutorial: "Tutorial",
  promo: "Códigos promo",
  event: "Evento de Navidad",
  royalslots_level: "Niveles Royal Slots",
  free_recharge: "Primera recarga gratis",
  referral: "Referidos",
  vip_level: "Niveles VIP",
};
const BALANCE_LABELS = ["0", "< 10 k", "10 k – 100 k", "100 k – 1 M", "1 M – 10 M", "10 M – 100 M", "100 M – 1 mil M", "+1 mil M"];

const pctChange = (cur, prev) => (prev ? Math.round(((cur - prev) / prev) * 100) : null);

function Card({ title, icon, subtitle, children, className = "", right }) {
  return (
    <section className={`${GLASS} overflow-hidden ${className}`}>
      <div className="flex items-start justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-[#f5d980]/[0.07] to-transparent px-5 py-3.5">
        <div>
          <h2 className="flex items-center gap-2 font-bold text-on-surface">
            <span className="material-symbols-outlined text-[1.15rem] text-[#f5d980]">{icon}</span>
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-on-surface-variant">{subtitle}</p>}
        </div>
        {right}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Stat({ label, value, icon, delta, hint, accent = "from-[#f5d980] to-[#c9a84c]" }) {
  return (
    <div className={`${GLASS} p-4`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.625rem] font-bold uppercase tracking-wider text-on-surface-variant">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${accent} text-[#1a1a1f]`}>
          <span className="material-symbols-outlined text-[1.05rem]">{icon}</span>
        </span>
      </div>
      <p className="mt-1 text-2xl font-black tabular-nums text-on-surface">{value}</p>
      <div className="mt-0.5 flex items-center gap-1.5 text-[0.6875rem]">
        {delta != null && (
          <span className={`inline-flex items-center gap-0.5 font-bold ${delta >= 0 ? "text-green-300" : "text-[#ff8a8a]"}`}>
            <span className="material-symbols-outlined text-[0.9rem]">{delta >= 0 ? "trending_up" : "trending_down"}</span>
            {delta >= 0 ? "+" : ""}
            {delta}%
          </span>
        )}
        {hint && <span className="text-on-surface-variant">{hint}</span>}
      </div>
    </div>
  );
}

/**
 * Gráficas de usuarios: registros, actividad, juegos, horarios, países, dispositivos, retención,
 * fichas y (solo admins) depósitos. Admins y mods. Datos sin bots, en hora de Argentina.
 */
export default function AnalyticsAdmin() {
  const isAdmin = useSelector((s) => s.currentUser?.role) === "admin";
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    axios
      .get(`${API_URL}/admin/analytics`, { params: { days }, timeout: 60000 })
      .then((r) => {
        setData(r.data);
        setError("");
      })
      .catch((e) => setError(e?.response?.data?.message || "No se pudieron cargar las gráficas."))
      .finally(() => setLoading(false));
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  const k = data?.kpis;
  const rangeLabel = days === 7 ? "7 días" : days === 30 ? "30 días" : "90 días";

  return (
    <div className="min-h-screen bg-background pb-12 pt-20 text-on-background">
      <div className="mx-auto max-w-container-max px-4 md:px-margin-desktop">
        {/* Encabezado y rango */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] shadow-[0_0_30px_rgba(245,217,128,0.35)]">
              <span className="material-symbols-outlined text-[2rem]">monitoring</span>
            </span>
            <div>
              <h1 className="mb-0.5 bg-gradient-to-r from-[#fff3c4] via-[#f5d980] to-[#c9a84c] bg-clip-text font-headline-lg text-headline-lg text-transparent">
                Estadísticas de usuarios
              </h1>
              <p className="text-sm text-on-surface-variant">
                Registros, actividad, juegos, horarios y más. Sin bots, en hora de Argentina.
                {data && <> · Actualizado {timeAgo(data.generatedAt)} (se recalcula cada 10 min)</>}
              </p>
            </div>
          </div>
          <div className="flex rounded-2xl border border-white/10 bg-white/[0.04] p-1">
            {RANGES.map((r) => (
              <button
                key={r.d}
                type="button"
                onClick={() => setDays(r.d)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${
                  days === r.d ? "bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f]" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="mb-4 text-sm text-error">{error}</p>}
        {loading && !data && (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-on-surface-variant">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
            Calculando estadísticas… (la primera vez tarda unos segundos)
          </div>
        )}

        {data && (
          <div className={`space-y-5 transition-opacity ${loading ? "opacity-50" : ""}`}>
            {/* KPIs */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label={`Registros (${rangeLabel})`} value={fmt(k.newUsers)} icon="person_add" delta={pctChange(k.newUsers, k.newUsersPrev)} hint="vs. período anterior" />
              <Stat label={`Activos (${rangeLabel})`} value={fmt(k.active)} icon="group" delta={pctChange(k.active, k.activePrev)} hint="vs. período anterior" accent="from-[#8ad8ff] to-[#3f6fd6]" />
              <Stat label="Activos hoy" value={fmt(k.dau)} icon="today" hint="jugaron o entraron" accent="from-[#a6f0b4] to-[#3fa66a]" />
              <Stat label="Últimos 7 días" value={fmt(k.wau)} icon="date_range" hint="usuarios distintos" accent="from-[#a6f0b4] to-[#3fa66a]" />
              <Stat label="Últimos 30 días" value={fmt(k.mau)} icon="calendar_month" hint={`${k.mau ? Math.round((k.dau / k.mau) * 100) : 0}% vuelve cada día`} accent="from-[#a6f0b4] to-[#3fa66a]" />
              <Stat label={`Jugadas (${rangeLabel})`} value={fmtShort(k.bets)} icon="casino" hint={`${k.active ? fmt(k.bets / k.active) : 0} por activo`} accent="from-[#d9a6ff] to-[#7a4cc9]" />
              {isAdmin && k.revenueUsd !== undefined ? (
                <>
                  <Stat label={`Ingresos (${rangeLabel})`} value={`US$ ${fmt(k.revenueUsd)}`} icon="payments" delta={pctChange(k.revenueUsd, k.revenuePrevUsd)} hint="vs. período anterior" />
                  <Stat label="Pagadores" value={fmt(k.payers)} icon="credit_card" hint={`${fmt(k.newPayers)} por primera vez`} />
                </>
              ) : (
                <>
                  <Stat label="Usuarios totales" value={fmt(k.totalUsers)} icon="groups" hint="sin invitados" />
                  <Stat label="En línea" value={fmt(k.onlineNow)} icon="wifi" hint="ahora" accent="from-[#a6f0b4] to-[#3fa66a]" />
                </>
              )}
            </div>

            {/* Actividad y registros */}
            <div className="grid gap-5 xl:grid-cols-2">
              <Card
                title="Usuarios activos por día"
                icon="show_chart"
                subtitle="Activos = jugaron o entraron ese día · Jugaron = hicieron al menos una apuesta"
                right={<Legend items={[{ label: "Activos", color: SERIES[0] }, { label: "Jugaron", color: SERIES[1] }]} />}
              >
                <LineChart
                  data={data.activeDaily}
                  series={[
                    { key: "active", label: "Activos", color: SERIES[0] },
                    { key: "players", label: "Jugaron", color: SERIES[1] },
                  ]}
                />
              </Card>
              <Card
                title="Registros por día"
                icon="how_to_reg"
                subtitle="Cuentas nuevas, según cómo se registraron"
                right={<Legend items={[{ label: "Con mail", color: SERIES[0] }, { label: "Con Google", color: SERIES[1] }, { label: "Invitado", color: SERIES[2] }]} />}
              >
                <StackedBars
                  data={data.signups}
                  series={[
                    { key: "email", label: "Con mail", color: SERIES[0] },
                    { key: "google", label: "Con Google", color: SERIES[1] },
                    { key: "guest", label: "Invitado", color: SERIES[2] },
                  ]}
                />
              </Card>
            </div>

            {isAdmin && data.money && (
              <Card
                title="Depósitos por día (US$)"
                icon="account_balance_wallet"
                subtitle="Pagos aprobados, sin pruebas ni sandbox, por medio de pago"
                right={
                  <Legend
                    items={[
                      { label: "Mercado Pago", color: SERIES[0] },
                      { label: "Xsolla", color: SERIES[1] },
                      { label: "Asaas", color: SERIES[2] },
                      { label: "Google Play", color: SERIES[3] },
                      { label: "Otros", color: SERIES[4] },
                    ]}
                  />
                }
              >
                <StackedBars
                  width={1440}
                  height={300}
                  data={data.money.depositsDaily}
                  format={(v) => `US$ ${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }).format(v)}`}
                  series={[
                    { key: "mepago", label: "Mercado Pago", color: SERIES[0] },
                    { key: "xsolla", label: "Xsolla", color: SERIES[1] },
                    { key: "asaas", label: "Asaas", color: SERIES[2] },
                    { key: "googleplay", label: "Google Play", color: SERIES[3] },
                    { key: "otros", label: "Otros", color: SERIES[4] },
                  ]}
                />
              </Card>
            )}

            {/* Juegos y horarios */}
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
              <Card title="Juegos más jugados" icon="sports_esports" subtitle={`Jugadores distintos en ${rangeLabel} (pasá el mouse para ver jugadas y apostado)`}>
                <HBars
                  items={data.games.slice(0, 15).map((g) => ({
                    label: gameName(g.game),
                    value: g.players,
                    sub: "jug.",
                    tip: (
                      <>
                        <div className="mb-1 font-bold text-on-surface">{gameName(g.game)}</div>
                        <div className="flex justify-between gap-4 text-on-surface-variant">Jugadores <b className="text-on-surface">{fmt(g.players)}</b></div>
                        <div className="flex justify-between gap-4 text-on-surface-variant">Jugadas <b className="text-on-surface">{fmt(g.plays)}</b></div>
                        {g.wagered > 0 && <div className="flex justify-between gap-4 text-on-surface-variant">Fichas apostadas <b className="text-on-surface">{fmtShort(g.wagered)}</b></div>}
                        <div className="flex justify-between gap-4 text-on-surface-variant">Jugadas por jugador <b className="text-on-surface">{fmt(g.plays / (g.players || 1))}</b></div>
                      </>
                    ),
                  }))}
                />
              </Card>
              <Card title="¿A qué hora juegan?" icon="schedule" subtitle={`Jugadas por día de la semana y hora (Argentina), ${rangeLabel}`}>
                <Heatmap cells={data.heatmap} />
              </Card>
            </div>

            {/* Países, dispositivos, perfil */}
            <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
              <Card title="Países" icon="public" subtitle={`Usuarios activos en ${rangeLabel} (y registros nuevos)`}>
                <HBars
                  items={data.countries.map((c) => ({
                    key: c.country,
                    label: (
                      <span className="inline-flex items-center gap-2">
                        {/^[A-Z]{2}$/.test(c.country) && <img src={`https://flagcdn.com/w20/${c.country.toLowerCase()}.png`} alt="" className="h-auto w-5 rounded-[2px]" />}
                        {c.country === "??" ? "Sin dato" : c.country}
                      </span>
                    ),
                    value: c.active,
                    sub: c.signups ? `· ${fmt(c.signups)} nuevos` : "",
                    color: SERIES[2],
                  }))}
                />
              </Card>
              <Card title="Desde dónde entran" icon="devices" subtitle={`Usuarios distintos que iniciaron sesión en ${rangeLabel}`}>
                <HBars
                  items={data.devices.map((d) => ({ label: DEVICE[d.device] || d.device, value: d.users, sub: `· ${fmt(d.logins)} sesiones`, color: SERIES[6] }))}
                />
              </Card>
              <Card title="Perfil de los usuarios" icon="badge" subtitle="Todas las cuentas (sin bots)">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">Cómo se registraron</p>
                <SplitBar items={data.methods.map((m, i) => ({ label: METHOD[m.method] || m.method, value: m.users, color: SERIES[i] }))} />
                <p className="mb-2 mt-5 text-xs font-bold uppercase tracking-wider text-on-surface-variant">Sexo</p>
                <SplitBar items={data.sexo.map((s, i) => ({ label: SEXO[s.sexo] || s.sexo, value: s.users, color: SERIES[[0, 4, 6][i] ?? i] }))} />
                <p className="mt-4 text-xs text-on-surface-variant">
                  Aceptan mails de ofertas: <b className="text-on-surface">{fmt(k.optIn)}</b> de {fmt(k.totalUsers)}
                </p>
              </Card>
            </div>

            {/* Retención y fichas */}
            <div className="grid gap-5 xl:grid-cols-2">
              <Card className="xl:col-span-2" title="¿Vuelven a jugar?" icon="replay" subtitle="De los que se registraron cada semana, qué % volvió en las semanas siguientes">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[0.6875rem] uppercase tracking-wider text-on-surface-variant">
                        <th className="pb-2 pr-3">Semana de registro</th>
                        <th className="pb-2 pr-3 text-right">Nuevos</th>
                        {Array.from({ length: Math.max(1, ...data.retention.map((r) => r.weeks.filter((n) => n != null).length)) }, (_, i) => i + 1).map((w) => (
                          <th key={w} className="pb-2 text-center">Sem. {w}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.retention.map((r) => (
                        <tr key={r.week}>
                          <td className="py-1 pr-3 whitespace-nowrap text-on-surface">
                            {new Date(`${r.week}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}
                          </td>
                          <td className="py-1 pr-3 text-right tabular-nums text-on-surface-variant">{fmt(r.users)}</td>
                          {r.weeks.slice(0, Math.max(1, ...data.retention.map((x) => x.weeks.filter((n) => n != null).length))).map((n, i) => {
                            if (n == null) return <td key={i} className="p-[2px]"><div className="flex h-8 items-center justify-center rounded-[4px] bg-white/[0.02] text-[11px] text-on-surface-variant/50">—</div></td>;
                            const pct = r.users ? Math.round((n / r.users) * 100) : 0;
                            const t = Math.min(1, pct / 50);
                            return (
                              <td key={i} className="p-[2px]">
                                <div
                                  className="flex h-8 items-center justify-center rounded-[4px] text-xs font-bold tabular-nums"
                                  style={{ background: seqColor(t), color: t > 0.6 ? "#0b1220" : "#fff" }}
                                  title={`${fmt(n)} de ${fmt(r.users)}`}
                                >
                                  {pct}%
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-[0.6875rem] text-on-surface-variant">"—" = esa semana todavía no pasó. Sin invitados ni staff.</p>
              </Card>

              <Card title="¿Cuántas fichas tienen?" icon="toll" subtitle="Jugadores según su saldo actual (sin invitados ni staff)">
                <StackedBars
                  height={220}
                  labelKey="label"
                  labelFmt={(l) => l}
                  data={data.balances.map((b) => ({ label: BALANCE_LABELS[b.bucket], users: b.users }))}
                  series={[{ key: "users", label: "Jugadores", color: SERIES[3] }]}
                />
              </Card>
            </div>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <Card title="Fichas regaladas" icon="redeem" subtitle={`Fichas que no vienen de jugar, por origen (${rangeLabel}; se guardan 30 días)`}>
                {data.freeChips.length ? (
                  <HBars
                    format={fmtShort}
                    color={SERIES[4]}
                    items={data.freeChips.map((f) => ({
                      label: SOURCE[f.source] || f.source,
                      value: Number(f.chips),
                      sub: `· ${fmt(f.users)} usuarios`,
                      tip: (
                        <>
                          <div className="mb-1 font-bold text-on-surface">{SOURCE[f.source] || f.source}</div>
                          <div className="flex justify-between gap-4 text-on-surface-variant">Fichas <b className="text-on-surface">{fmt(f.chips)}</b></div>
                          <div className="flex justify-between gap-4 text-on-surface-variant">Veces <b className="text-on-surface">{fmt(f.given ?? f.times)}</b></div>
                          <div className="flex justify-between gap-4 text-on-surface-variant">Usuarios <b className="text-on-surface">{fmt(f.users)}</b></div>
                        </>
                      ),
                    }))}
                  />
                ) : (
                  <p className="text-sm text-on-surface-variant">Sin datos en este período.</p>
                )}
              </Card>

              <Card title="Jugadores más activos" icon="local_fire_department" subtitle={`Por cantidad de jugadas en ${rangeLabel} (sin staff)`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-left text-[0.6875rem] uppercase tracking-wider text-on-surface-variant">
                        <th className="py-2 pr-2">#</th>
                        <th className="py-2 pr-2">Jugador</th>
                        <th className="py-2 pr-2 text-right">Jugadas</th>
                        <th className="py-2 pr-2 text-right">Días</th>
                        <th className="py-2 pr-2">Juego favorito</th>
                        <th className="py-2 pr-2 text-right">Fichas</th>
                        <th className="py-2">Últ. vez</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topPlayers.map((p, i) => (
                        <tr key={p.nick} className="border-b border-white/[0.05] last:border-0 hover:bg-white/[0.03]">
                          <td className="py-2 pr-2 text-on-surface-variant">{i + 1}</td>
                          <td className="py-2 pr-2 whitespace-nowrap">
                            <a href={`/perfil/${encodeURIComponent(p.nick)}`} className="font-bold text-on-surface hover:text-primary">{p.nick}</a>
                            {RANK_META[p.rank] && p.rank !== "bronze" && (
                              <span className={`ml-1.5 rounded-md bg-gradient-to-br px-1.5 py-[1px] text-[0.5625rem] font-black uppercase ${RANK_META[p.rank].className}`}>{RANK_META[p.rank].label}</span>
                            )}
                            {p.country && <span className="ml-1.5 text-[0.6875rem] text-on-surface-variant">{p.country}</span>}
                          </td>
                          <td className="py-2 pr-2 text-right tabular-nums text-on-surface">{fmt(p.plays)}</td>
                          <td className="py-2 pr-2 text-right tabular-nums text-on-surface-variant">{p.activeDays}</td>
                          <td className="py-2 pr-2 whitespace-nowrap text-on-surface-variant">{p.topGame ? gameName(p.topGame) : "—"}{p.games > 1 ? <span className="text-[0.6875rem]"> +{p.games - 1}</span> : null}</td>
                          <td className="py-2 pr-2 text-right tabular-nums text-[#f5d980]">{fmtShort(p.chips)}</td>
                          <td className="py-2 whitespace-nowrap text-xs text-on-surface-variant">{timeAgo(p.lastSeen)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          </div>
        )}

        <OnlineTimeCard />
      </div>
    </div>
  );
}
