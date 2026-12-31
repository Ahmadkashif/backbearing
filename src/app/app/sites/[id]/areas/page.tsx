import type { Metadata } from "next";
import { Do } from "@/client/account-forms";
import { AreaForm, Editable, SiteForm } from "@/client/forms";
import { SmellMap } from "@/client/map";
import { far, FOOT, whereIs } from "@/engine/geo";
import { getActivity, getAreas, getReports, getSite, settledIn } from "@/product/book";
import { canDelete } from "@/product/finished";
import { kinds } from "@/product/model";
import { areaMarks, found } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Areas" };

export default async function Page({ params }: PageProps<"/app/sites/[id]/areas">) {
  const ws = await pageWorkspace(), site = await params.then((p) => found(() => getSite(ws, p.id))), areas = getAreas(ws, site.id), marks = areaMarks(areas), any = getReports(ws, site.id).length > 0;
  const kept = new Set(getActivity(ws, site.id).filter((r) => { const e = settledIn(ws, site.id, r.starts, r.ends); return e && !canDelete(ws, e); }).map((r) => r.area_id));
  return (
    <>
      <h1>Areas on your site</h1>
      <p>Mark every place on your own ground that can smell, even the ones you trust. The map can only weigh the areas it knows. Places outside your site can&apos;t be added.</p>
      {areas.length > 0 && <div className="areas-now"><SmellMap reach={site.reach} half={site.reach * 1.12} tall={1} areas={marks} reports={[]} label={`Map of ${site.name} with ${areas.map((a) => a.name).join(", ")}`} />
        <ul className="plain lines">{areas.map((a) => <li key={a.id}><h2><span className="letter">{marks.find((m) => m.id === a.id)!.mark}</span>{a.name}{a.closed ? " (closed)" : ""}</h2><p>{kinds[a.kind]}, {Math.round(a.width / FOOT).toLocaleString("en-US")} feet across, {whereIs(a)}.{a.notes && ` ${a.notes}`}</p><Editable kind="area" site={site} marks={marks} area={a} name={a.name} kept={kept.has(a.id)} /></li>)}</ul></div>}
      <section aria-labelledby="add"><h2 id="add">Add an area</h2><AreaForm site={site} areas={marks} /></section>
      <section aria-labelledby="site"><h2 id="site">The site itself</h2><p>The farthest edge is {far(site.reach)} from the middle.</p><SiteForm site={site} fixed={areas.length > 0 || any} />
        {ws.role === "owner" && <p className="gone"><Do path={`/api/sites/${site.id}`} method="DELETE" confirm={`Delete ${site.name} with all its areas, wind and reports?`} then="/app">Delete this site</Do></p>}</section>
    </>
  );
}
