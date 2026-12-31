import { expect, it } from "vitest";
import { type How, read, toReports, toWind } from "@/product/paste";

const how: How = { zone: "America/Chicago", clock: "local", unit: "mph", zero: { lat: 41, lon: -99 } };
const says = (kind: "wind" | "reports", text: string, h = how) => read(kind, text, h).rows.map((r) => r.problem);

it("reads wind in each unit and on each clock", () => {
  const t = "2026-07-04 06:00, 225, 10";
  for (const [unit, ms] of [["mph", 4.47], ["m/s", 10], ["km/h", 2.778], ["knots", 5.144]] as const) expect(toWind(read("wind", t, { ...how, unit }).rows, { ...how, unit })[0]![2]).toBeCloseTo(ms, 2);
  for (const [clock, hour] of [["local", 11], ["standard", 12], ["utc", 6]] as const) expect(toWind(read("wind", t, { ...how, clock }).rows, { ...how, clock })[0]![0]).toBe(Date.UTC(2026, 6, 4, hour));
});
it("reads a logger's file: lines above the header, units below it, columns in any order, empty readings", () => {
  const { rows, empty } = read("wind", '"TOA5","Station 4"\n"Timestamp","WS","Wind Dir"\n"TS","mph","deg"\n"2026-03-14 06:00:00",3.1,225\n"2026-03-14 06:10:00","NAN","NAN"\n"2026-03-14 06:20:00",0,\n"2026-03-14 06:30:00",2,360', how);
  expect([empty, rows.map((r) => r.problem)]).toEqual([1, ["", "", ""]]);
  expect(toWind(rows, how).map((w) => [w[1], w[2]])).toEqual([[225, 1.386], [0, 0], [0, 0.894]]);
});
it("reads date and time in two columns, tabs, semicolons and letters for the direction", () => {
  expect(toWind(read("wind", "date\ttime\tdirection\tspeed\n3/14/2026\t6:00 AM\tSSW\t4", how).rows, how)[0]!.slice(1)).toEqual([202.5, 1.788]);
  expect(says("wind", "time;direction;speed\n2026-03-14 06:00;90;4")).toEqual([""]);
});
it("says what is wrong with a wind row", () => {
  for (const [t, words] of [["soon, 90, 4", /not a date and time/], ["2026-03-08 02:30, 90, 4", /clocks jumped/], ["2026-03-14 06:00, 400, 4", /not a direction/], ["2026-03-14 06:00, 90, fast", /not a wind speed/], ["2026-03-14 06:00, 90, 400", /Check the unit/], ["2099-01-01 06:00, 90, 4", /not come yet/]] as const) expect(says("wind", t)[0]).toMatch(words);
});
it("reads reports, with place in one column or two", () => {
  const { rows } = read("reports", 'time,lat,lon,exact,strength,description,received by,complaint number,comments\n2026-03-14 06:40,41.009,-99,yes,3,Rotten eggs,agency,AQ-1021,"Bad, all morning"', how);
  expect(rows[0]!.problem).toBe("");
  expect(toReports(rows, how)[0]).toMatchObject({ at: "2026-03-14T06:40", exact: true, y: expect.closeTo(999, 0), strength: 3, smell: "Rotten eggs", came: "agency", ref: "AQ-1021", note: "Bad, all morning" });
  expect(toReports(read("reports", '2026-03-14 06:40, "41.009, -99", no', how).rows, how)[0]).toMatchObject({ exact: false, strength: null, came: "other" });
});
it("says what is wrong with a report row", () => {
  const row = (place: string, exact: string, strength: string, came: string) => says("reports", `time,place,exact,strength,came\n2026-03-14 06:40,"${place}",${exact},${strength},${came}`)[0];
  expect(row("41.009, -99", "yes", "3", "phone")).toBe("");
  expect(row("Elm Street", "yes", "3", "phone")).toMatch(/not a latitude/); expect(row("42, -99", "yes", "3", "phone")).toMatch(/more than 10 miles/); expect(row("41.009, -99", "maybe", "3", "phone")).toMatch(/not yes or no/); expect(row("41.009, -99", "yes", "7", "phone")).toMatch(/1 to 5/); expect(row("41.009, -99", "yes", "3", "owl")).toMatch(/not a way it came in/);
});
