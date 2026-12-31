import type { CSSProperties, ReactNode } from "react";
import { FOOT, MILE } from "@/engine/geo";
import type { Point } from "@/engine/trace";

export type Way = (Point & { wide: number })[];
export type Mark = Point & { id: string; mark: string; name: string; width?: number; dim?: boolean; best?: boolean };
/** Map units: 640 wide, north up, the middle of the site at the middle unless `at` moves it. */
export const W = 640;
export const frame = (half: number, tall = 0.75, at: Point = { x: 0, y: 0 }) => { const k = W / 2 / half, H = W * tall; return { k, H, X: (x: number) => W / 2 + (x - at.x) * k, Y: (y: number) => H / 2 - (y - at.y) * k, back: (px: number, py: number): Point => ({ x: (px - W / 2) / k + at.x, y: (H / 2 - py) / k + at.y }) }; };
/** Half the width a map needs so that all of these fit, for its shape. */
export const halfFor = (points: Point[], reach: number, tall = 0.75) => Math.max(reach * 1.08 / Math.min(1, tall), ...points.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y) / tall) * 1.1), 200);

/** Steps small enough that the circles make one even shape, however fast the wind. */
const smooth = (w: Way): Way => { const out: Way = [w[0]!]; for (let i = 1; i < w.length; i++) { const a = out.at(-1)!, b = w[i]!, d = Math.hypot(b.x - a.x, b.y - a.y), room = Math.max(12, a.wide * 0.3); if (d < room && i < w.length - 1) continue; const n = Math.ceil(d / room); for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n, wide: a.wide + ((b.wide - a.wide) * k) / n }); } return out; };
const letters = (n: number) => (n < 26 ? String.fromCharCode(65 + n) : `A${String.fromCharCode(65 + n - 26)}`);
export const lettered = <T extends { id: string }>(rows: T[]) => new Map(rows.map((r, i) => [r.id, letters(i)]));

/** The wind as it is on the map: an arrow the way the air goes. */
export function Arrow({ from, x, y, size = 46 }: { from: number; x: number; y: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${from})`} className="arrow"><path d={`M0 ${-size / 2}V${size / 2 - 9}`} /><path d={`M${-size / 5} ${size / 2 - 14}L0 ${size / 2}L${size / 5} ${size / 2 - 14}z`} data-head="" /></g>;
}

export function SmellMap({ reach, half, areas, reports, ways = [], wind, tall = 0.75, label, children, onPick, className, low }: {
  reach: number; half: number; areas: Mark[]; reports: Mark[]; ways?: Way[]; wind?: { from: number; text: string } | null; tall?: number; label: string; children?: ReactNode; onPick?: (p: Point) => void; className?: string; /** Puts the wind at the bottom */ low?: boolean;
}) {
  const f = frame(half, tall), rings = [0.25, 0.5, 1, 2, 5, 10].map((m) => m * MILE).filter((m) => m > half / 5 && m < half * 1.5), bar = [100, 200, 500, 1000, 2000, 5000, 10000, 20000].map((n) => n * FOOT).findLast((m) => m * f.k < 150) ?? 100 * FOOT, feet = bar / FOOT;
  return (
    <svg viewBox={`0 0 ${W} ${f.H}`} className={`smell-map ${className ?? ""}`} role={onPick || !label ? undefined : "img"} aria-label={onPick || !label ? undefined : label} aria-hidden={onPick || !label ? true : undefined}
      onClick={onPick && ((e) => { const b = e.currentTarget.getBoundingClientRect(); onPick(f.back(((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * f.H)); })}>
      <rect width={W} height={f.H} className="land" />
      {rings.map((r) => <circle key={r} cx={f.X(0)} cy={f.Y(0)} r={r * f.k} className="ring" />)}
      <circle cx={f.X(0)} cy={f.Y(0)} r={reach * f.k} className="site-ground" />
      {children}
      {/* One flat shape for each report. Where several lie on top of each other the color deepens. */}
      {ways.map((w, i) => <g key={i} className="way"><path d={smooth(w).map((p) => { const r = Math.max(3, p.wide * f.k).toFixed(1), d = (+r * 2).toFixed(1); return `M${(f.X(p.x) - +r).toFixed(1)} ${f.Y(p.y).toFixed(1)}a${r} ${r} 0 1 0 ${d} 0a${r} ${r} 0 1 0 -${d} 0z`; }).join("")} /></g>)}
      {ways.map((w, i) => <polyline key={i} className="way-middle" points={w.map((p) => `${f.X(p.x).toFixed(1)},${f.Y(p.y).toFixed(1)}`).join(" ")} />)}
      {areas.map((a) => { const r = Math.max(13, ((a.width ?? 0) / 2) * f.k); return <g key={a.id} className="area" data-dim={a.dim || undefined} data-best={a.best || undefined}><circle cx={f.X(a.x)} cy={f.Y(a.y)} r={r} style={{ "--r": `${r}px` } as CSSProperties} /><text x={f.X(a.x)} y={f.Y(a.y)} dy=".35em">{a.mark}</text><title>{a.name}</title></g>; })}
      {reports.map((r) => <g key={r.id} className="pin" data-dim={r.dim || undefined} transform={`translate(${f.X(r.x).toFixed(1)} ${f.Y(r.y).toFixed(1)})`}><g className="pin-in"><path d="M0 0c-3-9-12-13-12-23a12 12 0 0 1 24 0c0 10-9 14-12 23z" /><text y="-22" dy=".35em">{r.mark}</text></g><title>{r.name}</title></g>)}
      <g className="scale" transform={`translate(16 ${f.H - 16})`}><path d={`M0 -7V0H${(bar * f.k).toFixed(1)}V-7`} /><text x={bar * f.k + 8} y="0">{feet >= 5000 ? `${+(bar / MILE).toFixed(1)} miles` : `${feet.toLocaleString("en-US")} feet`}</text></g>
      <text className="north" x={W - 16} y={f.H - 14}>North is up</text>
      {wind && <g transform={low ? `translate(0 ${f.H - 108})` : undefined}><Arrow from={wind.from} x={38} y={40} /><text className="wind-text" x="70" y="46">{wind.text}</text></g>}
    </svg>
  );
}
