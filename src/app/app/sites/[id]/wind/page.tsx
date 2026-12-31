import type { Metadata } from "next";
import { PasteBox, WindOut } from "@/client/forms";
import { WindDays } from "@/client/wind-days";
import { local, sayDay, sayTime } from "@/engine/clock";
import { asWind, getSite, windBetween, windSpan } from "@/product/book";
import { found } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Wind" };
const DAY = 86_400_000;

export default async function Page({ params }: PageProps<"/app/sites/[id]/wind">) {
  const ws = await pageWorkspace(), site = await params.then((p) => found(() => getSite(ws, p.id))), w = windSpan(ws, site.id), last = w.last ?? 0, rows = w.n ? windBetween(ws, site.id, last - 3 * DAY, last) : [], away = w.n - (w.ours ?? 0);
  const say = (t: number) => { const l = local(t, site.zone); return `${sayDay(l)}, ${sayTime(l)}`; };
  return (
    <>
      <h1>Wind on record</h1>
      {w.n ? <><p>{w.n.toLocaleString("en-US")} readings, from {say(w.first!)} until {say(last)}.{away > 0 && ` ${away.toLocaleString("en-US")} of them were measured somewhere else and won't rule any area in or out.`}</p><WindDays wind={asWind(rows)} zone={site.zone} /></>
        : <p>There is no wind on record yet. Export a file from your weather station&apos;s software, with the time, the direction and the speed. Readings every 5 or 10 minutes say more than one an hour.</p>}
      <section aria-labelledby="add"><h2 id="add">Bring in wind</h2><p>A reading for a time that is already here takes the place of the old one.</p><PasteBox kind="wind" site={site} /></section>
      {w.n > 0 && <section aria-labelledby="out"><h2 id="out">Take out bad days</h2><p>For days when the station was broken or turned the wrong way.</p><WindOut site={site} /></section>}
    </>
  );
}
