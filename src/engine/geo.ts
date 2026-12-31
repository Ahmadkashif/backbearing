import type { Point } from "./trace.ts";
export type Spot = { lat: number; lon: number };
const KY = 111_000, kx = (lat: number) => 111_320 * Math.cos((lat * Math.PI) / 180);
export const toMap = (s: Spot, zero: Spot): Point => ({ x: (s.lon - zero.lon) * kx(zero.lat), y: (s.lat - zero.lat) * KY });
export const toSpot = (p: Point, zero: Spot): Spot => ({ lat: zero.lat + p.y / KY, lon: zero.lon + p.x / kx(zero.lat) });

/** People's homes are rounded to this grid before anything is saved. */
export const GRID = 100, BLUR = 40;
export const rounded = (p: Point): Point => ({ x: Math.round(p.x / GRID) * GRID + 0, y: Math.round(p.y / GRID) * GRID + 0 });

/** "39.7392, -104.9903", as map apps copy it. With letters for the halves too. */
export function readSpot(text: string): Spot | null {
  const m = /^\s*([+-]?\d{1,2}(?:\.\d+)?)\s*°?\s*([NS])?\s*[,;\s]\s*([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([EW])?\s*$/i.exec(text.replace(/[()]/g, "").replace(/\u2212/g, "-"));
  if (!m) return null;
  const lat = +m[1]! * (m[2]?.toUpperCase() === "S" ? -1 : 1), lon = +m[3]! * (m[4]?.toUpperCase() === "W" ? -1 : 1);
  return Math.abs(lat) <= 75 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}
export const showSpot = (s: Spot) => `${s.lat.toFixed(4)}, ${s.lon.toFixed(4)}`;

const points = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
const short = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
export const compass = (deg: number) => points[Math.round((((deg % 360) + 360) % 360) / 45) % 8]!;
export const compassOf = (s: string): number | null => { const i = short.indexOf(s.trim().toUpperCase()); return i < 0 ? null : i * 22.5; };
export const bearing = (p: Point) => ((Math.atan2(p.x, p.y) * 180) / Math.PI + 360) % 360;
export const FOOT = 0.3048, MILE = 1609.344, MPH = 0.44704;
export const mph = (ms: number) => { const v = ms / MPH; return v < 10 ? +v.toFixed(1) : Math.round(v); };
export const far = (m: number) => (m < 300 ? `${(Math.round(m / FOOT / 50) * 50).toLocaleString("en-US")} feet` : `${(m / MILE).toFixed(1)} miles`);
export const whereIs = (p: Point) => (Math.hypot(p.x, p.y) < 60 ? "at the middle of the site" : `${far(Math.hypot(p.x, p.y))} ${compass(bearing(p))} of the middle of the site`);
