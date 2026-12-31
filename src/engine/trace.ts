/** Which mapped areas could the wind have carried a smell from? Plain sums on a flat map in meters: x east, y north. */
export type Point = { x: number; y: number };
/** One wind reading. `from` is the direction it blows from, degrees clockwise from north. It holds until the next one. */
export type Wind = { t: number; from: number; speed: number };
export type Area = { id: string; at: Point; /** Half the area's width, meters */ half: number };
export type Report = { at: Point; t: number; /** How far off the spot may be, meters */ blur?: number };
export type Settings = {
  /** Sideways spread for each meter traveled */ spread: number;
  /** Extra wandering of light wind, meters a second */ wander: number;
  /** Minutes before the report that count as "when it was smelled" */ minutes: number;
  /** How quickly smell thins with distance: 0 not at all, 1 like spread, 2 like spread and height */ thin: number;
  /** An area fits when the air from it passed within this many spreads */ near: number;
  /** Farthest back in time, minutes */ back: number;
};
export type Trace = { id: string; /** Share of the traced smell, if every area gave off the same */ share: number; /** Closest pass, in spreads. Small is close */ miss: number; fits: boolean; /** Minutes the air took from there at the closest pass */ travel: number | null; distance: number };

const STEP = 60_000;

/** Wind as a push in meters a second, east and north, for each minute from `from` to `to`. Null where there is no reading within `hold`. */
export function pushes(wind: Wind[], from: number, to: number, hold = 90 * STEP): (Point | null)[] {
  const out: (Point | null)[] = []; let k = -1;
  for (let t = from; t < to; t += STEP) {
    while (k + 1 < wind.length && wind[k + 1]!.t <= t) k++;
    const w = wind[k], a = w && (w.from * Math.PI) / 180;
    out.push(w && t - w.t < hold ? { x: -w.speed * Math.sin(a!), y: -w.speed * Math.cos(a!) } : null);
  }
  return out;
}

/** Follows the air back from the report, minute by minute, and looks how near it came to each area. */
export function trace(report: Report, areas: Area[], wind: Wind[], s: Settings): Trace[] {
  const start = report.t - (s.back + s.minutes) * STEP, push = pushes(wind, start, report.t), n = push.length;
  const sum = areas.map(() => 0), miss = areas.map(() => Infinity), travel = areas.map((): number | null => null);
  for (let end = n; end > n - s.minutes; end--) {
    let x = report.at.x, y = report.at.y, path = 0;
    for (let k = end - 1, age = 0; k >= 0 && age < s.back; k--, age++) {
      const p = push[k]; if (!p) break;
      // Short steps, so that fast wind doesn't jump over an area.
      const speed = Math.hypot(p.x, p.y), parts = Math.max(1, Math.ceil((speed * 60) / 15));
      for (let j = 0; j < parts; j++) {
        x -= (p.x * 60) / parts; y -= (p.y * 60) / parts; path += (speed * 60) / parts;
        const secs = age * 60 + ((j + 1) * 60) / parts, wide2 = (s.spread * path) ** 2 + (s.wander * secs) ** 2 + (report.blur ?? 0) ** 2;
        areas.forEach((a, i) => {
          const w2 = wide2 + a.half ** 2, d2 = (a.at.x - x) ** 2 + (a.at.y - y) ** 2, m = Math.sqrt(d2 / w2);
          if (m < miss[i]!) { miss[i] = m; travel[i] = secs / 60; }
          sum[i]! += (Math.exp(-d2 / (2 * w2)) / w2 ** ((1 + s.thin) / 2)) * (60 / parts);
        });
      }
    }
  }
  const all = sum.reduce((a, b) => a + b, 0);
  return areas.map((a, i) => ({ id: a.id, share: all ? sum[i]! / all : 0, miss: miss[i]!, fits: miss[i]! <= s.near, travel: travel[i]!, distance: Math.hypot(a.at.x - report.at.x, a.at.y - report.at.y) }));
}
