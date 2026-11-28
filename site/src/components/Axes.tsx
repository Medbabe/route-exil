import * as d3 from "d3";
type X = d3.ScaleLinear<number, number> | d3.ScaleTime<number, number>;
export const AxisBottom = ({ xScale, pixelsPerTick = 70, format, ticks: given }: { xScale: X; pixelsPerTick?: number; format?: (v: any) => string; ticks?: (number | Date)[] }) => {
  const [a, b] = xScale.range();
  const ticks = given ?? (xScale as d3.ScaleLinear<number, number>).ticks(Math.max(2, Math.floor((b - a) / pixelsPerTick)));
  return (<>
    <line x1={a} x2={b} stroke="var(--axis)" />
    {ticks.map((t, i) => (<g key={i} transform={`translate(${xScale(t as any)},0)`}>
      <line y2={5} stroke="var(--axis)" /><text y={19} textAnchor="middle" className="tick">{format ? format(t) : String(t)}</text></g>))}
  </>);
};
export const AxisLeft = ({ yScale, pixelsPerTick = 45, format, width }: { yScale: d3.ScaleLinear<number, number>; pixelsPerTick?: number; format?: (v: number) => string; width: number }) => {
  const [h, t0] = yScale.range();
  const ticks = yScale.ticks(Math.max(2, Math.floor(Math.abs(h - t0) / pixelsPerTick)));
  return (<>{ticks.map((t) => (<g key={t} transform={`translate(0,${yScale(t)})`}>
    <line x2={width} stroke="var(--grid)" /><text x={-8} dy="0.32em" textAnchor="end" className="tick">{format ? format(t) : t}</text></g>))}</>);
};
