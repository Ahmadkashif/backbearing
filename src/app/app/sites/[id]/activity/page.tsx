import type { Metadata } from "next";
import Link from "next/link";
import { ActivityForm, Editable } from "@/client/forms";
import { local, sayDay, sayTime } from "@/engine/clock";
import { getActivity, getAreas, getSite, settledIn } from "@/product/book";
import { askOwner, canDelete } from "@/product/finished";
import { found } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "What was going on" };

export default async function Page({ params }: PageProps<"/app/sites/[id]/activity">) {
  const ws = await pageWorkspace(), site = await params.then((p) => found(() => getSite(ws, p.id))), areas = getAreas(ws, site.id), rows = getActivity(ws, site.id), name = new Map(areas.map((a) => [a.id, a.name]));
  const say = (t: number) => { const l = local(t, site.zone); return `${sayDay(l)}, ${sayTime(l)}`; };
  const kept = new Set(rows.filter((r) => { const e = settledIn(ws, site.id, r.starts, r.ends); return e && !canDelete(ws, e); }).map((r) => r.id));
  return (
    <>
      <h1>What was going on</h1>
      <p>Keep a line for work that can smell: aerators on, the gas system down, compost turned, a sludge load. A smell event shows the lines from the same hours. They don&apos;t change what the wind says.</p>
      {areas.length ? <section aria-labelledby="add"><h2 id="add">Add a line</h2><ActivityForm site={site} areas={areas} /></section> : <p><Link href={`/app/sites/${site.id}/areas`}>Mark your areas first</Link></p>}
      {rows.length > 0 && <section aria-labelledby="log"><h2 id="log">The log</h2><ul className="plain lines">{rows.map((r) => <li key={r.id}><p><strong>{name.get(r.area_id)}</strong>: {r.what}<br /><span className="small">{say(r.starts)} until {say(r.ends)}</span></p><Editable kind="activity" site={site} areas={areas} row={r} name={r.what} kept={kept.has(r.id)} /></li>)}</ul>{kept.size > 0 && <p className="small">A line from the hours of a settled event stays. {askOwner(ws, "delete one")}</p>}{rows.length === 500 && <p>These are the newest 500. The rest is in the export.</p>}</section>}
    </>
  );
}
