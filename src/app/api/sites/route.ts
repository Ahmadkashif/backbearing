import { getSites } from "@/product/book";
import { NewSite, type SiteRow } from "@/product/model";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

export const GET = api(({ ws }) => ({ sites: getSites(ws) }));
export const POST = api(async ({ ws, body }) => {
  const given = await body(NewSite);
  assertRoom(ws.id, "sites");
  const site = ws.data.insert<SiteRow>("site", given);
  ws.record("site.added", site.name);
  return { site };
});
