import type { Metadata } from "next";
import { NeighborForm } from "@/client/forms";
import { Logo } from "@/client/logo";
import type { SiteRow } from "@/product/model";
import { pageShare } from "@/server/page";

export const metadata: Metadata = { title: "Report a smell", robots: "noindex" };

/** What a neighbor sees: the site's circle and a form. No areas, no other reports, no answers. */
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row: s } = await pageShare<SiteRow>("site", token);
  return (
    <>
      <main className="neighbor-page">
        <h1>Did you smell something near {s.name}?</h1>
        <p>Tell the people who run it when and where. It takes a minute. We don&apos;t ask who you are.</p>
        <NeighborForm token={token} site={{ lat: s.lat, lon: s.lon, reach: s.reach, zone: s.zone }} areas={[]} />
        <p className="small">Your report goes to {s.name} only. This is not a complaint to your air agency, and it is not for emergencies. If you smell gas inside, or feel unwell, leave and call 911.</p>
      </main>
      <footer className="made"><Logo /></footer>
    </>
  );
}
