import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";

export const metadata: Metadata = { title: "Pricing", description: "$3,600 a year for one site, $9,600 for up to five. The first 45 days are free.", alternates: { canonical: "/pricing" } };
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
export default function Page() {
  const [one, five] = product.plans;
  return (
    <main className="page prices">
      <div className="price-top"><h1>One price for a site, however many calls come in</h1><div className="price-start"><p className="answer">The first {product.trialDays} days are free, and no card is asked for.</p><p>When the free time ends you can still read, print and download everything.</p><Link className="button" href="/sign-up">Start free</Link></div></div>
      <div className="price-map">
        <div className="price-one"><span className="spots" aria-hidden="true"><i /></span><h2>{one!.name}</h2><p className="price">{usd(one!.yearly)} a year</p><p>Up to {one!.limits.members} people. Any number of areas, reports and wind readings.</p></div>
        <div className="price-five"><span className="spots" aria-hidden="true"><i /><i /><i /><i /><i /></span><h2>{five!.name}</h2><p className="price">{usd(five!.yearly)} a year</p><p>Up to {five!.limits.members} people. {usd(five!.yearly / five!.limits.sites!)} for each site when all five are used. For a county, a hauler or an odor consultant.</p></div>
      </div>
      <section className="pairs"><div><h2>What it runs on</h2><p>The weather station you have. We don&apos;t sell sensors, and you don&apos;t need any for this. If your station has no file to export, talk to its supplier first.</p></div><div><h2>What it doesn&apos;t replace</h2><p>Gas sensors on the fence, a dispersion study for a permit, or a trained nose. If you need live alarms or a forecast of tomorrow&apos;s smell, a monitoring system does that and we don&apos;t.</p></div><div><h2>Buying for a county</h2><p>Prices are in US dollars, before tax, billed by the year. If you need a quote or a purchase order, <Link href="/contact">write to us</Link>.</p></div></section>
    </main>
  );
}
