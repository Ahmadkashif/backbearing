import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Hero } from "@/client/hero";
import { Adding, scene, START } from "@/client/scene";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  return (
    <main>
      <section className="hero">
        <div className="hero-words">
          <h1>Someone smelled it at 6:45. Follow the wind back.</h1>
          <p>For landfills that get odor complaints. Mark your areas, bring in the wind from your own station, and see which areas the air passed on its way to each report.</p>
          <div className="row"><Do path="/api/sample" then="/app">Open a sample landfill</Do><Link className="button" href="/sign-up">Start free</Link></div>
        </div>
        <Hero first={scene(START.from, START.speed, 3)} />
      </section>

      <section className="slice">
        <h2 className="wide-head">One call rules places out. Three calls from different spots begin to agree.</h2>
        <Adding />
        <p>This is the same made-up morning as above, with the wind swinging from the west to the south. Until one area is clearly ahead, the page says that it is too close to call.</p>
      </section>

      <section className="slice ink phone-part">
        <div className="phone" aria-hidden="true"><div><b>Did you smell something near Kettle Ridge Landfill?</b><span className="ph-map"><i /></span><span className="ph-line">6:45 am, exact</span><span className="ph-line">3, clear</span><span className="ph-line">Rotten eggs</span><span className="ph-send">Send report</span></div></div>
        <div><h2>Neighbors can report it from the fence line</h2><p>Put one link on your website or a card. It asks when, where, how strong and what it was like. It doesn&apos;t ask who they are, and the place is rounded to about 100 meters before we keep it.</p><p>They don&apos;t see your areas, other people&apos;s reports or what the wind fits. You can switch the link off at any time.</p></div>
      </section>

      <section className="slice letter-part">
        <div><h2>When the agency asks what you did about it</h2><p>Each smell event becomes a page: the reports, the wind at that hour, which of your areas fit, what the site visit found, and what was done. It carries the name of the person who settled it.</p><p>The page keeps the doubt in. If the wind was nearly still, or came from an airport, it says so.</p><p><Link href="/how-it-works">See the whole way from call to page</Link>, or <a href="/example-page.pdf">open an example page (PDF)</a>.</p></div>
        <div className="paper" role="img" aria-label="An example of the page for a made-up event">
          <p className="paper-top">Kettle Ridge Landfill <span>Odor event record</span></p><h3>November 9, 2026, 6:10 to 7:20 am</h3>
          <dl><dt>Wind</dt><dd>From the northeast at 3.1 mph, own station</dd><dt>Reports</dt><dd>5, from 4 places</dd><dt>What the wind fits</dt><dd>Leachate pond, 5 of 5 reports. Phase 2 slope, 4 of 5.</dd><dt>Site visit</dt><dd>Smell at the pond&apos;s south berm. Second aerator off.</dd><dt>Cause</dt><dd>Leachate pond, settled by Rosa Delgado</dd><dt>Done</dt><dd>Aerator restarted at 8:05 am. Timer replaced.</dd></dl>
        </div>
      </section>

      <section className="slice fog tested">
        <h2>We tested it on gas let out on purpose</h2>
        <div className="race"><p><b>27 of 31</b><i style={{ width: "87.1%" }} data-ours="" />Backbearing, all readings of a release together</p><p><b>21 of 31</b><i style={{ width: "67.7%" }} />Drawing a straight line into the wind</p><p><b>9 of 31</b><i style={{ width: "29%" }} />Picking the nearest place</p></div>
        <div className="but"><p>At a test yard in Colorado, researchers released gas from five places and wrote down which one. We counted how often each way put the right place first.</p><p><strong>With only one report it does badly.</strong> It was right 41 times in 100, and in the second week the straight line beat it. So for one report we never put areas in order.</p><p><Link href="/method">Read the whole test, failures included</Link></p></div>
      </section>

      <section className="slice land-part">
        <h2>It will never tell you whose smell it is</h2>
        <div><p>Only areas on your own ground can go on the map. If nothing fits, the page says that nothing of yours fits. It doesn&apos;t point at the plant next door, because wind alone can&apos;t show that.</p><p>And a fit is not a finding. Somebody still has to walk over and smell.</p><div className="row"><Do path="/api/sample" then="/app">Open a sample landfill</Do><Link href="/pricing">$3,600 a year for one site</Link></div></div>
      </section>
    </main>
  );
}
