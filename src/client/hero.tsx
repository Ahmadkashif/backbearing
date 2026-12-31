"use client";
import { useMemo, useState } from "react";
import { compass, mph } from "@/engine/geo";
import { headline } from "@/engine/say";
import { SmellMap } from "./map";
import { areas, name, type Scene, scene, START } from "./scene";

/** The server hands over the first picture, so a phone works nothing out until somebody moves the wind. */
export function Hero({ first }: { first: Scene }) {
  const [from, setFrom] = useState(START.from), [speed, setSpeed] = useState(START.speed), { j, ways, marks, pins } = useMemo(() => (from === START.from && speed === START.speed ? first : scene(from, speed, 3)), [from, speed, first]);
  return (
    <div className="hero-live">
      <SmellMap low reach={760} half={1330} tall={0.86} areas={marks} reports={pins} ways={ways} className="hero-map tight" label={`A made-up landfill with four areas and three smell reports. ${headline(j, name)}`} wind={{ from, text: `From the ${compass(from)} at 5:50, the ${compass(from + 300)} by 7:10` }} />
      <div className="hero-dials">
        <p className="dial"><label htmlFor="h-from">Turn the wind at 5:50</label><output htmlFor="h-from">from the {compass(from)}</output><input id="h-from" type="range" min={0} max={359} step={1} value={from} aria-valuetext={`From the ${compass(from)}, ${from} degrees`} onChange={(e) => setFrom(+e.target.value)} /></p>
        <p className="dial"><label htmlFor="h-speed">Wind speed</label><output htmlFor="h-speed">{mph(speed)} mph</output><input id="h-speed" type="range" min={0.6} max={8} step={0.1} value={speed} aria-valuetext={`${mph(speed)} miles an hour`} onChange={(e) => setSpeed(+e.target.value)} /></p>
        <div className="hero-says"><p role="status">{headline(j, name)}</p><ul className="plain">{areas.map((a) => { const f = j.fits.find((x) => x.id === a.id)!; return <li key={a.id} data-none={!f.fits || undefined}><span className="letter">{a.mark}</span>{a.name} <b>{f.fits} of {f.of}</b></li>; })}</ul></div>
      </div>
    </div>
  );
}
