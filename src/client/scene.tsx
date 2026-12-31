import { join, type Smelled, wayBack } from "@/engine/join";
import { headline } from "@/engine/say";
import type { Area, Wind } from "@/engine/trace";
import { type Mark, SmellMap } from "./map";

/** A made-up site. The sums are the product's own, worked out again at every move. */
const MIN = 60_000;
export const areas: (Area & { name: string; mark: string })[] = [["Working face", 500, 240, 75], ["Leachate pond", -470, -390, 55], ["Flare", 540, -370, 25], ["Compost pad", 160, 480, 65]].map(([name, x, y, half], i) => ({ id: String(i), name: name as string, mark: "ABCD"[i]!, at: { x: x as number, y: y as number }, half: half as number }));
const homes: Smelled[] = [[880, 360, 0], [520, 740, 35], [-360, 820, 70]].map(([x, y, m], i) => ({ id: String(i), at: { x: x!, y: y! }, t: (120 + m!) * MIN, blur: 40, exact: true }));
const at = ["6:10 am", "6:45 am", "7:20 am"];
/** The wind swings 60 degrees between 5:50 and 7:10, so the three reports look back along different ways. */
const windAt = (from: number, speed: number): Wind[] => Array.from({ length: 24 }, (_, k) => ({ t: k * 10 * MIN, from: (from + Math.max(0, Math.min(1, (k - 10) / 8)) * -60 + 360) % 360, speed }));
export const name = (id: string) => areas[+id]!.name;
export function scene(from: number, speed: number, count: number) {
  const wind = windAt(from, speed), reports = homes.slice(0, count), j = join(reports, areas, wind, true);
  return { j, ways: reports.map((r) => wayBack(r, wind, { far: 2300 })), marks: areas.map((a): Mark => ({ id: a.id, ...a.at, mark: a.mark, name: a.name, width: a.half * 2, best: j.first === a.id })), pins: reports.map((r, i): Mark => ({ id: r.id, ...r.at, mark: String(i + 1), name: `Report ${i + 1}, ${at[i]}` })) };
}
export type Scene = ReturnType<typeof scene>;
export const START = { from: 258, speed: 2.5 };
/** The same morning with one, two and three reports. Nothing here moves, so it is drawn on the server. */
export function Adding() {
  return <ol className="plain adding">{[1, 2, 3].map((n) => scene(START.from, START.speed, n)).map((s, i) => <li key={i}><SmellMap reach={760} half={1330} tall={0.9} areas={s.marks} reports={s.pins} ways={s.ways} label="" className="tight" /><h3>{["6:10 am, one call", "6:45 am, a second", "7:20 am, a third"][i]}</h3><p>{headline(s.j, name)}</p></li>)}</ol>;
}
