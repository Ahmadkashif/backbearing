import { randomUUID } from "node:crypto";
import { instant } from "@/engine/clock";
import { getSite, settledIn } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { WindDay, WindLines } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";

/** Adds readings. One for a minute that is already there takes its place, so a corrected file can simply be sent again. */
export const POST = api(async ({ ws, body }) => {
  const { siteId, onSite, rows } = await body(WindLines), site = getSite(ws, siteId);
  if (rows.some(([at]) => at > Date.now() + 86_400_000 || at < Date.UTC(1990, 0, 1))) throw new Oops(400, "Some readings are dated in the future or before 1990. Check the date column.");
  const put = db().prepare("insert into wind (id, workspace_id, site_id, at, blew_from, speed, on_site) values (?, ?, ?, ?, ?, ?, ?) on conflict (site_id, at) do update set blew_from = excluded.blew_from, speed = excluded.speed, on_site = excluded.on_site");
  db().transaction(() => { for (const [at, from, speed] of rows) put.run(randomUUID(), ws.id, site.id, at, from % 360, speed, +onSite); })();
  ws.record("wind.added", `${rows.length.toLocaleString("en-US")} readings, ${site.name}`);
  return { added: rows.length };
});
/** Takes out whole days, for a file that turned out wrong. */
export const DELETE = api(async ({ ws, body }) => {
  const { siteId, from, to } = await body(WindDay), site = getSite(ws, siteId);
  const a = instant(`${from}T00:00`, site.zone), b = instant(`${to}T23:59`, site.zone);
  if (a === null || b === null || b < a) throw new Oops(400, "The last day must be on or after the first day.");
  const event = settledIn(ws, site.id, a, b + 59_999, 4 * 3_600_000);
  if (event) assertCanDelete(ws, event, "An event of these days was settled with this wind.", "take it out");
  const { changes } = db().prepare("delete from wind where workspace_id = ? and site_id = ? and at between ? and ?").run(ws.id, site.id, a, b + 59_999);
  ws.record("wind.deleted", `${changes.toLocaleString("en-US")} readings, ${site.name}, ${from} to ${to}`);
  return { deleted: changes };
});
