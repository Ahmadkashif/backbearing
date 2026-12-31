import { readdirSync, readFileSync } from "node:fs";
import { join as path } from "node:path";
import { expect, it } from "vitest";
import { product } from "@config";
import { join, type Smelled } from "@/engine/join";
import { cautions, headline, sayWind } from "@/engine/say";
import type { Wind } from "@/engine/trace";

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(path(dir, f.name)) : /\.tsx?$/.test(f.name) ? [path(dir, f.name)] : []));

it("the answer names nothing but the areas it was given, and never calls one the source", () => {
  const names = ["Area one", "Area two", "Area three"], ok = new Set("There is no wind on record for the time of these reports so nothing can be said about where air came from doesn't fit any your mapped areas this fits best It too close to call between and but not clearly ahead half some or all".toLowerCase().split(" "));
  const areas = names.map((_, i) => ({ id: String(i), at: { x: [500, -400, 50][i]!, y: [100, -300, 600][i]! }, half: 40 }));
  for (let from = 0; from < 360; from += 20) for (const speed of [0.2, 2, 6]) for (const n of [1, 2, 3]) {
    const wind: Wind[] = Array.from({ length: 30 }, (_, k) => ({ t: k * 600_000, from: from + (k % 4) * 15, speed })), reports: Smelled[] = [[300, 800], [-700, 200], [100, -900]].slice(0, n).map(([x, y], i) => ({ id: String(i), at: { x: x!, y: y! }, t: 1.7e7 - i * 1.2e6, blur: 40, exact: true })), j = join(reports, areas, wind, true), said = headline(j, (id) => names[+id]!);
    const rest = names.reduce((t, a) => t.replaceAll(a, ""), said).toLowerCase().replace(/\d+|[.,]/g, " ").split(/\s+/).filter(Boolean);
    expect(rest.filter((w) => !ok.has(w) && !["report", "even", "of", "mapped", "area", "the", "wind", "it", "is", "clear"].includes(w)), said).toEqual([]);
    expect([said, ...cautions(j, n), sayWind(j.wind)].join(" ")).not.toMatch(/\bsource\b|\bcaus|guilty|responsible|%/i);
  }
});
it("no screen in the product calls an area a source or promises proof", () => {
  for (const f of [...files("src/app/app"), ...files("src/app/s"), ...files("src/client"), ...files("src/product"), "src/engine/say.ts"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/\b(the|likely|probable) source\b|pinpoint|guarantee/i);
});
it("the test's numbers are the same wherever they are printed", () => {
  const home = readFileSync("src/app/(site)/page.tsx", "utf8"), method = readFileSync("src/app/(site)/method/page.tsx", "utf8"), lead = readFileSync("tools/test/result-lead.txt", "utf8");
  for (const t of ["27", "21"]) { expect(home).toContain(t); expect(method).toContain(t); }
  expect(method).toMatch(/14 of 17/); expect(method).toMatch(/13 of 14/); expect(lead).toMatch(/17/);
});
it("prices on the page come from the plans", () => { expect(product.plans.map((p) => p.yearly)).toEqual(product.plans.map((p) => p.monthly * 12)); expect(readFileSync("src/app/(site)/pricing/page.tsx", "utf8")).toContain("product.plans"); });
