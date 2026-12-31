import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Help", description: "Reading the map, station files, clocks, reports, neighbors' links and the log.", alternates: { canonical: "/help" } };
const parts: [string, string, [string, string][]][] = [
  ["map", "Reading the map", [
    ["What is the mauve on the map?", "The way the air came to that report, worked back from the wind. It gets wider with distance, because the wind wanders. It is not a cloud of smell."],
    ["What does it mean that an area fits?", "The air passed over or near that area on its way to the report. It doesn't show that the area smelled at the time."],
    ["Why are the areas not in order?", "An order needs at least two reports with an exact time, from different spots, and wind from your own station. The page tells you which of these is missing."],
    ["Nothing fits. What now?", "Check the time of the report first, and the clock of your station. Then ask if there is something on your site that isn't on the map. If all of that is right, the wind doesn't fit your areas. That is all it says: it doesn't say who else it was."]]],
  ["wind", "Wind from your station", [
    ["What file do you need?", "A CSV or text file with a time, a wind direction and a wind speed in each row. Direction is where the wind comes from, in degrees or letters like SW. Speeds can be in mph, meters a second, km/h or knots."],
    ["Our logger doesn't change for summer time", "Pick \"Stays on standard time all year\" when you bring in the file. An hour's mistake can point at the wrong area."],
    ["We have no station", "You can bring in an airport's wind and keep the log, but the map won't rule areas in or out with it. A station on your own site is worth more here than anything we sell."],
    ["The station was broken for a week", "Take those days out on the Wind page. Reports in that week stay in the log, without a way back."]]],
  ["reports", "Reports and neighbors", [
    ["Should we write down who called?", "No. Leave names, phone numbers and house numbers out. Keep the agency's complaint number if there is one. The place is rounded to about 100 meters when it is saved."],
    ["What do neighbors see on the link?", "Your site's outline and a form. No areas, no other reports, and no answers."],
    ["Somebody sends nonsense through the link", "Delete those reports, then replace the link with a new one or switch it off on the Add reports page. The old one stops working at once."],
    ["Two smells got mixed into one event", "Open the event, change the report, and give it a new event of its own. You can move it back the same way."]]],
  ["log", "The log", [
    ["Can we change a settled event?", "Yes. The history keeps who changed it and when. A new report never joins an event that is settled."],
    ["Why can't I delete this report?", "Its event was settled, so only an owner can delete or move its reports, or take out the work and wind of those hours. That stays so when the event is opened again. The Workspace page shows who the owners are. An owner can make a second person an owner there, for days away."],
    ["What does the agency get?", "What you send. The PDF of one event has the reports, the wind, the fits, the site visit and the cause. The CSV has the whole log. We send nothing to anyone."],
    ["Does this meet our permit?", "We can't say. Permits differ in what they ask for. Compare the PDF and the CSV with yours, and ask your agency."]]],
];
export default function Page() {
  return (
    <main className="page helps"><div className="help-top"><h1>Help</h1><nav aria-label="On this page">{parts.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav><p>Not here? <Link href="/contact">Write to us</Link>.</p></div>
      <div>{parts.map(([id, t, qs]) => <section key={id} id={id}><h2>{t}</h2>{qs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>)}</div></main>
  );
}
