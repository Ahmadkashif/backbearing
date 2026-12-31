import { randomUUID } from "node:crypto";
import { instant, local } from "../engine/clock.ts";
import { rounded } from "../engine/geo.ts";
import { pushes, type Wind } from "../engine/trace.ts";
import { db } from "../server/db.ts";
import type { Scoped } from "../server/scoped.ts";
import { getLines, type Line } from "./book.ts";
import type { AreaRow, SiteRow } from "./model.ts";

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** A made-up landfill with a year of reports behind it. Used by "try it with sample data" and by `npm run seed`. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  let s = 8080; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), bell = () => rnd() + rnd() + rnd() - 1.5;
  const now = Date.now(), zone = "America/Chicago", people = ["Rosa Delgado", "Marcus Webb"];
  const log: [at: string, who: string, action: string, subject: string][] = [], iso = (t: number) => new Date(Math.min(t, now - MIN)).toISOString();
  const site = data.insert<SiteRow>("site", { name: "Kettle Ridge Landfill", lat: 41, lon: -99, reach: 762, zone });
  const start = now - 372 * DAY; log.push([iso(start), people[0]!, "site.added", site.name]);
  const areas = ([["Working face", "face", 420, 340, 150, "Moves about 200 feet a month. Moved here in spring."], ["Leachate pond", "leachate", -470, -390, 110, "Two aerators, on a timer."], ["Flare and blowers", "gas", 540, -370, 40, ""], ["Compost pad", "compost", -430, 450, 130, "Yard waste only. Turned on Tuesdays."], ["Phase 2 slope", "gas", 20, -30, 170, "Old cells, 34 gas wells."]] as const)
    .map(([name, kind, x, y, width, notes], i) => { log.push([iso(start + (i + 1) * 4 * MIN), people[0]!, "area.added", `${name}, ${site.name}`]); return data.insert<AreaRow>("area", { site_id: site.id, name, kind, x, y, width, notes }); });

  // Wind that swings with the season, drops at night and turns in between.
  const wind: Wind[] = []; let turn = 0, gust = 0;
  for (let t = Math.floor((now - 370 * DAY) / HOUR) * HOUR; t < now - 10 * MIN; t += HOUR) {
    const h = new Date(t - 6 * HOUR).getUTCHours(), year = Math.cos(((t % (365.25 * DAY)) / (365.25 * DAY)) * 2 * Math.PI); turn = turn * 0.97 + bell() * 24; gust = gust * 0.87 + bell() * 0.5;
    wind.push({ t, from: Math.round((((year > 0 ? 325 : 185) + turn) % 360 + 360) % 360), speed: +Math.max(0.2, (h > 8 && h < 20 ? 4.2 : 1.7) + year * 0.5 + gust).toFixed(2) });
  }
  // Two mornings ago the air was slow and swung from north to east, so the reports come from different sides.
  const swing = (instant(`${local(now - 2 * DAY, zone).slice(0, 10)}T04:00`, zone) ?? now - 2 * DAY); for (const w of wind.filter((w) => w.t >= swing && w.t < swing + 5 * HOUR)) wind.splice(wind.indexOf(w), 1);
  for (let k = 0; k < 30; k++) wind.push({ t: swing + k * 10 * MIN, from: Math.round(352 + Math.max(0, k - 10) * 6 + bell() * 6) % 360, speed: +(1.35 + bell() * 0.2).toFixed(2) });
  wind.sort((a, b) => a.t - b.t);
  const put = db().prepare("insert into wind (id, workspace_id, site_id, at, blew_from, speed, on_site) values (?, ?, ?, ?, ?, ?, 1)"); for (const w of wind) put.run(randomUUID(), id, site.id, w.t, w.from, w.speed);
  for (let m = 12; m > 0; m--) log.push([iso(now - (m * 30 - 26) * DAY), people[1]!, "wind.added", `720 readings, ${site.name}`]);

  // Smell leaves one area, rides the wind, and is noticed by a few people on its way.
  const doing: Record<string, string[]> = { "Working face": ["Sludge loads taken", "Face left open until 6 pm", "Cover soil late, dozer down"], "Leachate pond": ["Aerators switched on", "Pond pumped down, sludge stirred", "One aerator out"], "Flare and blowers": ["Flare down for service", "Blower tripped overnight"], "Compost pad": ["Windrows turned", "Fresh grass brought in"], "Phase 2 slope": ["Three wells drilled, bore holes open", "Header line flooded, low vacuum"] };
  const from: Record<string, string> = { "Working face": "Garbage", "Leachate pond": "Sour or vinegar", "Flare and blowers": "Gas", "Compost pad": "Compost", "Phase 2 slope": "Rotten eggs" };
  const add = (area: AreaRow, t0: number, many: number, rough = false) => {
    data.insert("activity", { site_id: site.id, area_id: area.id, starts: t0 - 3 * HOUR, ends: t0 + 2 * HOUR, what: doing[area.name]![Math.floor(rnd() * doing[area.name]!.length)] });
    const event = data.insert<{ id: string }>("event", { site_id: site.id }).id; let made = 0;
    for (let k = 0; k < many * 8 && made < many; k++) {
      const leave = t0 + Math.floor(rnd() * 70) * MIN, go = pushes(wind, leave, leave + 90 * MIN), far = 820 + rnd() * 700; let x = area.x + bell() * area.width * 0.3, y = area.y + bell() * area.width * 0.3, i = 0;
      for (; i < go.length && Math.hypot(x, y) < far; i++) { const p = go[i]; if (!p) break; x += p.x * 60 + bell() * 14; y += p.y * 60 + bell() * 14; }
      const at = leave + i * MIN; if (Math.hypot(x, y) < far || at > now - 20 * MIN) continue;
      const came = (["phone", "phone", "agency", "link"] as const)[Math.floor(rnd() * 4)]!, note = ["", "", "Windows shut all morning.", "Second time this week.", "Kids noticed it at the bus stop.", ""][Math.floor(rnd() * 6)];
      data.insert("report", { site_id: site.id, event_id: event, at, exact: rough || rnd() < 0.15 ? 0 : 1, ...rounded({ x, y }), strength: 2 + Math.floor(rnd() * 4), smell: rnd() < 0.7 ? from[area.name] : "Garbage", came, ref: came === "agency" ? `AQ-${1000 + Math.floor(rnd() * 8000)}` : "", note });
      log.push([iso(at + 25 * MIN), came === "link" ? "Neighbor (by link)" : people[k % 2]!, "report.added", `${site.name}, ${local(at, zone).replace("T", " ")}`]); made++;
    }
    if (!made) db().prepare("delete from event where workspace_id = ? and id = ?").run(id, event);
  };
  const at = (daysAgo: number, clock: string) => instant(`${local(now - daysAgo * DAY, zone).slice(0, 10)}T${clock}`, zone) ?? now - daysAgo * DAY;
  const plan: [number, string, number, number][] = [[352, "06:20", 1, 3], [338, "18:40", 0, 2], [321, "05:50", 1, 4], [300, "07:10", 4, 3], [281, "06:30", 1, 5], [262, "19:20", 0, 3], [247, "07:00", 0, 2], [230, "20:10", 3, 3], [214, "06:00", 1, 4], [199, "21:00", 3, 2], [186, "06:40", 0, 5], [171, "05:40", 1, 3], [158, "20:30", 0, 4], [143, "07:20", 3, 3], [129, "06:10", 1, 6], [112, "19:00", 0, 3], [96, "06:50", 4, 4], [81, "05:30", 1, 4], [67, "18:10", 2, 3], [52, "06:15", 1, 5], [38, "07:05", 0, 3], [24, "05:55", 1, 4], [13, "19:10", 4, 3], [6, "06:05", 1, 4], [2, "06:10", 1, 8]];
  for (const [ago, clock, area, many] of plan) add(areas[area]!, at(ago, clock), many, ago === 338);
  for (const [i, ago, what] of [[0, 4, "Moved 60 feet east"], [3, 3, "Windrows turned"], [2, 1, "Flare serviced, back on at noon"]] as const) data.insert("activity", { site_id: site.id, area_id: areas[i]!.id, starts: at(ago, "08:00"), ends: at(ago, "12:00"), what });

  // People settle all but the newest events. They don't always agree with the wind.
  const lines = getLines({ id, data }, site.id).toSorted((a, b) => a.start - b.start), settle = (l: Line, k: number) => {
    const truth = areas[plan[k]![2]]!, first = l.read.joined.first ?? "", odd = k % 11 === 5 ? "unknown" : k % 13 === 9 ? "elsewhere" : "area", by = people[k % 2]!, on = l.end + 5 * HOUR;
    data.update("event", l.event.id, {
      cause: odd, cause_area: odd === "area" ? truth.id : null, cause_name: odd === "area" ? truth.name : "", wind_first: first, settled_by: by, settled_on: local(on, zone).slice(0, 10),
      visit: `Drove the fence line ${k % 2 ? "within the hour" : "that morning"}. ${odd === "area" ? `Smell clear downwind of the ${truth.name.toLowerCase()}.` : "Nothing noticed at the fence."}`,
      why: odd === "area" ? "Same smell at the fence, and it fits what was going on there." : odd === "unknown" ? "Gone before anyone got there." : "Nothing on site smelled like what people described, and the wind had turned.",
      done: odd === "area" ? ({ "Working face": "Cover soil put on by noon. Sludge now goes in before 2 pm.", "Leachate pond": "Aerators moved to a 10 am start.", "Flare and blowers": "Flare back on. Spare blower ordered.", "Compost pad": "Turning moved to midday.", "Phase 2 slope": "Bore holes capped overnight." })[truth.name] : "",
    });
    log.push([iso(on), by, "event.settled", `${site.name}, ${local(l.start, zone).replace("T", " ")}: ${odd === "area" ? truth.name : odd === "unknown" ? "looked, not found" : "not from this site"}`]);
  };
  // An event that got no reports was dropped, so match by day.
  for (const l of lines) { const k = plan.findIndex(([ago]) => Math.abs(at(ago, "12:00") - l.start) < 14 * HOUR); if (k >= 0 && k < plan.length - 2) settle(l, k); }
  const write = db().prepare("insert into audit (workspace_id, user_name, action, subject, at) values (?, ?, ?, ?, ?)");
  log.sort((x, y) => x[0].localeCompare(y[0]));
  // The workspace was made just now, but its story starts a year ago.
  db().prepare("update audit set at = ? where workspace_id = ? and action = 'workspace.created'").run(log[0]![0], id);
  for (const [t, who, action, subject] of log) write.run(id, who, action, subject, t);
}
