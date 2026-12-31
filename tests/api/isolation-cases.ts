import { type Person, upload } from "./helpers";

/** A site as the form sends it. */
export const site = (name: string) => ({ name, lat: 41, lon: -99, reach: 800, zone: "America/Chicago" });
const made = async (p: Person) => {
  // One site for each person: the trial has room for two.
  const { sites } = await p.ok("GET", "/api/sites"); if (sites[0]) return sites[0].id as string;
  return (await p.ok("POST", "/api/sites", site("SECRET-A Landfill"))).site.id as string;
};
let n = 0;
const area = async (p: Person) => (await p.ok("POST", "/api/areas", { siteId: await made(p), name: `SECRET-A ${++n}`, kind: "gas", x: 100, y: 100, width: 60 })).area.id as string;
const report = async (p: Person) => (await p.ok("POST", "/api/reports", { siteId: await made(p), at: "2026-03-14T06:40", exact: true, x: 900, y: 300, came: "phone", note: "SECRET-A" })).report as { id: string; event_id: string };

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.csv", "a,b"))).file.id}` },
  "/api/sites/[id]": { make: async (p) => `/api/sites/${await made(p)}`, change: { name: "stolen" } },
  "/api/sites/[id]/log": { make: async (p) => `/api/sites/${await made(p)}/log` },
  "/api/areas/[id]": { make: async (p) => `/api/areas/${await area(p)}`, change: { name: "stolen" } },
  "/api/reports/[id]": { make: async (p) => `/api/reports/${(await report(p)).id}`, change: { note: "stolen" } },
  "/api/activity/[id]": { make: async (p) => `/api/activity/${(await p.ok("POST", "/api/activity", { siteId: await made(p), areaId: await area(p), starts: "2026-03-14T04:00", ends: "2026-03-14T07:00", what: "SECRET-A" })).activity.id}`, change: { what: "stolen" } },
  "/api/events/[id]": { make: async (p) => `/api/events/${(await report(p)).event_id}`, change: { cause: "elsewhere", by: "stolen" } },
  "/api/events/[id]/paper": { make: async (p) => `/api/events/${(await report(p)).event_id}/paper` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
