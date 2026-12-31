import { local, sayDay, sayTime } from "@/engine/clock";
import { compass, mph } from "@/engine/geo";
import { meanWind } from "@/engine/join";
import type { Wind } from "@/engine/trace";
const HOUR = 3_600_000;
/** One arrow for each hour, pointing where the air went, longer for more wind. A table says the same for those who can't see it. */
export function WindDays({ wind, zone, from, to, marks = [] }: { wind: Wind[]; zone: string; from?: number; to?: number; /** Times to point out */ marks?: number[] }) {
  const a = Math.floor((from ?? wind[0]!.t) / HOUR) * HOUR, b = to ?? wind.at(-1)!.t, hours: { t: number; w: ReturnType<typeof meanWind> }[] = [];
  for (let t = a; t <= b; t += HOUR) hours.push({ t, w: meanWind(wind, t, t + HOUR) });
  const top = Math.max(3, ...hours.map((h) => h.w?.speed ?? 0));
  return <div className="wind-days" tabIndex={0} role="region" aria-label="Wind by the hour"><ol className="plain">{hours.map(({ t, w }) => { const l = local(t, zone), s = w ? 10 + 24 * (w.speed / top) : 0; return <li key={t} data-mark={marks.some((m) => m >= t && m < t + HOUR) || undefined}>{(t === a || l.slice(11, 13) === "00") && <b>{sayDay(l).replace(/, \d+$/, "")}</b>}
    <svg viewBox="-20 -20 40 40" aria-hidden="true">{w ? <g transform={`rotate(${w.from.toFixed(0)})`}><path d={`M0 ${-s / 2}V${s / 2 - 4}`} /><path data-head="" d={`M-4.5 ${s / 2 - 7}L0 ${s / 2}L4.5 ${s / 2 - 7}z`} /></g> : <path d="M-4 0h8" />}</svg>
    <span className="unseen">{sayTime(l)}: {w ? `${mph(w.speed)} mph from the ${compass(w.from)}` : "no reading"}</span><small aria-hidden="true">{+l.slice(11, 13) % 6 === 0 || hours.length < 14 ? sayTime(l).replace(":00", "") : ""}</small></li>; })}</ol></div>;
}
