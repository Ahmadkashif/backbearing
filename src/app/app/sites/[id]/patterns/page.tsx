import type { Metadata } from "next";
import { month } from "@/engine/clock";
import { compass } from "@/engine/geo";
import { many } from "@/engine/say";
import { getLines, getSite, patterns } from "@/product/book";
import { found } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Patterns" };
const hour = (h: number) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;

function Rose({ winds }: { winds: number[] }) {
  const top = Math.max(1, ...winds), R = 100;
  return <svg viewBox="-150 -132 300 264" role="img" aria-label={`Smell events by where the wind came from: ${winds.map((n, i) => `${compass(i * 45)} ${n}`).join(", ")}`} className="rose">
    <circle r={R} className="ring" /><circle r={R / 2} className="ring" />
    {winds.map((n, i) => { const r = 12 + (R - 12) * Math.sqrt(n / top), a = (i * 45 - 19) * Math.PI / 180, b = (i * 45 + 19) * Math.PI / 180; return n > 0 && <path key={i} d={`M0 0L${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(r * Math.sin(b)).toFixed(1)} ${(-r * Math.cos(b)).toFixed(1)}z`} />; })}
    {winds.map((n, i) => { const a = (i * 45 * Math.PI) / 180; return <text key={i} x={117 * Math.sin(a)} y={-117 * Math.cos(a)} dy=".35em">{["N", "NE", "E", "SE", "S", "SW", "W", "NW"][i]} {n}</text>; })}
  </svg>;
}
export default async function Page({ params }: PageProps<"/app/sites/[id]/patterns">) {
  const ws = await pageWorkspace(), site = await params.then((p) => found(() => getSite(ws, p.id))), lines = getLines(ws, site.id), p = patterns(site, lines);
  if (!lines.length) return <><h1>Patterns</h1><p>Once there are reports, this page shows when they come and with which wind.</p></>;
  const topM = Math.max(1, ...p.months.map((m) => m.reports)), topH = Math.max(1, ...p.hours), topC = Math.max(1, ...p.causes.map((c) => c.events)), total = lines.reduce((n, l) => n + l.reports.length, 0);
  return (
    <>
      <h1>Patterns</h1>
      <p>{many(total, "report")} in {many(lines.length, "smell event")}, {p.open} not settled.</p>
      <div className="patterns">
        <section aria-labelledby="m"><h2 id="m">Reports by month</h2><ul className="plain columns">{p.months.map((m) => <li key={m.key}><b>{m.reports}</b><i style={{ height: `${(m.reports / topM) * 120}px` }} /><span><span aria-hidden="true">{month(+m.key.slice(5) - 1).slice(0, 3)}</span><span className="unseen">{month(+m.key.slice(5) - 1)} {m.key.slice(0, 4)}</span></span></li>)}</ul></section>
        <section aria-labelledby="h"><h2 id="h">Reports by hour of the day</h2><ul className="plain columns hours">{p.hours.map((n, h) => <li key={h} data-night={h < 6 || h >= 20 || undefined}><i style={{ height: `${(n / topH) * 120}px` }} /><span><span aria-hidden="true">{h % 6 ? "" : hour(h)}</span><span className="unseen">{hour(h)}: {n}</span></span></li>)}</ul></section>
        <section aria-labelledby="w"><h2 id="w">Where the wind came from</h2><Rose winds={p.winds} />{p.calm + p.noWind > 0 && <p className="small">Not drawn: {p.calm} with still air, {p.noWind} with no wind on record.</p>}</section>
        <section aria-labelledby="c"><h2 id="c">What your people settled on</h2>{p.causes.length ? <><ul className="plain bars">{p.causes.map((c) => <li key={c.name}><span>{c.name}</span><b>{c.events}</b><i style={{ width: `${(c.events / topC) * 100}%` }} /></li>)}</ul>
          {p.judged > 0 && <p>The wind had put one area clearly first in {p.judged} of these. Your people settled on that same area {p.agreed} {p.agreed === 1 ? "time" : "times"}. That is a check on the map, not proof that either is right.</p>}</> : <p>Nothing is settled yet.</p>}</section>
      </div>
    </>
  );
}
