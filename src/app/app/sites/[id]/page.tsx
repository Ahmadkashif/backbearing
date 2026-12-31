import type { Metadata } from "next";
import Link from "next/link";
import { SmellMap } from "@/client/map";
import { headline, many } from "@/engine/say";
import { getAreas, getLines, getSite, type Line, windSpan } from "@/product/book";
import { type Cause, causes } from "@/product/model";
import { found, picture, span } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Smell events" };
const SHOW = 40;

export default async function Page({ params, searchParams }: PageProps<"/app/sites/[id]">) {
  const ws = await pageWorkspace(), site = await params.then((p) => found(() => getSite(ws, p.id))), { cause, more } = await searchParams, areas = getAreas(ws, site.id), lines = getLines(ws, site.id), wind = windSpan(ws, site.id), root = `/app/sites/${site.id}`;
  const open = lines.filter((l) => l.event.cause === "open"), done = lines.filter((l) => l.event.cause !== "open" && (!cause || l.event.cause === cause)), limit = Math.min(5000, Number(more) || SHOW);
  const steps = [["/areas", "Mark your areas on the map", areas.length > 0], ["/wind", "Bring in the wind from your station", wind.n > 0], ["/report", "Write down a smell report", lines.length > 0]] as const;
  const name = (l: Line) => (id: string) => l.read.areas.find((a) => a.id === id)?.name ?? "An area";
  return (
    <>
      <h1>{open.length ? `${many(open.length, "smell event")} to settle` : lines.length ? "Every smell event is settled" : "No smell reports yet"}</h1>
      {steps.some((s) => !s[2]) && <section aria-labelledby="start" className="start"><h2 id="start">Get your site ready</h2><ol>{steps.map(([href, label, ok]) => <li key={href} data-done={ok || undefined}><Link href={root + href}>{label}</Link>{ok && ", done"}</li>)}</ol></section>}
      {open.length > 0 && <ul className="plain open-events">{open.slice(0, limit).map((l, i) => <li key={l.event.id}>
        {i < 6 && <SmellMap {...picture(site, areas, l.reports, l.read, 0.62)} label={`Map of the event on ${span(site, l)}. ${headline(l.read.joined, name(l))}`} />}
        <div><h2><Link href={`/app/events/${l.event.id}`}>{span(site, l)}</Link></h2><p>{many(l.reports.length, "report")}. {headline(l.read.joined, name(l))}</p></div></li>)}</ul>}
      {lines.length > open.length && <section aria-labelledby="settled"><div className="head-row"><h2 id="settled">Settled</h2><a href={`/api/sites/${site.id}/log`} download>Download the whole log as CSV</a></div>
        <nav aria-label="Show" className="picks">{[["", "All"], ...Object.entries(causes).filter(([k]) => k !== "open")].map(([k, t]) => <Link key={k} href={k ? `${root}?cause=${k}` : root} scroll={false} aria-current={(cause ?? "") === k ? "true" : undefined}>{t}</Link>)}</nav>
        {done.length ? <ul className="plain settled">{done.slice(0, limit).map((l) => <li key={l.event.id}><Link href={`/app/events/${l.event.id}`}>{span(site, l)}</Link><span>{many(l.reports.length, "report")}</span><span className="cause" data-kind={l.event.cause}>{l.event.cause === "area" ? l.event.cause_name : causes[l.event.cause as Cause]}</span><span className="small">{l.event.settled_by && `Settled by ${l.event.settled_by}`}</span></li>)}</ul> : <p>None of these.</p>}
      </section>}
      {Math.max(done.length, open.length) > limit && <p><Link scroll={false} href={`${root}?more=${limit + 200}${cause ? `&cause=${cause}` : ""}`}>Show older ones</Link></p>}
    </>
  );
}
