import { getLines, getSite } from "@/product/book";
import { logRows } from "@/product/log";
import { api, download } from "@/server/api";
import { csv } from "@/server/export";

export const GET = api(({ ws, params }) => {
  const site = getSite(ws, params.id!), { names, rows } = logRows(site, getLines(ws, site.id));
  return download(new TextEncoder().encode(csv(names, rows)), `${site.name} smell log.csv`, "text/csv");
}, { always: true });
