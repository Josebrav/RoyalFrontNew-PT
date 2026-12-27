import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchAdminOverview } from '../../../redux/actions';
import { RANK_META } from '../../../utils/rank';
import CountryStats from './countryStats';
import UserInsights from './userInsights';
import XmasAdminSwitch from '../../Xmas/xmasAdminSwitch';
import Avatar from '../Presence/avatar';

const numberFormat = (n) => new Intl.NumberFormat('es-ES').format(n || 0);

const timeAgo = (dateString) => {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'justo ahora';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} d`;
};

// Tarjeta de vidrio oscuro compartida por todo el panel.
export const GLASS = 'rounded-2xl border border-white/10 bg-[#16151c]/80 backdrop-blur-md shadow-[0_10px_40px_rgba(0,0,0,0.35)]';

const ACCENTS = {
  green: { glow: 'bg-green-400', icon: 'from-[#a6f0b4] to-[#3fa66a]' },
  gold: { glow: 'bg-[#f5d980]', icon: 'from-[#f5d980] to-[#c9a84c]' },
  blue: { glow: 'bg-[#8ad8ff]', icon: 'from-[#8ad8ff] to-[#3f6fd6]' },
  red: { glow: 'bg-[#ff8a8a]', icon: 'from-[#ff8a8a] to-[#c94c6a]' },
  purple: { glow: 'bg-[#d9a6ff]', icon: 'from-[#d9a6ff] to-[#7a4cc9]' },
};

const KpiCard = ({ title, value, icon, accent = 'gold', big = false, live = false, onClick, note }) => {
  const a = ACCENTS[accent];
  return (
    <div
      onClick={onClick}
      className={`${GLASS} relative overflow-hidden p-5 transition-all hover:border-white/20 hover:-translate-y-0.5 ${big ? 'lg:col-span-2' : ''} ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className={`absolute -top-8 -right-8 w-28 h-28 rounded-full blur-3xl opacity-30 ${a.glow}`} />
      <div className="relative flex items-start justify-between mb-4">
        <span className={`w-11 h-11 rounded-xl bg-gradient-to-br ${a.icon} text-[#1a1a1f] flex items-center justify-center shadow-lg`}>
          <span className="material-symbols-outlined text-[1.35rem]">{icon}</span>
        </span>
        {live && (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-400/10 text-green-300 text-[0.625rem] font-bold uppercase">
            <span className="relative inline-flex w-1.5 h-1.5">
              <span className="dash-ping absolute inset-0 rounded-full bg-green-400" />
              <span className="relative w-1.5 h-1.5 rounded-full bg-green-400" />
            </span>
            en vivo
          </span>
        )}
      </div>
      <p className="relative text-on-surface-variant uppercase tracking-wider text-[0.625rem] font-bold">{title}</p>
      <p className={`relative font-black text-on-surface tabular-nums whitespace-nowrap mt-1 ${big ? 'text-3xl' : 'text-2xl xl:text-3xl'}`}>{value}</p>
      {note && <p className="relative text-on-surface-variant text-xs mt-1">{note}</p>}
    </div>
  );
};

const MiniStat = ({ label, value, accent = 'text-[#f5d980]', icon }) => (
  <div className="flex-1 min-w-0 rounded-xl bg-white/[0.04] border border-white/[0.06] px-4 py-3">
    <p className="flex items-center gap-1 text-[0.625rem] uppercase tracking-widest text-on-surface-variant font-bold">
      {icon && <span className="material-symbols-outlined text-[0.9rem]">{icon}</span>}
      {label}
    </p>
    <p className={`text-2xl font-black tabular-nums whitespace-nowrap ${accent}`}>{value}</p>
  </div>
);

const SectionTitle = ({ icon, children, right }) => (
  <div className="px-5 py-4 border-b border-white/10 bg-gradient-to-r from-[#f5d980]/[0.08] to-transparent flex items-center justify-between gap-4">
    <h4 className="font-bold text-lg text-on-surface flex items-center gap-2.5">
      <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] flex items-center justify-center">
        <span className="material-symbols-outlined text-[1.1rem]">{icon}</span>
      </span>
      {children}
    </h4>
    {right}
  </div>
);

const MEDALS = ['from-[#fff3c4] to-[#c9a84c]', 'from-[#f0f0f5] to-[#9a9aa6]', 'from-[#f0c09a] to-[#a8673c]'];

const AdminDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const overview = useSelector((state) => state.adminOverview);
  // Money summaries (circulation/deposited totals, recent-payments feed) are admin-only — the
  // backend already strips them from the response for mods, this just keeps the UI from trying
  // to render fields that no longer exist instead of duplicating the role check pointlessly.
  const viewerIsAdmin = useSelector((state) => state.currentUser?.role) === 'admin';
  const [includeBots, setIncludeBots] = useState(false);

  useEffect(() => {
    dispatch(fetchAdminOverview(includeBots));
  }, [dispatch, includeBots]);

  if (!overview) {
    return (
      <div className="bg-background text-on-background min-h-screen pt-24 pb-12 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="bg-background text-on-background min-h-screen pt-20 pb-12">
      <style>{`@keyframes dashPing{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.6);opacity:0}}.dash-ping{animation:dashPing 1.6s ease-out infinite}`}</style>
      <div className="px-4 md:px-margin-desktop max-w-container-max mx-auto">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
          <div className="flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] flex items-center justify-center shadow-[0_0_30px_rgba(245,217,128,0.35)]">
              <span className="material-symbols-outlined text-[2rem]">space_dashboard</span>
            </span>
            <div>
              <h1 className="font-headline-lg text-headline-lg mb-0.5 bg-gradient-to-r from-[#fff3c4] via-[#f5d980] to-[#c9a84c] bg-clip-text text-transparent">
                Panel de Operaciones
              </h1>
              <p className="text-on-surface-variant text-sm">
                Métricas en tiempo real de la plataforma: usuarios, fichas y actividad reciente.
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <XmasAdminSwitch />
            <button
              onClick={() => navigate('/admin/users')}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] font-bold shadow-[0_4px_18px_rgba(245,217,128,0.3)] hover:brightness-110 transition-all active:scale-95 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
              Gestionar Usuarios
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <KpiCard title="Usuarios totales" value={numberFormat(overview.totalUsers)} icon="group" accent="blue" />
          <KpiCard title="Conectados ahora" value={numberFormat(overview.onlineUsers)} icon="bolt" accent="green" live onClick={() => navigate('/admin/online')} />
          <KpiCard title="Nuevos hoy" value={numberFormat(overview.newSignupsToday)} icon="person_add" accent="purple" />
          <KpiCard title="Usuarios baneados" value={numberFormat(overview.bannedUsers)} icon="block" accent="red" note={overview.deletedUsers != null ? `+ ${numberFormat(overview.deletedUsers)} cuentas eliminadas por su dueño` : undefined} />
        </div>
        {viewerIsAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-4">
            <KpiCard big title="Fichas en circulación" value={numberFormat(overview.totalChipsInCirculation)} icon="toll" accent="gold" />
            <KpiCard big title="Fichas depositadas (total)" value={numberFormat(overview.totalChipsDeposited)} icon="account_balance_wallet" accent="gold" />
          </div>
        )}

        {/* Deposits today + staff summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className={`${GLASS} overflow-hidden`}>
            <SectionTitle icon="today">Depósitos de hoy</SectionTitle>
            <div className="p-5 flex gap-3">
              <MiniStat label="Transacciones" value={numberFormat(overview.depositsTodayCount)} icon="receipt_long" />
              {viewerIsAdmin && <MiniStat label="Fichas depositadas" value={numberFormat(overview.depositsTodayChips)} icon="toll" />}
            </div>
          </div>
          <div className={`${GLASS} overflow-hidden`}>
            <SectionTitle icon="shield_person">Equipo</SectionTitle>
            <div className="p-5 flex gap-3">
              <MiniStat label="Admins" value={numberFormat(overview.adminCount)} accent="text-[#e3c2ff]" icon="verified_user" />
              <MiniStat label="Mods" value={numberFormat(overview.modCount)} accent="text-[#8ad8ff]" icon="gavel" />
              <MiniStat label="Inactivos" value={numberFormat(overview.inactiveUsers)} accent="text-on-surface" icon="bedtime" />
            </div>
          </div>
        </div>

        {/* Activity & Top Players */}
        <div className={`grid grid-cols-1 ${viewerIsAdmin ? 'lg:grid-cols-2' : ''} gap-4`}>
          {/* Recent Activity — a platform-wide money feed, admin-only */}
          {viewerIsAdmin && (
            <div className={`${GLASS} flex flex-col overflow-hidden`}>
              <SectionTitle icon="payments">Depósitos recientes</SectionTitle>
              <div className="flex-grow overflow-y-auto p-4 space-y-2 max-h-[420px]">
                {overview.recentPayments.length === 0 ? (
                  <p className="text-on-surface-variant text-sm p-2">Todavía no hay depósitos registrados.</p>
                ) : (
                  overview.recentPayments.map((payment, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.05] hover:bg-white/[0.06] transition-colors">
                      <Avatar nick={payment.nick} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-on-surface truncate">
                          <span className="font-bold">{payment.nick}</span>
                          <span className="text-on-surface-variant"> depositó</span>
                        </p>
                        <p className="text-[0.6875rem] text-on-surface-variant mt-0.5 flex items-center gap-1.5">
                          <span className="px-1.5 py-[1px] rounded-md bg-white/[0.07] border border-white/10 uppercase font-bold text-[0.5625rem] tracking-wide">
                            {payment.paymentPlatform}
                          </span>
                          {timeAgo(payment.createdAt)}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 font-black text-[#f5d980] tabular-nums whitespace-nowrap">
                        +{numberFormat(payment.chips)}
                        <span className="material-symbols-outlined text-[1rem]">toll</span>
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Top Players by Chips */}
          <div className={`${GLASS} flex flex-col overflow-hidden`}>
            <SectionTitle
              icon="emoji_events"
              right={
                <button
                  type="button"
                  onClick={() => setIncludeBots((v) => !v)}
                  className="flex items-center gap-2 text-xs text-on-surface-variant select-none flex-shrink-0"
                >
                  <span className={`relative w-9 h-5 rounded-full transition-colors ${includeBots ? 'bg-primary' : 'bg-white/15'}`}>
                    <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${includeBots ? 'left-[1.1rem]' : 'left-0.5'}`} />
                  </span>
                  Incluir bots
                </button>
              }
            >
              Top jugadores por fichas
            </SectionTitle>

            <div className="p-4 space-y-2 overflow-y-auto max-h-[420px]">
              {overview.topByChips.map((player, index) => {
                const rank = RANK_META[player.rank];
                return (
                  <div
                    key={player.id}
                    onClick={() => navigate(`/perfil/${encodeURIComponent(player.nick)}`)}
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      index < 3 ? 'bg-[#f5d980]/[0.06] border-[#f5d980]/20 hover:bg-[#f5d980]/[0.1]' : 'bg-white/[0.03] border-white/[0.05] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {index < 3 ? (
                        <span className={`w-7 h-7 rounded-full bg-gradient-to-br ${MEDALS[index]} text-[#1a1a1f] font-black text-xs flex items-center justify-center shadow flex-shrink-0`}>
                          {index + 1}
                        </span>
                      ) : (
                        <span className="w-7 text-center font-bold text-on-surface-variant flex-shrink-0">{index + 1}</span>
                      )}
                      <Avatar nick={player.nick} size="w-8 h-8 text-xs" />
                      <span className="font-bold text-on-surface truncate">{player.nick}</span>
                      {rank && (
                        <span className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded-md bg-gradient-to-br ${rank.className} text-[0.5625rem] font-black uppercase tracking-wide flex-shrink-0`}>
                          <span className="material-symbols-outlined text-[0.7rem]">{rank.icon}</span>
                          {rank.label}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[#f5d980] font-black tabular-nums flex-shrink-0">
                      {numberFormat(player.chips)}
                      <span className="material-symbols-outlined text-[1rem]">toll</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <UserInsights includeBots={includeBots} viewerIsAdmin={viewerIsAdmin} />

        <CountryStats viewerIsAdmin={viewerIsAdmin} />
      </div>
    </div>
  );
};

export default AdminDashboard;
