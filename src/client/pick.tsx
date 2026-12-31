"use client";
import { useId, useState } from "react";
import { MILE, readSpot, rounded, showSpot, type Spot, toMap, toSpot, whereIs } from "@/engine/geo";
import type { Point } from "@/engine/trace";
import { type Mark, SmellMap } from "./map";

/** A spot by clicking the map, by coordinates copied from a map app, or by the phone's own place. All three end in the same box, so none needs a mouse. */
export function Pick({ zero, reach, areas, start, home, gps, mark = "", onSpot, says }: { zero: Spot; reach: number; areas: Mark[]; start?: Point; /** Rounds to the grid, for people's homes */ home?: boolean; gps?: boolean; mark?: string; onSpot: (p: Point | null) => void; says: string }) {
  const fix = (p: Point) => (home ? rounded(p) : p), id = useId();
  const [text, setText] = useState(start ? showSpot(toSpot(start, zero)) : ""), [spot, setSpot] = useState<Point | null>(start ?? null), [say, setSay] = useState(""), [miles, setMiles] = useState(start && Math.hypot(start.x, start.y) > 1.4 * MILE ? 3 : 1);
  const put = (p: Point, words?: string) => { const q = fix(p); setSpot(q); onSpot(q); setText(words ?? showSpot(toSpot(q, zero))); };
  const half = home ? Math.max(miles * MILE * 1.35, reach * 1.5) : reach * 1.5;
  function locate() {
    if (!navigator.geolocation) { setSay("This phone or browser can't give its place. Tap the map instead."); return; }
    setSay("Asking your phone…");
    navigator.geolocation.getCurrentPosition(
      (g) => { const p = toMap({ lat: g.coords.latitude, lon: g.coords.longitude }, zero); if (Math.hypot(p.x, p.y) > 16_000) { setSay("Your phone says you are more than 10 miles from the site. Tap the map where you noticed the smell."); return; } if (Math.hypot(p.x, p.y) > 1.4 * MILE) setMiles(Math.hypot(p.x, p.y) > 4 * MILE ? 10 : 3); put(p); setSay("Got it, rounded to about 100 meters."); },
      () => setSay("Your phone didn't give its place. Tap the map instead."), { timeout: 10_000 });
  }
  return (
    <div className="pick">
      {gps && <p className="tap">Tap the map where you noticed it, or use your phone&apos;s place. The pale circle is the site.</p>}
      <div className="pick-map"><SmellMap reach={reach} half={half} areas={areas} reports={spot && home ? [{ ...spot, id: "me", mark, name: "The spot" }] : []} label="" onPick={(p) => { setSay(""); put(p); }} >
      </SmellMap>
        {home && <p className="zoom" role="group" aria-label="How much the map shows">{[1, 3, 10].map((m) => <button key={m} type="button" className="quiet" aria-pressed={miles === m} onClick={() => setMiles(m)}>{m} {m === 1 ? "mile" : "miles"}</button>)}</p>}</div>
      <p data-part="field"><label htmlFor={id}>Latitude, longitude</label><input id={id} value={text} inputMode="text" autoComplete="off" aria-describedby={`${id}-h`} onChange={(e) => { setText(e.target.value); const s = readSpot(e.target.value); if (s) { const q = fix(toMap(s, zero)); setSpot(q); onSpot(q); } else { setSpot(null); onSpot(null); } }} /><small id={`${id}-h`}>{says}</small></p>
      {gps && <button type="button" className="quiet" onClick={locate}>Use my phone&apos;s place</button>}
      <p role="status" className="small">{say || (spot ? `Marked ${whereIs(spot)}.` : text ? "Write two numbers, like 41.0052, -99.0113." : "")}</p>
    </div>
  );
}
