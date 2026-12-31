import { getAreas, getSite, insideSite, settledIn } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { type ActivityRow, AreaChange, type AreaRow } from "@/product/model";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<AreaRow>("area", params.id!, "That area"), given = await body(AreaChange), site = getSite(ws, old.site_id);
  insideSite(site, { x: given.x ?? old.x, y: given.y ?? old.y });
  if (given.name && getAreas(ws, site.id).some((a) => a.id !== old.id && a.name.toLowerCase() === given.name!.toLowerCase())) throw new Oops(409, `There is already an area called ${given.name}.`);
  const area = ws.data.update<AreaRow>("area", old.id, given);
  ws.record("area.changed", `${area.name}, ${site.name}`, old, area);
  return { area };
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.get<AreaRow>("area", params.id!, "That area");
  if (ws.data.list("event", { where: { cause_area: old.id }, limit: 1 }).length) throw new Oops(409, "An event was settled on this area, so it stays in the record. Close it instead.");
  // Its lines of work go with it.
  const event = ws.data.list<ActivityRow>("activity", { where: { area_id: old.id }, limit: 100_000 }).map((a) => settledIn(ws, a.site_id, a.starts, a.ends)).find(Boolean);
  if (event) assertCanDelete(ws, event, `The work logged on ${old.name} is part of an event that was settled.`, "delete this area");
  ws.data.remove("area", old.id);
  ws.record("area.deleted", old.name);
});
