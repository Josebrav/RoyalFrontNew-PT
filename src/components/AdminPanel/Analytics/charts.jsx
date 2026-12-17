import { useMemo, useRef, useState } from "react";

/**
 * Gráficas SVG del panel (sin librerías). Colores validados para el fondo oscuro #16151c
 * (paleta categórica del método de dataviz, modo oscuro: pasa CVD y contraste).
 * Reglas: marcas finas, extremos redondeados apoyados en la base, 2px de separación,
 * leyenda con 2+ series, tooltip al pasar el mouse, textos en tintas de texto (no del color de la serie).
 */
export const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];
// Rampa secuencial azul (oscuro → claro = más).
const SEQ = ["#1d2840", "#0e3d7e", "#0f4a96", "#1757ac", "#1b64be", "#2370cd", "#257de0", "#338ced", "#519ced", "#6aabf1", "#84b9f3", "#9dc8f7"];
export const seqColor = (t) => SEQ[Math.max(0, Math.min(SEQ.length - 1, Math.round(t * (SEQ.length - 1))))];

const INK = "rgba(255,255,255,0.88)";
const INK2 = "rgba(255,255,255,0.55)";
const GRID = "rgba(255,255,255,0.07)";

export const fmt = (n) => new Intl.NumberFormat("es-ES").format(Math.round(n || 0));
export const fmtShort = (n) => {
  const a = Math.abs(n || 0);
  const f1 = (v) => new Intl.NumberFormat("es-ES", { maximumFractionDigits: Math.abs(v) >= 10 ? 0 : 1 }).format(v);
  if (a >= 1e12) return `${f1(n / 1e12)} bill.`;
  if (a >= 1e9) return `${f1(n / 1e9)} mil M`;
  if (a >= 1e6) return `${f1(n / 1e6)} M`;
  if (a >= 1e3) return `${f1(n / 1e3)} k`;
  return fmt(n);
};
const shortDay = (d) => {
  const [, m, day] = d.split("-");
  return `${Number(day)}/${Number(m)}`;
};
const niceStep = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};
/** Máximo del eje = 4 pasos redondos (0, 25, 50, 75, 100 / 0, 5, 10, 15, 20...). */
const niceMax = (v) => (v <= 0 ? 4 : niceStep(v / 4) * 4);
/** Etiquetas del eje X sin que la última pise a la anterior. */
const showX = (i, n, every) => i === n - 1 || (i % every === 0 && n - 1 - i >= every * 0.6);
/** Barra con extremo superior redondeado (4px) apoyada en la base. */
const barPath = (x, y, w, h, r = 4) => {
  if (h <= 0) return "";
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
};

function useTooltip() {
  const ref = useRef(null);
  const [tip, setTip] = useState(null);
  const show = (e, content) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setTip({ x: e.clientX - box.left, y: e.clientY - box.top, w: box.width, content });
  };
  const node = tip ? (
    <div
      className="pointer-events-none absolute z-20 rounded-lg border border-white/15 bg-[#0e0d14]/95 px-3 py-2 text-xs shadow-xl"
      style={{ left: Math.min(tip.x + 14, tip.w - 190), top: Math.max(tip.y - 10, 0), minWidth: 150 }}
    >
      {tip.content}
    </div>
  ) : null;
  return { ref, show, hide: () => setTip(null), node };
}

const TipRow = ({ color, label, value }) => (
  <div className="flex items-center justify-between gap-4 py-0.5">
    <span className="flex items-center gap-1.5 text-on-surface-variant">
      {color && <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: color }} />}
      {label}
    </span>
    <b className="text-on-surface tabular-nums">{value}</b>
  </div>
);

export const Legend = ({ items }) => (
  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
    {items.map((it) => (
      <span key={it.label} className="flex items-center gap-1.5">
        <span className="inline-block w-3 h-3 rounded-sm" style={{ background: it.color }} />
        {it.label}
      </span>
    ))}
  </div>
);

/** Líneas en el tiempo con cruz y tooltip. series: [{ key, label, color }] */
export function LineChart({ data, series, height = 240, format = fmt, width = 720 }) {
  const W = width;
  const H = height;
  const pad = { l: 44, r: 16, t: 14, b: 28 };
  const tt = useTooltip();
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key] || 0))));
  const x = (i) => pad.l + (data.length <= 1 ? 0 : (i * (W - pad.l - pad.r)) / (data.length - 1));
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const every = Math.ceil(data.length / 8);

  const onMove = (e) => {
    const svg = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - svg.left) / svg.width) * W;
    const i = Math.max(0, Math.min(data.length - 1, Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (data.length - 1))));
    setHover(i);
    const d = data[i];
    tt.show(
      e,
      <>
        <div className="font-bold text-on-surface mb-1">{shortDay(d.day)}</div>
        {series.map((s) => (
          <TipRow key={s.key} color={s.color} label={s.label} value={format(d[s.key] || 0)} />
        ))}
      </>,
    );
  };

  return (
    <div ref={tt.ref} className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" onMouseMove={onMove} onMouseLeave={() => { setHover(null); tt.hide(); }} role="img">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill={INK2}>{fmtShort(t)}</text>
          </g>
        ))}
        {data.map((d, i) =>
          showX(i, data.length, every) ? (
            <text key={d.day} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill={INK2}>{shortDay(d.day)}</text>
          ) : null,
        )}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="rgba(255,255,255,0.25)" strokeDasharray="3 3" />}
        {series.map((s) => (
          <g key={s.key}>
            <path
              d={data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d[s.key] || 0)}`).join("")}
              fill="none"
              stroke={s.color}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {hover != null && <circle cx={x(hover)} cy={y(data[hover][s.key] || 0)} r="4.5" fill={s.color} stroke="#16151c" strokeWidth="2" />}
          </g>
        ))}
      </svg>
      {tt.node}
    </div>
  );
}

/** Barras verticales por día, apiladas. series: [{ key, label, color }] */
export function StackedBars({ data, series, height = 240, format = fmt, labelKey = "day", labelFmt = shortDay, width = 720 }) {
  const W = width;
  const H = height;
  const pad = { l: 44, r: 10, t: 14, b: 28 };
  const tt = useTooltip();
  const totals = data.map((d) => series.reduce((a, s) => a + (d[s.key] || 0), 0));
  const max = niceMax(Math.max(1, ...totals));
  const slot = (W - pad.l - pad.r) / data.length;
  const bw = Math.max(2, Math.min(28, slot * 0.7));
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const every = Math.ceil(data.length / 8);

  return (
    <div ref={tt.ref} className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" onMouseLeave={tt.hide} role="img">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill={INK2}>{fmtShort(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.l + slot * i + slot / 2;
          let acc = 0;
          const segs = series.map((s) => {
            const v = d[s.key] || 0;
            const top = y(acc + v);
            const bottom = y(acc);
            acc += v;
            return { s, v, top, h: bottom - top };
          });
          const visible = segs.filter((g) => g.h > 0);
          return (
            <g
              key={d[labelKey]}
              onMouseMove={(e) =>
                tt.show(
                  e,
                  <>
                    <div className="font-bold text-on-surface mb-1">{labelFmt(d[labelKey])}</div>
                    {series.map((s) => (
                      <TipRow key={s.key} color={s.color} label={s.label} value={format(d[s.key] || 0)} />
                    ))}
                    {series.length > 1 && <TipRow label="Total" value={format(totals[i])} />}
                  </>,
                )
              }
            >
              <rect x={cx - slot / 2} y={pad.t} width={slot} height={H - pad.t - pad.b} fill="transparent" />
              {visible.map((g, k) => {
                const isTop = k === visible.length - 1;
                const gap = k > 0 ? 2 : 0; // 2px de separación entre segmentos
                return isTop ? (
                  <path key={g.s.key} d={barPath(cx - bw / 2, g.top, bw, Math.max(0, g.h - gap))} fill={g.s.color} />
                ) : (
                  <rect key={g.s.key} x={cx - bw / 2} y={g.top} width={bw} height={Math.max(0, g.h - gap)} fill={g.s.color} />
                );
              })}
              {showX(i, data.length, every) && (
                <text x={cx} y={H - 8} textAnchor="middle" fontSize="11" fill={INK2}>{labelFmt(d[labelKey])}</text>
              )}
            </g>
          );
        })}
      </svg>
      {tt.node}
    </div>
  );
}

/** Barras horizontales (ranking). items: [{ label, value, sub, tip }] */
export function HBars({ items, color = SERIES[0], format = fmt, max: forcedMax }) {
  const tt = useTooltip();
  const max = forcedMax || Math.max(1, ...items.map((i) => i.value));
  return (
    <div ref={tt.ref} className="relative space-y-1.5" onMouseLeave={tt.hide}>
      {items.map((it) => (
        <div
          key={it.key ?? it.label}
          className="grid grid-cols-[minmax(6rem,9rem)_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-1 py-0.5 hover:bg-white/[0.04]"
          onMouseMove={(e) => it.tip && tt.show(e, it.tip)}
        >
          <span className="truncate text-sm text-on-surface" title={typeof it.label === "string" ? it.label : undefined}>{it.label}</span>
          <div className="h-3.5 rounded-r-[4px] bg-white/[0.04]">
            <div className="h-full rounded-r-[4px]" style={{ width: `${Math.max(1, (it.value / max) * 100)}%`, background: it.color || color }} />
          </div>
          <span className="text-xs tabular-nums text-on-surface-variant whitespace-nowrap">
            <b className="text-on-surface">{format(it.value)}</b>
            {it.sub ? <span className="ml-1">{it.sub}</span> : null}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Barra única segmentada (partes de un todo), con leyenda y porcentajes. */
export function SplitBar({ items }) {
  const tt = useTooltip();
  const total = items.reduce((a, i) => a + i.value, 0) || 1;
  return (
    <div ref={tt.ref} className="relative" onMouseLeave={tt.hide}>
      <div className="flex h-7 w-full gap-[2px] overflow-hidden rounded-[4px]">
        {items.map((it) =>
          it.value > 0 ? (
            <div
              key={it.label}
              style={{ width: `${(it.value / total) * 100}%`, background: it.color }}
              onMouseMove={(e) => tt.show(e, <TipRow color={it.color} label={it.label} value={`${fmt(it.value)} · ${Math.round((it.value / total) * 100)}%`} />)}
            />
          ) : null,
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
        {items.map((it) => (
          <div key={it.label} className="flex items-center gap-2 text-xs">
            <span className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: it.color }} />
            <span className="text-on-surface-variant truncate">{it.label}</span>
            <b className="ml-auto tabular-nums text-on-surface">{Math.round((it.value / total) * 100)}%</b>
          </div>
        ))}
      </div>
      {tt.node}
    </div>
  );
}

const DOWS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

/** Mapa de calor día de la semana × hora. cells: [{ dow (1-7), hour, plays, players }] */
export function Heatmap({ cells }) {
  const tt = useTooltip();
  const map = useMemo(() => {
    const m = new Map();
    for (const c of cells) m.set(`${c.dow}-${c.hour}`, c);
    return m;
  }, [cells]);
  const max = Math.max(1, ...cells.map((c) => c.plays));
  return (
    <div ref={tt.ref} className="relative overflow-x-auto" onMouseLeave={tt.hide}>
      <div className="min-w-[640px]">
        <div className="grid grid-cols-[2.5rem_repeat(24,minmax(0,1fr))] gap-[2px]">
          <span />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="text-center text-[10px] text-on-surface-variant">{h % 3 === 0 ? h : ""}</span>
          ))}
          {DOWS.map((name, di) => (
            <div key={name} className="contents">
              <span className="pr-1 text-right text-[11px] leading-6 text-on-surface-variant">{name}</span>
              {Array.from({ length: 24 }, (_, h) => {
                const c = map.get(`${di + 1}-${h}`);
                const v = c?.plays || 0;
                return (
                  <div
                    key={h}
                    className="h-6 rounded-[3px]"
                    style={{ background: v ? seqColor(Math.sqrt(v / max)) : "rgba(255,255,255,0.03)" }}
                    onMouseMove={(e) =>
                      tt.show(
                        e,
                        <>
                          <div className="font-bold text-on-surface mb-1">{name} {String(h).padStart(2, "0")}:00–{String(h).padStart(2, "0")}:59</div>
                          <TipRow label="Jugadas" value={fmt(v)} />
                          <TipRow label="Jugadores" value={fmt(c?.players || 0)} />
                        </>,
                      )
                    }
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-end gap-2 text-[11px] text-on-surface-variant">
          Menos
          {[0.05, 0.25, 0.5, 0.75, 1].map((t) => (
            <span key={t} className="inline-block h-3 w-5 rounded-[3px]" style={{ background: seqColor(Math.sqrt(t)) }} />
          ))}
          Más
        </div>
      </div>
      {tt.node}
    </div>
  );
}
