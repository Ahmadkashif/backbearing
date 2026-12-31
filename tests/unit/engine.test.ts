import { describe, expect, it } from "vitest";
import { instant, local, readTime } from "@/engine/clock";
import { compass, readSpot, rounded, toMap, toSpot, whereIs } from "@/engine/geo";
import { join, type Joined, type Smelled, wayBack } from "@/engine/join";
import { cautions, headline } from "@/engine/say";
import { settled } from "@/engine/settings";
import { type Area, trace, type Wind } from "@/engine/trace";

const MIN = 60_000, T = Date.UTC(2026, 2, 14, 12);
const steady = (from: number, speed: number, hours = 4): Wind[] => Array.from({ length: hours * 6 }, (_, k) => ({ t: T - hours * 60 * MIN + k * 10 * MIN, from, speed }));
const area = (id: string, x: number, y: number, half = 40): Area => ({ id, at: { x, y }, half });
const smelled = (id: string, x: number, y: number, more: Partial<Smelled> = {}): Smelled => ({ id, at: { x, y }, t: T, blur: 40, exact: true, ...more });
const names: Record<string, string> = { w: "West pond", e: "East face", n: "North slope" }, name = (id: string) => names[id]!;
const west = area("w", -500, 0), east = area("e", 500, 0), north = area("n", 0, 500);

describe("one report", () => {
  for (const [from, ways] of [[270, [-1, 0]], [90, [1, 0]], [0, [0, 1]], [180, [0, -1]], [225, [-0.707, -0.707]]] as const)
    it(`goes back into a wind from the ${compass(from)}`, () => {
      const end = wayBack(smelled("r", 0, 0), steady(from, 3), { minutes: 10 }).at(-1)!, far = Math.hypot(end.x, end.y);
      expect(far).toBeCloseTo(1800, 0); expect(end.x / far).toBeCloseTo(ways[0], 2); expect(end.y / far).toBeCloseTo(ways[1], 2);
    });
  it("fits what lies into the wind and not what lies behind", () => {
    const out = trace(smelled("r", 0, 0), [west, east], steady(270, 3), settled);
    expect(out.map((a) => a.fits)).toEqual([true, false]); expect(out[0]!.travel).toBeCloseTo(500 / 3 / 60, 0);
  });
  it("follows a wind that turned on the way", () => {
    // South wind for the last five minutes, west wind before.
    const wind = [...steady(270, 3).filter((w) => w.t < T - 5 * MIN), { t: T - 5 * MIN, from: 180, speed: 3 }];
    const out = trace(smelled("r", 0, 0), [area("bend", -900, -900), area("straight", -900, 0)], wind, settled);
    expect(out[0]!.share).toBeGreaterThan(out[1]!.share);
  });
  it("only rules in or out, whatever the wind", () => {
    for (let from = 0; from < 360; from += 15) { const j = join([smelled("a", 0, 0)], [west, east, north], steady(from, 3), true); expect([j.why, j.first, j.ordered]).toEqual(["one-report", null, false]); expect(headline(j, name)).not.toMatch(/best|clearly/); }
  });
});

describe("several reports", () => {
  const two = [smelled("a", 300, -300), smelled("b", 300, 300, { t: T - 60 * MIN })];
  // From the northwest at noon, from the southwest an hour before: both ways pass the west pond.
  const swing: Wind[] = [...steady(233, 3).filter((w) => w.t < T - 50 * MIN), ...steady(307, 3).filter((w) => w.t >= T - 50 * MIN)].map((w) => ({ ...w, from: w.t < T - 50 * MIN ? 249 : 291 }));
  it("put the area first where the ways cross", () => {
    const j = join(two, [west, east, north, area("s", 0, -500)], swing, true);
    expect(j.first).toBe("w"); expect(headline(j, name)).toBe("West pond fits these reports best. The wind fits it for 2 of 2 reports.");
  });
  it("call twins too close", () => {
    const j = join(two, [west, area("n", -500, 5)], swing, true);
    expect(j.first).toBeNull(); expect(headline(j, name)).toMatch(/^It is too close to call between .+ and .+\.$/);
  });
  it("never put first an area that fewer reports fit", () => {
    let seen = 0;
    for (let from = 0; from < 360; from += 5) for (const speed of [0.6, 1.5, 3, 6]) {
      const j = join([...two, smelled("c", -100, 700)], [west, east, north, area("s", 100, -450)], steady(from, speed), true);
      if (!j.first) continue; seen++;
      const fits = j.fits.find((f) => f.id === j.first)!.fits; expect(fits).toBe(Math.max(...j.fits.map((f) => f.fits))); expect(fits * 2).toBeGreaterThanOrEqual(j.used.length);
    }
    expect(seen).toBeGreaterThan(20);
  });
  it("say so when nothing on the site fits", () => {
    const j = join([smelled("a", 700, 100), smelled("b", 700, -100)], [west, area("n", -400, 200)], steady(90, 3), true);
    expect([j.first, headline(j, name)]).toEqual([null, "The wind doesn't fit any of your mapped areas for these reports."]);
  });
  it("don't depend on the order they came in", () => { const a = [west, east, north]; expect(join(two.toReversed(), a, swing, true).fits).toEqual(join(two, a, swing, true).fits); });
});

describe("what it won't answer", () => {
  const a = [west, east], two = [smelled("a", 0, 100), smelled("b", 0, -200)], wind = steady(270, 3);
  const cases: [string, Joined, string, RegExp | null][] = [
    ["no reports", join([], a, wind, true), "no-reports", null],
    ["no wind", join(two, a, [], true), "no-wind", null],
    ["old wind", join(two, a, [{ t: T - 300 * MIN, from: 270, speed: 3 }], true), "no-wind", null],
    ["wind from an airport", join(two, a, wind, false), "away", /seven times in ten/],
    ["no areas", join(two, [], wind, true), "no-areas", null],
    ["rough times", join(two.map((r) => ({ ...r, exact: false })), a, wind, true), "rough", /No report has an exact time/],
    ["one spot", join([two[0]!, { ...two[0]!, id: "c" }], a, wind, true), "one-spot", /same spot/],
    ["one report", join([two[0]!], a, wind, true), "one-report", /less than half the time/],
  ];
  for (const [what, j, why, warns] of cases) it(what, () => { expect([j.why, j.first, j.close]).toEqual([why, null, []]); expect(headline(j, name).length).toBeGreaterThan(20); if (warns) expect(cautions(j, 2).join(" ")).toMatch(warns); });
  it("warns of still air, turning wind and far reports", () => {
    expect(cautions(join(two, a, steady(270, 0.3), true), 2).join(" ")).toMatch(/nearly still/);
    expect(cautions(join(two, a, steady(0, 3).map((w, k) => ({ ...w, from: (k % 3) * 120 })), true), 2).join(" ")).toMatch(/turned a lot/);
    expect(cautions(join([smelled("a", 5000, 0), smelled("b", 5000, 400)], [area("w", 0, 0), area("e", 100, 0)], wind, true), 2).join(" ")).toMatch(/far off/);
  });
  it("leaves a rough time out when others are exact", () => { const j = join([...two, smelled("c", 0, 600, { exact: false })], a, wind, true); expect(j.used).toEqual(["a", "b"]); expect(cautions(j, 3).join(" ")).toMatch(/1 report is left out/); });
});

describe("places and clocks", () => {
  const zero = { lat: 41, lon: -99 };
  it("goes to the map and back", () => { const p = toMap(toSpot({ x: 1234, y: -567 }, zero), zero); expect([Math.round(p.x), Math.round(p.y)]).toEqual([1234, -567]); });
  it("reads coordinates as people copy them", () => {
    for (const t of ["41.0052, -99.0113", "(41.0052, -99.0113)", "41.0052° N, 99.0113° W", "41.0052 -99.0113", "41.0052, \u221299.0113"]) expect(readSpot(t)).toEqual({ lat: 41.0052, lon: -99.0113 });
    for (const t of ["", "41.0052", "north field", "95, 10", "41, 200"]) expect(readSpot(t)).toBeNull();
  });
  it("rounds homes to 100 meters", () => { expect(rounded({ x: 849, y: -851 })).toEqual({ x: 800, y: -900 }); expect(Object.is(rounded({ x: -20, y: 0 }).x, 0)).toBe(true); });
  it("says where in plain words", () => { expect(whereIs({ x: 1609.344, y: 0 })).toBe("1.0 miles east of the middle of the site"); expect(whereIs({ x: 0, y: 0 })).toBe("at the middle of the site"); });
  it("knows summer time, station clocks and the hour that is not there", () => {
    const z = "America/Chicago";
    expect(instant("2026-07-04T06:15", z)).toBe(Date.UTC(2026, 6, 4, 11, 15)); expect(instant("2026-01-04T06:15", z)).toBe(Date.UTC(2026, 0, 4, 12, 15));
    expect(instant("2026-07-04T06:15", z, "standard")).toBe(Date.UTC(2026, 6, 4, 12, 15)); expect(instant("2026-07-04T06:15", z, "utc")).toBe(Date.UTC(2026, 6, 4, 6, 15));
    expect(instant("2026-03-08T02:30", z)).toBeNull(); expect(instant("2026-11-01T01:30", z)).toBe(Date.UTC(2026, 10, 1, 6, 30));
    expect(local(Date.UTC(2026, 6, 4, 11, 15), z)).toBe("2026-07-04T06:15");
  });
  it("reads the dates that loggers and spreadsheets write", () => {
    for (const t of ["2026-03-14 06:40", "2026-03-14T06:40:00", "3/14/2026 6:40", "03/14/26 6:40 AM", "2026/3/14 06:40:30"]) expect(readTime(t)).toBe("2026-03-14T06:40");
    expect(readTime("3/14/2026 6:40 pm")).toBe("2026-03-14T18:40"); expect(readTime("3/14/2026 12:05 am")).toBe("2026-03-14T00:05");
    for (const t of ["", "yesterday", "2026-02-30 06:40", "2026-03-14", "14/14/2026 6:40", "3/14/2026 25:00"]) expect(readTime(t)).toBeNull();
  });
});
