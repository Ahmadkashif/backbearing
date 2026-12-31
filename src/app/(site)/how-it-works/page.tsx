import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { SmellMap } from "@/client/map";
import { WindDays } from "@/client/wind-days";

export const metadata: Metadata = { title: "How it works", description: "From a smell complaint to a page for the agency: areas, wind, reports, the map and a named decision.", alternates: { canonical: "/how-it-works" } };
const areas = [["A", "Working face", 420, 340, 150], ["B", "Leachate pond", -470, -390, 110], ["C", "Flare", 540, -370, 50], ["D", "Compost pad", -430, 450, 130]].map(([mark, name, x, y, width]) => ({ id: mark as string, mark: mark as string, name: name as string, x: x as number, y: y as number, width: width as number }));
const HOUR = 3_600_000, wind = [[205, 1.2], [210, 1.4], [214, 1.3], [222, 1.8], [240, 2.6], [251, 3.5], [262, 4.1], [270, 4.6]].map(([from, speed], i) => ({ t: Date.UTC(2026, 10, 9, 3 + i), from: from!, speed: speed! }));
export default function Page() {
  return (
    <main className="page how">
      <h1>From a phone call to a page you can hand over</h1>
      <ol className="plain path">
        <li><div><h2>Mark your own areas</h2><p>Click the map or paste coordinates from a map app. Give each area the name your crew uses. Mark the ones you trust as well, because the map can only weigh what it knows.</p></div><SmellMap reach={760} half={1050} tall={0.76} areas={areas} reports={[]} label="A made-up site with four areas" /></li>
        <li><div><h2>Bring in your station&apos;s wind</h2><p>Export the logger&apos;s file and open it here: time, direction, speed. If the logger stays on standard time all year, say so and we shift it. Readings every 5 or 10 minutes say more than one an hour.</p><p>Wind from an airport can be drawn, but it won&apos;t rule anything in or out. In our test an airport about 12 miles away missed the right place about seven times in ten.</p></div><WindDays wind={wind} zone="UTC" /></li>
        <li><div><h2>Take the reports as they come</h2><p>Type in a call, let neighbors use the link, or paste the log you already keep. Reports within two hours of each other start out as one event. You can split them.</p></div><div className="ask-time"><p>Is the time exact?</p><span data-on="">Yes, within about 5 minutes</span><span>No, a rough time</span><small>We ask because the wind can turn within minutes. A rough time still counts as a report, but it doesn&apos;t help put areas in order.</small></div></li>
        <li><div><h2>Look at what fits</h2><p>The map follows the air back from each report and draws it wider where it is less sure. An area fits a report when that air passed over or near it. With two or more exact reports from different spots, the areas are put in order.</p></div><table className="fits"><caption>A made-up event with 5 reports</caption><tbody>{[["B", "Leachate pond", 5], ["D", "Compost pad", 3], ["A", "Working face", 1], ["C", "Flare", 0]].map(([l, n, f]) => <tr key={l} data-best={l === "B" || undefined}><th scope="row"><span className="letter">{l}</span>{n}</th><td>{f} of 5</td></tr>)}</tbody></table></li>
        <li><div><h2>Go and look, then settle it</h2><p>Write what the visit found. Pick one of your areas, or say that it did not come from this site, or that you looked and found nothing. Your name goes on it. You can change it later, and the history keeps both.</p></div><p className="signed">Second aerator off, strong at the south berm.<span>Leachate pond, settled by Rosa Delgado</span></p></li>
        <li><div><h2>Hand over the page</h2><p>One PDF for the event, with the map and its doubts. One CSV file for the whole log. After a few months the patterns page shows which hours, months and winds bring the calls.</p></div><div className="row"><span className="main-do"><Do path="/api/sample" then="/app">Open a sample landfill</Do></span><Link className="button quiet" href="/sign-up">Start free</Link></div></li>
      </ol>
    </main>
  );
}
