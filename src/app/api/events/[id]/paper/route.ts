import { eventReports, getAreas, getSite, goingOn, readEvent } from "@/product/book";
import type { EventRow } from "@/product/model";
import { paper } from "@/product/paper";
import { api, download } from "@/server/api";
import { local } from "@/engine/clock";

export const GET = api(async ({ ws, params }) => {
  const event = ws.data.get<EventRow>("event", params.id!, "That event"), site = getSite(ws, event.site_id), reports = eventReports(ws, event.id);
  const read = readEvent(ws, reports, getAreas(ws, site.id), event);
  return download(await paper(ws.name, site, event, reports, read, goingOn(ws, site.id, reports), ws.sample) as Uint8Array<ArrayBuffer>, `${site.name}, ${local(reports[0]!.at, site.zone).slice(0, 10)}.pdf`, "application/pdf");
}, { always: true });
