"use client";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { type Clock, local } from "@/engine/clock";
import { FOOT, readSpot, type Spot } from "@/engine/geo";
import type { Point } from "@/engine/trace";
import { type ActivityRow, type AreaRow, type Came, cames, type Cause, causes, type EventRow, type Kind, kinds, type ReportRow, type SiteRow, smells, strengths, zones } from "@/product/model";
import { check, columns, type How, type Kind as Sheet, read, type Row, toReports, toWind, type Unit, units } from "@/product/paste";
import { Do } from "./account-forms";
import { Field, Form } from "./form";
import type { Mark } from "./map";
import { Pick } from "./pick";
import { send } from "./send";

const num = (s: string | undefined) => (!s || s.trim() === "" ? null : Number(s.replace(/[,\s]/g, "")));
const need = (p: Point | null) => { if (!p) throw new Error("Mark the spot on the map, or write its latitude and longitude."); return p; };
export function Choice({ label, name, options, value, hint, onPick }: { label: string; name: string; options: [string, string][]; value?: string; hint?: string; onPick?: (v: string) => void }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>{label}</label><select id={id} name={name} defaultValue={value} aria-describedby={hint ? `${id}-h` : undefined} onChange={onPick && ((e) => onPick(e.target.value))}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}
export function Long({ label, name, value, rows = 3, max = 2000, hint }: { label: string; name: string; value?: string; rows?: number; max?: number; hint?: string }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>{label}</label><textarea id={id} name={name} rows={rows} maxLength={max} defaultValue={value} aria-describedby={hint ? `${id}-h` : undefined} />{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}
const zoneName = (z: string) => ({ "America/New_York": "Eastern", "America/Chicago": "Central", "America/Denver": "Mountain", "America/Phoenix": "Arizona, no summer time", "America/Los_Angeles": "Pacific", "America/Anchorage": "Alaska", "Pacific/Honolulu": "Hawaii", "America/Puerto_Rico": "Puerto Rico", "America/Toronto": "Ontario and Quebec", "America/Winnipeg": "Manitoba", "America/Edmonton": "Alberta", "America/Vancouver": "British Columbia", "America/Halifax": "Atlantic Canada" })[z] ?? z;

export function SiteForm({ site, fixed }: { site?: SiteRow; /** Areas or reports hang on the middle already */ fixed?: boolean }) {
  const router = useRouter();
  return (
    <Form button={site ? "Save site" : "Add site"} action={async (v) => {
      const s = fixed ? null : readSpot(v.spot ?? ""), reach = num(v.reach);
      if (!fixed && !s) throw new Error("Write the middle of the site as two numbers, like 41.0052, -99.0113.");
      const body = { name: v.name, ...(s ? { lat: s.lat, lon: s.lon } : {}), reach: reach === null ? null : Math.round(reach * FOOT), zone: v.zone };
      if (site) { await send(`/api/sites/${site.id}`, body, "PATCH"); router.refresh(); return "Saved."; }
      const out = await send<{ site: SiteRow }>("/api/sites", body); router.push(`/app/sites/${out.site.id}/areas`);
    }}>
      <Field label="Site name" name="name" maxLength={80} defaultValue={site?.name} />
      {fixed ? <p className="small">The middle of the site stays at {site!.lat.toFixed(4)}, {site!.lon.toFixed(4)}, because areas and reports are measured from it.</p>
        : <Field label="Middle of the site, latitude and longitude" name="spot" defaultValue={site ? `${site.lat}, ${site.lon}` : ""} placeholder="41.0052, -99.0113" hint="In a map app, press on the middle of your site and copy the two numbers." />}
      <Field label="From the middle to your farthest edge, in feet" name="reach" inputMode="numeric" defaultValue={site ? Math.round(site.reach / FOOT) : ""} hint="Only areas inside this circle can be mapped." />
      <Choice label="Time zone" name="zone" value={site?.zone} options={zones.map((z) => [z, zoneName(z)])} />
    </Form>
  );
}

export function AreaForm({ site, areas, area, done }: { site: SiteRow; areas: Mark[]; area?: AreaRow; done?: () => void }) {
  const router = useRouter(), [spot, setSpot] = useState<Point | null>(area ? { x: area.x, y: area.y } : null), [width, setWidth] = useState(area ? String(Math.round(area.width / FOOT)) : "300"), [round, setRound] = useState(0);
  const shown = [...areas.filter((a) => a.id !== area?.id).map((a) => ({ ...a, dim: true })), ...(spot ? [{ ...spot, id: "new", mark: area ? (areas.find((a) => a.id === area.id)?.mark ?? "") : "+", name: "This area", width: Math.max(0, num(width) || 0) * FOOT, best: true }] : [])];
  return (
    <Form button={area ? "Save area" : "Add area"} className="with-map" action={async (v, f) => {
      const p = need(spot), w = num(width), body = { name: v.name, kind: v.kind, x: p.x, y: p.y, width: w === null ? null : w * FOOT, notes: v.notes ?? "" };
      if (area) { await send(`/api/areas/${area.id}`, body, "PATCH"); router.refresh(); done?.(); return "Saved."; }
      await send("/api/areas", { siteId: site.id, ...body }); f.reset(); setSpot(null); setWidth("300"); setRound(round + 1); router.refresh(); return `${v.name} is on the map.`;
    }}>
      <Pick key={round} zero={site} reach={site.reach} areas={shown} start={area && { x: area.x, y: area.y }} onSpot={setSpot} says="Click the map on the area's middle, or paste the numbers from a map app." />
      <div><Field label="Area name" name="name" maxLength={80} defaultValue={area?.name} hint="What your crew calls it." />
        <Choice label="Kind" name="kind" value={area?.kind} options={Object.entries(kinds)} />
        <p data-part="field"><label htmlFor={`w-${area?.id ?? "new"}`}>Width across, in feet</label><input id={`w-${area?.id ?? "new"}`} inputMode="numeric" value={width} required onChange={(e) => setWidth(e.target.value)} /></p>
        <Long label="Notes" name="notes" rows={2} max={1000} value={area?.notes} /></div>
    </Form>
  );
}

const nowAt = (zone: string) => local(Date.now(), zone);
function When({ zone, at, exact }: { zone: string; at?: number; exact?: boolean }) {
  const [start] = useState(() => (at === undefined ? "" : local(at, zone)));
  return <><Field label="When it was smelled" name="at" type="datetime-local" defaultValue={start} max="9999-12-31T23:59" hint="Clock time at the site." />
    <fieldset className="radios"><legend>Is the time exact?</legend><label><input type="radio" name="exact" value="yes" required defaultChecked={exact === true} />Yes, within about 5 minutes</label><label><input type="radio" name="exact" value="no" defaultChecked={exact === false} />No, a rough time</label><small>Only exact times help put areas in order. The wind can turn within minutes.</small></fieldset></>;
}
export function ReportForm({ site, areas, report, events, mark, done }: { site: SiteRow; areas: Mark[]; report?: ReportRow; events?: [string, string][]; mark?: string; done?: () => void }) {
  const router = useRouter(), [spot, setSpot] = useState<Point | null>(report ? { x: report.x, y: report.y } : null), [round, setRound] = useState(0);
  return (
    <Form button={report ? "Save report" : "Add report"} className="with-map" action={async (v, f) => {
      const body = { at: v.at, exact: v.exact === "yes", ...need(spot), strength: num(v.strength), smell: v.smell, came: v.came, ref: v.ref, note: v.note };
      if (report) { await send(`/api/reports/${report.id}`, { ...body, ...(v.event && v.event !== report.event_id ? { event: v.event } : {}) }, "PATCH"); router.refresh(); done?.(); return "Saved."; }
      const out = await send<{ report: ReportRow }>("/api/reports", { siteId: site.id, ...body }); f.reset(); setSpot(null); setRound(round + 1); router.push(`/app/events/${out.report.event_id}`); return "Added.";
    }}>
      <Pick key={round} home zero={site} reach={site.reach} areas={areas.map((a) => ({ ...a, dim: true }))} start={report && { x: report.x, y: report.y }} mark={mark} onSpot={setSpot} says="Where it was smelled. We round it to about 100 meters and keep only that." />
      <div><When zone={site.zone} at={report?.at} exact={report ? !!report.exact : undefined} />
        <Choice label="How strong" name="strength" value={String(report?.strength ?? "")} options={strengths.map((s, i) => [i ? String(i) : "", s || "Not said"])} />
        <Choice label="Like what" name="smell" value={report?.smell || "Can't say"} options={[...new Set([...smells, ...(report?.smell ? [report.smell] : [])])].map((s) => [s, s])} />
        <Choice label="How it came in" name="came" value={report?.came ?? "phone"} options={Object.entries(cames)} />
        <Field label="Complaint number" name="ref" required={false} maxLength={80} defaultValue={report?.ref} hint="The agency's or your own. Leave names and phone numbers out." />
        <Long label="What they said" name="note" rows={2} value={report?.note} />
        {events && <Choice label="Smell event" name="event" value={report!.event_id} options={events} hint="Reports from one spell belong together." />}</div>
    </Form>
  );
}
export function NeighborForm({ token, site, areas }: { token: string; site: Pick2; areas: Mark[] }) {
  const [spot, setSpot] = useState<Point | null>(null), [sent, setSent] = useState(false), [start] = useState(() => nowAt(site.zone));
  if (sent) return <div className="sent"><h2>Thank you, your report is in</h2><p>The site&apos;s people will look at it with the wind at that time. If you smell it again later, send another. Each one helps.</p><button type="button" onClick={() => { setSpot(null); setSent(false); }}>Send another report</button></div>;
  return (
    <Form button="Send report" className="neighbor" action={async (v) => { await send(`/api/shared/${token}`, { at: v.at, exact: v.exact === "yes", ...need(spot), strength: num(v.strength), smell: v.smell, note: v.note }); setSent(true); }}>
      <Pick home gps zero={site} reach={site.reach} areas={areas} onSpot={setSpot} says="Where you noticed it. We keep it rounded to about 100 meters, so not your house." />
      <div><p data-part="field"><label htmlFor="n-at">When did you smell it?</label><input id="n-at" name="at" type="datetime-local" required defaultValue={start} max="9999-12-31T23:59" /></p>
        <fieldset className="radios"><legend>Is the time exact?</legend><label><input type="radio" name="exact" value="yes" required />Yes, within about 5 minutes</label><label><input type="radio" name="exact" value="no" />No, a rough time</label></fieldset>
        <Choice label="How strong?" name="strength" options={strengths.map((s, i) => [i ? String(i) : "", s || "I can't say"])} />
        <Choice label="What was it like?" name="smell" value="Can't say" options={smells.map((s) => [s, s])} />
        <Long label="Anything else?" name="note" rows={2} max={500} hint="Please don't write your name or phone number." /></div>
    </Form>
  );
}
type Pick2 = Spot & { reach: number; zone: string };

export function ActivityForm({ site, areas, row, done }: { site: SiteRow; areas: AreaRow[]; row?: ActivityRow; done?: () => void }) {
  const router = useRouter();
  return (
    <Form button={row ? "Save line" : "Add line"} className="cols" action={async (v, f) => {
      const body = { areaId: v.areaId, starts: v.starts, ends: v.ends, what: v.what };
      if (row) { await send(`/api/activity/${row.id}`, body, "PATCH"); router.refresh(); done?.(); return "Saved."; }
      await send("/api/activity", { siteId: site.id, ...body }); f.reset(); router.refresh(); return "Added.";
    }}>
      <Choice label="Area" name="areaId" value={row?.area_id} options={areas.map((a) => [a.id, a.name])} />
      <Field label="What was going on" name="what" maxLength={200} defaultValue={row?.what} placeholder="Aerators on" />
      <Field label="From" name="starts" type="datetime-local" max="9999-12-31T23:59" defaultValue={row ? local(row.starts, site.zone) : ""} />
      <Field label="Until" name="ends" type="datetime-local" max="9999-12-31T23:59" defaultValue={row ? local(row.ends, site.zone) : ""} />
    </Form>
  );
}
/** A list line with its own form behind a Change button. */
export function Editable({ kind, site, areas, marks, area, row, report, events, mark, name, kept }: { /** Part of a settled event, and this person is not an owner */ kept?: boolean; kind: "area" | "activity" | "report"; site: SiteRow; areas?: AreaRow[]; marks?: Mark[]; area?: AreaRow; row?: ActivityRow; report?: ReportRow; events?: [string, string][]; mark?: string; name: string }) {
  const [open, setOpen] = useState(false), id = (area ?? row ?? report)!.id, path = { area: "areas", activity: "activity", report: "reports" }[kind], close = () => setOpen(false);
  return <>
    <span className="row"><button type="button" className="quiet" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : "Change"}<span className="unseen"> {name}</span></button>
      {area && <Do path={`/api/areas/${id}`} method="PATCH" body={{ closed: !area.closed }}>{area.closed ? "Open again" : "Close area"}</Do>}
      {!kept && <Do path={`/api/${path}/${id}`} method="DELETE" confirm={`Delete ${name}${area ? " and the work logged on it" : ""}?`} then={kind === "report" ? `/app/events/${report!.event_id}` : "reload"}>Delete</Do>}</span>
    {open && <div className="edit">{area ? <AreaForm site={site} areas={marks!} area={area} done={close} /> : row ? <ActivityForm site={site} areas={areas!} row={row} done={close} /> : <ReportForm site={site} areas={marks!} report={report} events={kept ? undefined : events} mark={mark} done={close} />}</div>}
  </>;
}

export function SettleForm({ event, areas, me }: { event: EventRow; areas: [string, string][]; me: string }) {
  const router = useRouter(), [cause, setCause] = useState<Cause>(event.cause);
  return (
    <Form button="Save" className="settle" action={async (v) => { await send(`/api/events/${event.id}`, { cause, areaId: cause === "area" ? v.areaId : null, by: v.by ?? "", why: v.why, done: v.done, visit: v.visit }, "PATCH"); router.refresh(); return cause === "open" ? "Saved. Still open." : "Settled."; }}>
      <Long label="What the site visit found" name="visit" rows={2} value={event.visit} />
      <fieldset className="radios causes"><legend>What was the cause?</legend>{(Object.keys(causes) as Cause[]).map((c) => <label key={c}><input type="radio" name="cause" value={c} checked={cause === c} onChange={() => setCause(c)} />{causes[c]}</label>)}</fieldset>
      {cause === "area" && <Choice label="Which area" name="areaId" value={event.cause_area ?? areas[0]?.[0]} options={areas} />}
      {cause !== "open" && <Field label="Settled by" name="by" maxLength={80} defaultValue={event.settled_by || me} />}
      <Long label="Why" name="why" rows={2} value={event.why} hint={cause === "elsewhere" ? "Say what you saw and smelled. Please don't name another plant or business here." : undefined} />
      <Long label="What was done about it" name="done" rows={2} value={event.done} />
    </Form>
  );
}

/** Paste or open a file, correct the rows that could not be read, then add them all at once. */
export function PasteBox({ kind, site }: { kind: Sheet; site: SiteRow }) {
  const router = useRouter(), id = useId();
  const [text, setText] = useState(""), [rows, setRows] = useState<Row[] | null>(null), [empty, setEmpty] = useState(0), [say, setSay] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const [unit, setUnit] = useState<Unit>("mph"), [clock, setClock] = useState<Clock>("local"), [where, setWhere] = useState("");
  const how: How = useMemo(() => ({ zone: site.zone, clock, unit, zero: site }), [site, clock, unit]), cols = columns[kind], bad = rows?.filter((r) => r.problem).length ?? 0, thing = kind === "wind" ? "readings" : "reports";
  const look = (t: string) => { setSay(""); setError(""); if (kind === "wind" && !where) { setError("Say first where the wind was measured."); return; } const out = read(kind, t, how); setEmpty(out.empty); if (!out.rows.length) setError(out.empty ? "Every row was empty where the wind should be." : "There is nothing to read yet."); setRows(out.rows.length ? out.rows : null); };
  async function add() {
    setBusy(true); setError("");
    try {
      if (kind === "wind") { const all = toWind(rows!, how); for (let k = 0; k < all.length; k += 20_000) { await send("/api/wind", { siteId: site.id, onSite: where === "site", rows: all.slice(k, k + 20_000) }); if (all.length > 20_000) setSay(`Added ${Math.min(all.length, k + 20_000).toLocaleString("en-US")} of ${all.length.toLocaleString("en-US")}.`); } }
      else { const all = toReports(rows!, how); for (let k = 0; k < all.length; k += 2000) await send("/api/reports/import", { siteId: site.id, rows: all.slice(k, k + 2000) }); }
      setSay(`Added ${rows!.length.toLocaleString("en-US")} ${rows!.length === 1 ? thing.slice(0, -1) : thing}.`); setRows(null); setText(""); router.refresh();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const example = kind === "wind" ? "time, direction, speed\n2026-03-14 06:00, 225, 3.1\n2026-03-14 06:10, SW, 2.8" : "time, place, exact, strength, smell, came, ref\n2026-03-14 06:40, \"41.0121, -99.0098\", yes, 3, Rotten eggs, agency, AQ-1021";
  const shown = rows && [...rows.filter((r) => r.problem), ...rows.filter((r) => !r.problem)].slice(0, bad > 6 ? Math.min(bad, 100) : 6);
  return (
    <div className="paste">
      {!rows && <>
        {kind === "wind" && <div className="cols"><p data-part="field"><label htmlFor={`${id}-w`}>Where was it measured?</label><select id={`${id}-w`} value={where} onChange={(e) => setWhere(e.target.value)}><option value="">Pick one</option><option value="site">On our site</option><option value="away">Somewhere else, like an airport</option></select></p>
          <p data-part="field"><label htmlFor={`${id}-u`}>Speeds are in</label><select id={`${id}-u`} value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>{Object.keys(units).map((u) => <option key={u}>{u}</option>)}</select></p>
          <p data-part="field"><label htmlFor={`${id}-c`}>The station&apos;s clock</label><select id={`${id}-c`} value={clock} onChange={(e) => setClock(e.target.value as Clock)}><option value="local">Changes with summer time</option><option value="standard">Stays on standard time all year</option><option value="utc">Is on UTC</option></select></p></div>}
        {where === "away" && <p className="note">Wind from elsewhere can be drawn, but it won&apos;t rule any area in or out. In our test an airport about 12 miles away missed the right place about seven times in ten.</p>}
        <p data-part="field"><label htmlFor={`${id}-t`}>Paste rows from your {kind === "wind" ? "station's file" : "complaint log"}</label><textarea id={`${id}-t`} rows={6} value={text} placeholder={example} aria-describedby={`${id}-h`} onChange={(e) => setText(e.target.value)} /><small id={`${id}-h`}>Columns: {cols.join(", ")}. With a header row they can stand in any order.{kind === "wind" && " Direction is where the wind comes from, in degrees or letters."}</small></p>
        <p className="row"><button type="button" onClick={() => look(text)}>Read the rows</button><label className="button quiet file">Open a CSV file<input type="file" accept=".csv,.txt,.dat,text/csv,text/plain" className="unseen" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; if (f.size > 12e6) { setError("That file is over 12 MB. Split it by year."); return; } const t = await f.text(); if (t.includes("\u0000")) { setError("That is not a text file. In Excel, use Save As and choose CSV."); return; } if (t.length < 200_000) setText(t); look(t); }} /></label></p></>}
      {rows && <>
        <p role="status">{rows.length.toLocaleString("en-US")} {rows.length === 1 ? "row" : "rows"} read{empty ? `, ${empty.toLocaleString("en-US")} empty ones passed over` : ""}. {bad ? `${bad.toLocaleString("en-US")} need${bad === 1 ? "s" : ""} a correction.` : "All of them are ready."}{rows.length > shown!.length && (bad ? "" : " These are the first few.")}</p>
        <ul className="rows plain">{shown!.map((r) => <li key={r.at} data-bad={!!r.problem || undefined}>
          {r.problem && <p className="problem">Row {r.at}: {r.problem}.</p>}
          <div className="cells">{cols.map((c) => <label key={c}><span>{c}</span><input value={r.cells[c]} onChange={(e) => setRows(rows.map((x) => (x.at === r.at ? check(kind, [{ ...x, cells: { ...x.cells, [c]: e.target.value } }], how)[0]! : x)))} /></label>)}</div>
          <button type="button" className="quiet" onClick={() => { const left = rows.filter((x) => x.at !== r.at); setRows(left.length ? left : null); }}>Leave out<span className="unseen"> row {r.at}</span></button></li>)}</ul>
        <p className="row"><button type="button" disabled={busy || bad > 0} onClick={add}>{busy ? "Adding…" : `Add ${rows.length.toLocaleString("en-US")} ${rows.length === 1 ? thing.slice(0, -1) : thing}`}</button>{bad > 1 && <button type="button" className="quiet" onClick={() => { const left = rows.filter((x) => !x.problem); setRows(left.length ? left : null); }}>Leave out all {bad.toLocaleString("en-US")} bad rows</button>}<button type="button" className="quiet" onClick={() => setRows(null)}>Back to the text</button></p></>}
      <p role="alert" data-part="error">{error}</p><p role="status" data-part="note">{say}</p>
    </div>
  );
}
export function WindOut({ site }: { site: SiteRow }) {
  const router = useRouter();
  return <Form button="Take out these days" className="cols" action={async (v) => { const out = await send<{ deleted: number }>("/api/wind", { siteId: site.id, from: v.from, to: v.to }, "DELETE"); router.refresh(); return `${out.deleted.toLocaleString("en-US")} readings taken out.`; }}><Field label="First day" name="from" type="date" /><Field label="Last day" name="to" type="date" /></Form>;
}
export type { Came, Kind };
