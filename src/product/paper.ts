import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";
import { local, sayDay, sayTime } from "../engine/clock.ts";
import { showSpot, toSpot } from "../engine/geo.ts";
import { wayBack } from "../engine/join.ts";
import { cautions, headline, many, sayWind } from "../engine/say.ts";
import { asSmelled, type Read } from "./book.ts";
import { type ActivityRow, cames, causes, type EventRow, type ReportRow, type SiteRow, strengths } from "./model.ts";

/** The built-in PDF letters cover western European text only. Anything else becomes a question mark instead of an error. */
const safe = (s: string) => s.replace(/\u2060/g, "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014\u2212]/g, "-").replace(/\s+/g, " ").replace(/[^\x20-\x7e\xa0-\xff]/g, "?");
const ink = rgb(0.13, 0.17, 0.2), soft = rgb(0.36, 0.39, 0.42), rule = rgb(0.78, 0.8, 0.82), orange = rgb(0.85, 0.33, 0.06), haze = rgb(0.56, 0.44, 0.69), grass = rgb(0.86, 0.9, 0.8);

/** One smell event for the agency or the file: the answer, the map, the reports, what was found and done. */
export async function paper(owner: string, site: SiteRow, e: EventRow, reports: ReportRow[], read: Read, going: ActivityRow[], sample = false) {
  const doc = await PDFDocument.create(), day = sayDay(local(reports[0]!.at, site.zone)), names = new Map(read.areas.map((a) => [a.id, a.name])), j = read.joined;
  doc.setTitle(safe(`${site.name}, ${day}`)); doc.setProducer("Backbearing"); doc.setCreator("Backbearing");
  const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page!: PDFPage, y = 0;
  const turn = () => { page = doc.addPage([612, 792]); y = 738; page.drawText(safe(`${site.name}, ${day}.${sample ? " SAMPLE, made-up site." : ""} Made with Backbearing. Page ${doc.getPageCount()}`), { x: 54, y: 34, size: 8, font, color: soft }); };
  const text = (t: string, { size = 10, b = false, x = 54, width = 504, color = ink, gap = 4 } = {}) => {
    const face: PDFFont = b ? bold : font; let line = "";
    const put = () => { if (y < 62) turn(); page.drawText(line, { x, y, size, font: face, color }); y -= size + gap; line = ""; };
    for (let w of safe(t).split(" ")) {
      while (face.widthOfTextAtSize(w, size) > width) { let n = w.length; while (face.widthOfTextAtSize(w.slice(0, n), size) > width) n--; if (line) put(); line = w.slice(0, n); put(); w = w.slice(n); }
      if (line && face.widthOfTextAtSize(`${line} ${w}`, size) > width) put();
      line = line ? `${line} ${w}` : w;
    }
    if (line) put();
  };
  const head = (t: string) => { y -= 12; if (y < 110) turn(); text(t, { size: 12, b: true, gap: 6 }); };
  turn();
  for (let k = 0; k < 6; k++) page.drawRectangle({ x: 54 + k * 24, y: 762, width: 24, height: 7, color: k % 2 ? rgb(1, 1, 1) : orange });
  text(site.name, { size: 20, b: true, gap: 8 });
  text(`${owner}. Smell event of ${day}, ${sayTime(local(reports[0]!.at, site.zone))} to ${sayTime(local(reports.at(-1)!.at, site.zone))}, ${many(reports.length, "report")}.`, { color: soft });
  head("What was settled");
  text(e.cause === "open" ? "Nobody has written down a cause yet." : `${e.cause === "area" ? e.cause_name : causes[e.cause]}. Written down by ${e.settled_by} on ${e.settled_on}.`);
  if (e.why) text(`Why: ${e.why}`); if (e.visit) text(`Site visit: ${e.visit}`); if (e.done) text(`What was done: ${e.done}`);
  head("What the wind and the reports fit");
  text(headline(j, (id) => names.get(id) ?? "An area"));
  for (const f of j.fits) text(`${f.order ? `${f.order}. ` : ""}${names.get(f.id)}: ${f.fits ? `fits ${f.fits} of ${many(f.of, "report")}` : "fits none"}`, { x: 66, width: 490 });
  for (const c of cautions(j, reports.length)) text(c, { size: 9, color: soft });
  text(`Wind in the hour before: ${sayWind(j.wind)}, ${read.wind.length ? (read.onSite ? "measured on the site" : "not measured on the site") : "no record"}.`);

  // The map: north up, the site's edge, its areas, the rounded reports and the air's way back.
  if (y < 330) turn();
  const side = 250, cx = 54 + 252, cy = y - side / 2 - 6, all = [...reports, ...read.areas], most = Math.max(site.reach, ...all.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y)))) * 1.12;
  const wide = 504, sx = Math.min(side, wide) / 2 / most, px = (v: number) => cx + v * sx, py = (v: number) => cy + v * sx;
  page.drawRectangle({ x: 54, y: cy - side / 2, width: wide, height: side, borderColor: rule, borderWidth: 0.7 });
  page.drawCircle({ x: cx, y: cy, size: site.reach * sx, color: grass });
  const inside = (p: { x: number; y: number }) => Math.abs(p.x * sx) < wide / 2 && Math.abs(p.y * sx) < side / 2;
  for (const r of reports) { const w = wayBack(asSmelled(r), read.wind, { far: most * 1.6 }); for (let i = 1; i < w.length; i++) if (inside(w[i]!) && inside(w[i - 1]!)) page.drawLine({ start: { x: px(w[i - 1]!.x), y: py(w[i - 1]!.y) }, end: { x: px(w[i]!.x), y: py(w[i]!.y) }, thickness: 1.1, color: haze }); }
  for (const a of read.areas) { page.drawCircle({ x: px(a.x), y: py(a.y), size: Math.max(3, (a.width / 2) * sx), borderColor: ink, borderWidth: 1, color: rgb(1, 1, 1) }); page.drawText(safe(a.name), { x: px(a.x) + Math.max(3, (a.width / 2) * sx) + 3, y: py(a.y) - 3, size: 7.5, font: bold, color: ink }); }
  for (const r of reports) page.drawCircle({ x: px(r.x), y: py(r.y), size: 3.6, color: orange });
  y = cy - side / 2 - 14;
  text("North is up. Orange: reports, rounded to 100 meters. Purple: the middle of the air's way back. White: areas on the site.", { size: 8.5, color: soft });

  head("Reports");
  for (const r of reports) { const t = local(r.at, site.zone); text(`${sayTime(t)}${r.exact ? "" : " (rough time)"}, near ${showSpot(toSpot(r, site))}. ${[r.strength ? `Strength ${strengths[r.strength]}` : "", r.smell, `Came in: ${cames[r.came].toLowerCase()}`, r.ref && `Reference ${r.ref}`, r.note].filter(Boolean).join(". ")}`); }
  head("What the log says was going on");
  if (!going.length) text("Nothing was written down for that time.");
  for (const a of going) { const s = local(a.starts, site.zone), t = local(a.ends, site.zone); text(`${names.get(a.area_id) ?? "A closed area"}: ${a.what}, ${s.slice(0, 10)} ${sayTime(s)} to ${s.slice(0, 10) === t.slice(0, 10) ? "" : `${t.slice(0, 10)} `}${sayTime(t)}`); }
  y -= 8;
  text(`The wind shows what the reports are consistent with. It does not prove where a smell came from, and hills, buildings and cold air draining downhill are left out. ${e.cause === "open" ? "" : "The cause above is a person's finding. "}This page does not claim to meet any agency's or permit's rules.`, { size: 9, color: soft });
  return doc.save();
}
