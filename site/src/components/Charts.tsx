import { useMemo, useState } from "react";
import * as d3 from "d3";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import { motion, useReducedMotion } from "motion/react";
import { AxisBottom, AxisLeft } from "./Axes";
import { responsive } from "./Responsive";
import { Tip } from "./Tooltip";
import { Data, Ev, Pt } from "../lib/data";
import { fmtMois, fr, fr1 } from "../lib/format";
import { STATIC } from "../lib/env";

const M = { top: 18, right: 24, bottom: 34, left: 48 };
const ACCENT = "var(--accent)";
const GREYLINE = "var(--grey-line)";
const yearTicks = (x: d3.ScaleTime<number, number>) => x.ticks(d3.timeYear.every(1)!);
const yr = (d: Date) => String(d.getFullYear());
/** Rangée de la tooltip : trait de la couleur de la série, valeur en gras, nom en secondaire. */
const Row = ({ color, value, label, dash }: { color: string; value: string; label: string; dash?: boolean }) => (
  <div className="tip-row"><svg width="14" height="8"><line x1="0" x2="14" y1="4" y2="4" stroke={color} strokeWidth="2.5" strokeDasharray={dash ? "3 2" : undefined} /></svg><b>{value}</b><span>{label}</span></div>);

/* ---------- V1 : chiffre clé ---------- */
export const V1 = ({ data }: { data: Data }) => {
  const fy = (a: string, b: string) => d3.sum(data.mensuel.filter((d) => d.date >= new Date(a) && d.date < new Date(b)), (d) => d.v);
  const f22 = fy("2021-10-01", "2022-10-01"), f23 = fy("2022-10-01", "2023-10-01");
  return (<div className="hero"><div className="hero-n" aria-label={`${fr(f23)} interpellations`}>{fr(f23)}</div>
    <div className="hero-s">Mauritaniens interpellés à la frontière américaine sur l'exercice 2023,<br /><b>{fr(f23 / f22)} fois</b> plus que l'année précédente ({fr(f22)}).</div></div>);
};

/* ---------- V2 : carte de la route ---------- */
const land = feature(world as any, (world as any).objects.land) as any;
type Stop = { n: string; c: [number, number]; dx?: number; dy?: number; anchor?: "start" | "end" | "middle" };
const STOPS: Stop[] = [
  { n: "Nouakchott", c: [-15.98, 18.08], dy: 20 }, { n: "Istanbul", c: [28.98, 41.01], dy: -11 },
  { n: "Managua", c: [-86.25, 12.13], dx: 10, dy: 18, anchor: "start" },
  { n: "Mexique (transit)", c: [-99.13, 19.43], dx: -10, dy: 4, anchor: "end" },
  { n: "Frontière É.-U.", c: [-100.5, 28.7], dx: -10, dy: -4, anchor: "end" }];
const R = 6371;
export const legs = STOPS.slice(1).map((s, i) => ({ from: STOPS[i].n, to: s.n, km: d3.geoDistance(STOPS[i].c, s.c) * R }));
const RouteMap_ = ({ width, height, progress }: { width: number; height: number; progress: number }) => {
  const reduce = useReducedMotion();
  const proj = useMemo(() => d3.geoEqualEarth().fitExtent([[150, 50], [width - 70, height - 50]], { type: "MultiPoint", coordinates: STOPS.map((s) => s.c) } as any), [width, height]);
  const path = d3.geoPath(proj);
  const arcs = STOPS.slice(1).map((s, i) => path({ type: "LineString", coordinates: [STOPS[i].c, s.c] } as any)!);
  return (<svg width={width} height={height} role="img" aria-label="Carte schématique de la route : Nouakchott, Istanbul, Managua, Mexique, frontière américaine">
    <rect width={width} height={height} fill="var(--sea)" />
    <path d={path(land)!} fill="var(--land)" />
    {arcs.map((d, i) => { const p = Math.max(0, Math.min(1, progress * arcs.length - i));
      return (<g key={i}><path d={d} fill="none" stroke={ACCENT} strokeWidth={2.5} strokeLinecap="round" opacity={0.15} strokeDasharray="1 5" />
        <motion.path d={d} fill="none" stroke={ACCENT} strokeWidth={2.5} strokeLinecap="round" initial={false} animate={{ pathLength: p }} transition={{ duration: reduce ? 0 : 0.8 }} /></g>); })}
    {STOPS.map((s, i) => { const [x, y] = proj(s.c)!; const on = progress * arcs.length >= i - 0.01;
      return (<g key={s.n} opacity={on ? 1 : 0.3} style={{ transition: "opacity .4s" }}>
        <circle cx={x} cy={y} r={5} fill={ACCENT} stroke="var(--surface)" strokeWidth={2} />
        <text x={x + (s.dx ?? 0)} y={y + (s.dy ?? -11)} textAnchor={s.anchor ?? "middle"} className="lbl halo">{s.n}</text></g>); })}
  </svg>);
};
export const RouteMap = responsive(RouteMap_ as any, 420) as (p: { progress: number }) => React.JSX.Element;

/* ---------- V3 : courbe mensuelle annotée, qui se construit mois par mois ---------- */
const Curve_ = ({ width, height, data, upTo }: { width: number; height: number; data: Pt[]; upTo: number }) => {
  const [hover, setHover] = useState<number | null>(null);
  const w = width - M.left - M.right, h = height - M.top - M.bottom;
  const x = d3.scaleTime().domain(d3.extent(data, (d) => d.date) as [Date, Date]).range([0, w]);
  const y = d3.scaleLinear().domain([0, 3000]).range([h, 0]);
  const n = Math.max(2, Math.round(upTo * data.length)); const shown = data.slice(0, n);
  const head = shown[shown.length - 1];
  const line = d3.line<Pt>().x((d) => x(d.date)).y((d) => y(d.v)).curve(d3.curveMonotoneX);
  const bis = d3.bisector((d: Pt) => d.date).center;
  const pk = data.reduce((a, b) => (b.v > a.v ? b : a));
  const idx = (d: Date) => data.findIndex((p) => +p.date === +d);
  const mars = data.find((d) => d.date.getFullYear() === 2023 && d.date.getMonth() === 2)!;
  const hi = hover ?? (upTo < 1 ? n - 1 : null);
  return (<div style={{ position: "relative" }}><svg width={width} height={height} role="img" aria-label="Courbe mensuelle des interpellations de Mauritaniens, 2019-2024, pic de 2 700 en mai et juin 2023">
    <g transform={`translate(${M.left},${M.top})`}>
      <AxisLeft yScale={y} width={w} format={fr} />
      <g transform={`translate(0,${h})`}><AxisBottom xScale={x} ticks={yearTicks(x)} format={yr} /></g>
      <path d={d3.area<Pt>().x((d) => x(d.date)).y0(h).y1((d) => y(d.v)).curve(d3.curveMonotoneX)(shown)!} fill={ACCENT} opacity={0.12} />
      <path d={line(shown)!} fill="none" stroke={ACCENT} strokeWidth={2.5} strokeLinejoin="round" />
      {idx(mars.date) < n && <g><line x1={x(mars.date)} x2={x(mars.date)} y1={y(mars.v) - 4} y2={y(mars.v) - 50} stroke="var(--ink2)" strokeDasharray="2 2" />
        <text x={x(mars.date) - 6} y={y(mars.v) - 54} textAnchor="end" className="lbl halo">Mars 2023 : de 360 à 1 500 en un mois</text></g>}
      {idx(pk.date) < n && <g><circle cx={x(pk.date)} cy={y(pk.v)} r={4.5} fill={ACCENT} stroke="var(--surface)" strokeWidth={2} />
        <text x={x(pk.date) + 8} y={y(pk.v) - 12} textAnchor="middle" className="lbl halo">Pic : {fr(pk.v)} par mois (mai et juin 2023)</text></g>}
      {upTo < 1 && <g><circle cx={x(head.date)} cy={y(head.v)} r={5} fill={ACCENT} stroke="var(--surface)" strokeWidth={2} /></g>}
      <rect width={w} height={h} fill="transparent" tabIndex={0} aria-label="Survol : valeur par mois"
        onPointerMove={(e) => { const r = (e.currentTarget as SVGRectElement).getBoundingClientRect(); setHover(Math.min(bis(data, x.invert(e.clientX - r.left)), n - 1)); }}
        onPointerLeave={() => setHover(null)}
        onKeyDown={(e) => { if (e.key === "ArrowRight") setHover(Math.min((hover ?? 0) + 1, n - 1)); if (e.key === "ArrowLeft") setHover(Math.max((hover ?? 1) - 1, 0)); }} onBlur={() => setHover(null)} />
      {hi !== null && <g pointerEvents="none"><line x1={x(data[hi].date)} x2={x(data[hi].date)} y2={h} stroke="var(--axis)" />
        <circle cx={x(data[hi].date)} cy={y(data[hi].v)} r={5} fill={ACCENT} stroke="var(--surface)" strokeWidth={2} /></g>}
    </g></svg>
    {hi !== null && <Tip x={M.left + x(data[hi].date)} y={M.top + y(data[hi].v) - 10}><Row color={ACCENT} value={fr(data[hi].v)} label="interpellations" /><span className="tip-sub">{fmtMois(data[hi].date)}</span></Tip>}
  </div>);
};
export const Curve = responsive(Curve_ as any, 380) as (p: { data: Pt[]; upTo: number }) => React.JSX.Element;

export const Events = ({ ev }: { ev: Ev[] }) => (<ul className="events">{ev.map((e, i) => (<li key={i}><span>{fmtMois(e.date)}</span> {e.evenement} <em>— {e.source}</em></li>))}</ul>);

/* ---------- V4 : petits multiples + sélecteur de comparaison ---------- */
const Small_ = ({ width, height, pays, serie, max }: { width: number; height: number; pays: string; serie: Pt[]; max: number }) => {
  const [hover, setHover] = useState<number | null>(null);
  const m = { top: 24, right: 6, bottom: 6, left: 6 }; const w = width - m.left - m.right, h = height - m.top - m.bottom;
  const x = d3.scaleTime().domain(d3.extent(serie, (d) => d.date) as [Date, Date]).range([0, w]);
  const y = d3.scaleLinear().domain([0, max]).range([h, 0]);
  const mr = pays === "Mauritanie"; const pk = serie.reduce((a, b) => (b.v > a.v ? b : a));
  const bis = d3.bisector((d: Pt) => d.date).center;
  return (<div style={{ position: "relative" }}><svg width={width} height={height} role="img" aria-label={`${pays} : pic de ${fr1(pk.v)} interpellations pour 100 000 habitants en ${fmtMois(pk.date)}`}>
    <text x={m.left} y={14} className="lbl" fill={mr ? ACCENT : undefined} fontWeight={mr ? 700 : 500}>{pays}</text>
    <text x={width - m.right} y={14} textAnchor="end" className="tick">pic {fr1(pk.v)}</text>
    <g transform={`translate(${m.left},${m.top})`}><line x2={w} y1={h} y2={h} stroke="var(--axis)" />
      <path d={d3.line<Pt>().x((d) => x(d.date)).y((d) => y(d.v))(serie)!} fill="none" stroke={mr ? ACCENT : GREYLINE} strokeWidth={mr ? 2.5 : 1.8} />
      {hover !== null && <g pointerEvents="none"><line x1={x(serie[hover].date)} x2={x(serie[hover].date)} y2={h} stroke="var(--axis)" /><circle cx={x(serie[hover].date)} cy={y(serie[hover].v)} r={4} fill={mr ? ACCENT : GREYLINE} stroke="var(--surface)" strokeWidth={2} /></g>}
      <rect width={w} height={h} fill="transparent" onPointerMove={(e) => { const r = (e.currentTarget as SVGRectElement).getBoundingClientRect(); setHover(bis(serie, x.invert(e.clientX - r.left))); }} onPointerLeave={() => setHover(null)} /></g></svg>
    {hover !== null && <Tip x={m.left + x(serie[hover].date)} y={m.top + y(serie[hover].v) - 6}><Row color={mr ? ACCENT : GREYLINE} value={fr1(serie[hover].v)} label="pour 100 000 hab." /><span className="tip-sub">{fmtMois(serie[hover].date)}</span></Tip>}</div>);
};
const SmallR = responsive(Small_ as any, 120) as (p: any) => React.JSX.Element;

/** Mauritanie contre un pays choisi, sur un seul axe. */
const Compare_ = ({ width, height, mr, other, name }: { width: number; height: number; mr: Pt[]; other: Pt[]; name: string }) => {
  const [hover, setHover] = useState<number | null>(null);
  const w = width - M.left - M.right, h = height - M.top - M.bottom;
  const x = d3.scaleTime().domain(d3.extent(mr, (d) => d.date) as [Date, Date]).range([0, w]);
  const y = d3.scaleLinear().domain([0, d3.max([...mr, ...other], (d) => d.v)! * 1.08]).range([h, 0]);
  const L = d3.line<Pt>().x((d) => x(d.date)).y((d) => y(d.v));
  const bis = d3.bisector((d: Pt) => d.date).center; const pkM = mr.reduce((a, b) => (b.v > a.v ? b : a)); const pkO = other.reduce((a, b) => (b.v > a.v ? b : a));
  return (<div style={{ position: "relative" }}><svg width={width} height={height} role="img" aria-label={`Mauritanie contre ${name}, interpellations pour 100 000 habitants`}>
    <g transform={`translate(${M.left},${M.top})`}>
      <AxisLeft yScale={y} width={w} format={fr} /><g transform={`translate(0,${h})`}><AxisBottom xScale={x} ticks={yearTicks(x)} format={yr} /></g>
      <path d={L(other)!} fill="none" stroke={GREYLINE} strokeWidth={2.2} /><path d={L(mr)!} fill="none" stroke={ACCENT} strokeWidth={2.5} />
      <text x={x(pkM.date) + 8} y={y(pkM.v) + 4} className="lbl halo" fill={ACCENT} fontWeight={700}>Mauritanie {fr1(pkM.v)}</text>
      <text x={x(pkO.date) + 8} y={Math.min(h - 6, y(pkO.v) - 6)} className="lbl halo">{name} {fr1(pkO.v)}</text>
      {hover !== null && <g pointerEvents="none"><line x1={x(mr[hover].date)} x2={x(mr[hover].date)} y2={h} stroke="var(--axis)" />
        <circle cx={x(mr[hover].date)} cy={y(mr[hover].v)} r={4.5} fill={ACCENT} stroke="var(--surface)" strokeWidth={2} /><circle cx={x(other[hover].date)} cy={y(other[hover].v)} r={4.5} fill={GREYLINE} stroke="var(--surface)" strokeWidth={2} /></g>}
      <rect width={w} height={h} fill="transparent" onPointerMove={(e) => { const r = (e.currentTarget as SVGRectElement).getBoundingClientRect(); setHover(bis(mr, x.invert(e.clientX - r.left))); }} onPointerLeave={() => setHover(null)} /></g></svg>
    {hover !== null && <Tip x={M.left + x(mr[hover].date)} y={M.top + y(Math.max(mr[hover].v, other[hover].v)) - 10}>
      <Row color={ACCENT} value={fr1(mr[hover].v)} label="Mauritanie" /><Row color={GREYLINE} value={fr1(other[hover].v)} label={name} /><span className="tip-sub">{fmtMois(mr[hover].date)} · pour 100 000 hab.</span></Tip>}</div>);
};
const CompareR = responsive(Compare_ as any, 300) as (p: any) => React.JSX.Element;

export const V4 = ({ data }: { data: Data }) => {
  const names = [...data.parPays.keys()].sort((a, b) => (b === "Mauritanie" ? 1 : 0) - (a === "Mauritanie" ? 1 : 0));
  const autres = names.filter((n) => n !== "Mauritanie"); const [sel, setSel] = useState(autres.includes("Sénégal") ? "Sénégal" : autres[0]);
  const max = d3.max([...data.parPays.values()].flat(), (d) => d.v)!; const ser = (n: string) => data.parPays.get(n)!.map((d) => ({ date: d.date, v: d.v }));
  return (<>
    <div className="grid">{names.map((n) => <SmallR key={n} pays={n} max={max} serie={ser(n)} />)}</div>
    <div className="controls" role="group" aria-label="Comparer la Mauritanie à un pays"><span>Comparer la Mauritanie à :</span>
      {autres.map((n) => <button key={n} aria-pressed={sel === n} className={sel === n ? "chip on" : "chip"} onClick={() => setSel(n)}>{n}</button>)}</div>
    <CompareR mr={ser("Mauritanie")} other={ser(sel)} name={sel} />
  </>);
};

/* ---------- V5 : causes (un axe par panneau), vague en fond ---------- */
const Causes_ = ({ width, height, data, field, label, fmt }: any) => {
  const [hover, setHover] = useState<number | null>(null);
  const w = width - M.left - M.right, h = height - M.top - M.bottom;
  const rows = data.causes as { annee: number; chomage: number; pib: number }[];
  const x = d3.scaleLinear().domain([2010, 2024]).range([0, w]);
  const vals = rows.map((r) => r[field as "chomage" | "pib"]);
  const y = d3.scaleLinear().domain([d3.min(vals)! * 0.9, d3.max(vals)! * 1.05]).range([h, 0]);
  return (<div style={{ position: "relative" }}><svg width={width} height={height} role="img" aria-label={label}><g transform={`translate(${M.left},${M.top})`}>
    <rect x={x(2022.5)} width={x(2023.5) - x(2022.5)} height={h} fill="var(--grey)" opacity={0.3} />
    <text x={x(2022.5) - 4} y={10} textAnchor="end" className="tick">vague 2023</text>
    <AxisLeft yScale={y} width={w} format={fmt} />
    <g transform={`translate(0,${h})`}><AxisBottom xScale={x} ticks={d3.range(2010, 2025, 2)} format={(d: number) => String(d)} /></g>
    <path d={d3.line<number>().x((_, i) => x(rows[i].annee)).y((v) => y(v))(vals)!} fill="none" stroke={ACCENT} strokeWidth={2.5} />
    <text x={4} y={-4} className="lbl">{label}</text>
    {hover !== null && <g pointerEvents="none"><line x1={x(rows[hover].annee)} x2={x(rows[hover].annee)} y2={h} stroke="var(--axis)" /><circle cx={x(rows[hover].annee)} cy={y(vals[hover])} r={4.5} fill={ACCENT} stroke="var(--surface)" strokeWidth={2} /></g>}
    <rect width={w} height={h} fill="transparent" onPointerMove={(e) => { const r = (e.currentTarget as SVGRectElement).getBoundingClientRect(); setHover(Math.max(0, Math.min(rows.length - 1, Math.round(x.invert(e.clientX - r.left) - 2010)))); }} onPointerLeave={() => setHover(null)} /></g></svg>
    {hover !== null && <Tip x={M.left + x(rows[hover].annee)} y={M.top + y(vals[hover]) - 10}><Row color={ACCENT} value={fmt(vals[hover])} label={String(rows[hover].annee)} /></Tip>}</div>);
};
const CausesR = responsive(Causes_ as any, 250) as (p: any) => React.JSX.Element;
export const V5 = ({ data }: { data: Data }) => (<><CausesR data={data} field="chomage" label="Chômage des jeunes (%)" fmt={(v: number) => `${fr1(v)} %`} />
  <CausesR data={data} field="pib" label="PIB par habitant (US$)" fmt={fr} /></>);

/* ---------- V6 : Google Trends vs départs (indices 0-100, même base) ---------- */
const Trends_ = ({ width, height, data }: { width: number; height: number; data: Data }) => {
  const [hover, setHover] = useState<number | null>(null);
  const w = width - M.left - M.right, h = height - M.top - M.bottom;
  const dep = data.mensuel.filter((d) => d.date >= new Date("2021-01-01")); const mx = d3.max(dep, (d) => d.v)!;
  const depN = dep.map((d) => ({ date: d.date, v: (d.v / mx) * 100 }));
  const x = d3.scaleTime().domain(d3.extent(data.trends, (d) => d.date) as [Date, Date]).range([0, w]);
  const y = d3.scaleLinear().domain([0, 100]).range([h, 0]);
  const L = (s: Pt[]) => d3.line<Pt>().x((d) => x(d.date)).y((d) => y(d.v))(s)!;
  const bis = d3.bisector((d: Pt) => d.date).center;
  return (<div style={{ position: "relative" }}><svg width={width} height={height} role="img" aria-label="Recherches Google Nicaragua et interpellations, données provisoires"><g transform={`translate(${M.left},${M.top})`}>
    <AxisLeft yScale={y} width={w} />
    <g transform={`translate(0,${h})`}><AxisBottom xScale={x} ticks={yearTicks(x)} format={yr} /></g>
    <path d={L(data.trends)} fill="none" stroke={GREYLINE} strokeWidth={2} strokeDasharray="5 3" />
    <path d={L(depN)} fill="none" stroke={ACCENT} strokeWidth={2.5} />
    <text x={x(new Date("2023-08-01"))} y={y(97)} className="lbl halo" fill={ACCENT} fontWeight={700}>Interpellations</text>
    <text x={x(new Date("2022-09-01"))} y={y(70)} textAnchor="end" className="lbl halo">Recherches « Nicaragua » (provisoire)</text>
    {hover !== null && <g pointerEvents="none"><line x1={x(depN[hover].date)} x2={x(depN[hover].date)} y2={h} stroke="var(--axis)" /></g>}
    <rect width={w} height={h} fill="transparent" onPointerMove={(e) => { const r = (e.currentTarget as SVGRectElement).getBoundingClientRect(); setHover(Math.min(bis(depN, x.invert(e.clientX - r.left)), data.trends.length - 1)); }} onPointerLeave={() => setHover(null)} /></g></svg>
    {hover !== null && <Tip x={M.left + x(depN[hover].date)} y={M.top + 10}><Row color={ACCENT} value={fr(depN[hover].v)} label="interpellations (indice)" /><Row color={GREYLINE} dash value={fr(data.trends[hover]?.v ?? 0)} label="recherches (indice)" /><span className="tip-sub">{fmtMois(depN[hover].date)}</span></Tip>}</div>);
};
export const V6 = responsive(Trends_ as any, 340) as (p: { data: Data }) => React.JSX.Element;

/* ---------- V7 : diaspora ---------- */
const Dia_ = ({ width, height, data }: { width: number; height: number; data: Data }) => {
  const reduce = useReducedMotion(); const [hov, setHov] = useState<string | null>(null);
  const rows = [...data.diaspora].sort((a, b) => b.n - a.n); const l = Math.min(230, width * 0.42);
  const x = d3.scaleLinear().domain([0, d3.max(rows, (d) => d.n)!]).range([0, width - l - 60]);
  const y = d3.scaleBand(rows.map((r) => r.pays), [0, height]).padding(0.25);
  return (<svg width={width} height={height} role="img" aria-label="Mauritaniens à l'étranger par pays de destination, 2024">{rows.map((r) => { const us = r.pays.startsWith("États-Unis"); const on = hov === r.pays;
    return (<g key={r.pays} transform={`translate(0,${y(r.pays)})`} tabIndex={0} aria-label={`${r.pays} : ${fr(r.n)}`} onPointerEnter={() => setHov(r.pays)} onPointerLeave={() => setHov(null)} onFocus={() => setHov(r.pays)} onBlur={() => setHov(null)} style={{ outline: "none" }}>
      <rect x={0} width={width} height={y.bandwidth() + 6} y={-3} fill="transparent" />
      <text x={l - 8} y={y.bandwidth() / 2} dy="0.32em" textAnchor="end" className="lbl" fontWeight={us || on ? 700 : 400}>{r.pays}</text>
      <motion.rect x={l} height={y.bandwidth()} rx={3} fill={us ? ACCENT : "var(--grey)"} stroke={on ? "var(--ink)" : "none"} strokeWidth={on ? 1.5 : 0} initial={{ width: reduce || STATIC ? x(r.n) : 0 }} animate={{ width: x(r.n) }} transition={{ type: "spring", stiffness: 90, damping: 18 }} />
      <text x={l + x(r.n) + 6} y={y.bandwidth() / 2} dy="0.32em" className="tick" fontWeight={on ? 700 : 400}>{fr(r.n)}</text>
      {on && <title>{us ? "Flux d'interpellations 2023-2024, pas un stock" : `Stock de Mauritaniens en 2024 : ${fr(r.n)}`}</title>}</g>); })}</svg>);
};
export const V7 = responsive(Dia_ as any, 340) as (p: { data: Data }) => React.JSX.Element;

/* ---------- Vue tableau : toute valeur est atteignable sans survol ---------- */
export const DataTable = ({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) => (
  <details className="table-view"><summary>Voir les données ({caption})</summary>
    <div className="table-scroll"><table><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{typeof c === "number" ? fr1(c) : c}</td>)}</tr>)}</tbody></table></div></details>);
