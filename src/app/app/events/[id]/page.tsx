import type { Metadata } from "next";
import Link from "next/link";
import { Editable, SettleForm } from "@/client/forms";
import { SmellMap } from "@/client/map";
import { WindDays } from "@/client/wind-days";
import { local, sayDay, sayTime } from "@/engine/clock";
import { whereIs } from "@/engine/geo";
import { cautions, headline, many } from "@/engine/say";
import { eventReports, getAreas, getLines, getSite, goingOn, readEvent } from "@/product/book";
import { askOwner, canDelete } from "@/product/finished";
import { cames, causes, type EventRow, strengths } from "@/product/model";
import { areaMarks, found, picture, span } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Smell event" };
const HOUR = 3_600_000;

export default async function Page({ params }: PageProps<"/app/events/[id]">) {
  const ws = await pageWorkspace(), event = await params.then((p) => found(() => ws.data.get<EventRow>("event", p.id, "That event"))), site = getSite(ws, event.site_id), areas = getAreas(ws, site.id), reports = eventReports(ws, event.id), read = readEvent(ws, reports, areas, event), j = read.joined;
  const start = reports[0]!.at, end = reports.at(-1)!.at, names = new Map(areas.map((a) => [a.id, a.name])), name = (id: string) => names.get(id) ?? "An area", marks = areaMarks(areas), letter = new Map(marks.map((m) => [m.id, m.mark])), log = goingOn(ws, site.id, reports), pic = picture(site, areas, reports, read), said = headline(j, name);
  const others: [string, string][] = [[event.id, "This one"], ["own", "A new event of its own"], ...getLines(ws, site.id).filter((l) => l.event.id !== event.id && Math.abs(l.start - start) < 30 * 24 * HOUR).slice(0, 40).map((l): [string, string] => [l.event.id, span(site, l)])];
  const drawn = read.wind.filter((w) => w.t >= start - 3 * HOUR);
  return (
    <>
      <p className="back"><Link href={`/app/sites/${site.id}`}>{site.name}, all smell events</Link></p>
      <h1>{span(site, { start, end })}</h1>
      <div className="event">
        <div className="event-map"><SmellMap {...pic} label={`Map with ${many(reports.length, "report")} and the way back of the air. ${said}`} /><p className="small">{j.used.length || j.why === "away" ? "The mauve is the way the air came to each report, wider where it is less sure. It is not a cloud of smell." : "Without wind for these hours the map can't show where the air came from."}</p></div>
        <section aria-labelledby="says" className="says"><h2 id="says">What the wind fits</h2><p className="answer">{said}</p>
          {j.fits.length > 0 && <table className="fits"><thead><tr><th scope="col">{j.ordered ? "Best fit first" : "Not in any order"}</th><th scope="col">Reports it fits</th></tr></thead><tbody>{j.fits.map((f) => <tr key={f.id} data-none={!f.fits || undefined} data-best={j.first === f.id || undefined}><th scope="row"><span className="letter">{letter.get(f.id)}</span>{name(f.id)}</th><td><span className="pips" aria-hidden="true">{f.of <= 12 && Array.from({ length: f.of }, (_, i) => <i key={i} data-on={i < f.fits || undefined} />)}</span>{f.fits} of {f.of}</td></tr>)}</tbody></table>}
          {cautions(j, reports.length).map((c) => <p key={c} className="caution">{c}</p>)}
          <p className="small">A fit means that the air passed over or near that area on its way to the report. With the same count, an area comes first where the air passed closer and sooner. It doesn&apos;t show that the area smelled, and an area you haven&apos;t mapped, or a place off your site, may fit as well.</p>
        </section>
      </div>
      <div className="event-more">
        <section aria-labelledby="settle"><h2 id="settle">{event.cause === "open" ? "Settle it" : `Settled: ${event.cause === "area" ? event.cause_name : causes[event.cause].toLowerCase()}`}</h2>{event.cause !== "open" && <p>By {event.settled_by}{event.settled_on && ` on ${sayDay(event.settled_on)}`}.</p>}<SettleForm key={event.id} event={event} areas={areas.filter((a) => !a.closed || a.id === event.cause_area).map((a) => [a.id, a.name])} me={ws.sample ? "" : ws.userName} /></section>
        <div>
          <section aria-labelledby="on"><h2 id="on">What was going on</h2>{log.length ? <ul className="plain going">{log.map((a) => <li key={a.id}><strong>{name(a.area_id)}</strong>: {a.what}, {sayTime(local(a.starts, site.zone))} to {sayTime(local(a.ends, site.zone))}</li>)}</ul> : <p>Nothing is in the log for these hours. <Link href={`/app/sites/${site.id}/activity`}>Add a line</Link></p>}</section>
          {drawn.length > 0 && <section aria-labelledby="wind"><h2 id="wind">The wind, hour by hour</h2><WindDays wind={drawn} zone={site.zone} from={start - 3 * HOUR} to={end} marks={reports.map((r) => r.at)} /><p className="small">Arrows point where the air went. Hours with a report are shaded.</p></section>}
          <p><a className="button quiet" href={`/api/events/${event.id}/paper`}>Page for the agency (PDF)</a></p>
        </div>
      </div>
      <section aria-labelledby="reports"><h2 id="reports">The reports</h2><ol className="plain lines told">{reports.map((r, i) => <li key={r.id}><p><span className="letter pin-letter">{i + 1}</span><strong>{sayTime(local(r.at, site.zone))}{r.exact ? "" : ", roughly"}</strong>, {whereIs(r)}.{r.strength ? ` Strength ${strengths[r.strength]}.` : ""}{r.smell && ` ${r.smell}.`}<br /><span className="small">{cames[r.came]}{r.ref && `, number ${r.ref}`}{r.note && `. "${r.note}"`}</span></p><Editable kind="report" site={site} marks={marks} report={r} events={others} mark={String(i + 1)} name={`report ${i + 1}`} kept={!canDelete(ws, event)} /></li>)}</ol>{!canDelete(ws, event) && <p className="small">This event was settled. {askOwner(ws, "delete or move its reports")}</p>}</section>
    </>
  );
}
