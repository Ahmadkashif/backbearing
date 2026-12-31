import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteForm } from "@/client/forms";
import { many } from "@/engine/say";
import { getLines, getSites } from "@/product/book";
import { span } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Sites" };

export default async function Page({ searchParams }: PageProps<"/app">) {
  const ws = await pageWorkspace(), sites = getSites(ws), { all } = await searchParams;
  if (sites.length === 1 && !all) redirect(`/app/sites/${sites[0]!.id}`);
  if (!sites.length) return (
    <div className="first">
      <div><h1>Start with your site</h1><SiteForm /></div>
      <section aria-labelledby="then"><h2 id="then">What comes after</h2><ol><li>Mark your own areas on the map: the working face, the leachate pond, the flare.</li><li>Bring in the wind from your own station. A CSV file from the logger is enough.</li><li>Write down a smell report, or give neighbors a link so that they can.</li></ol><p>Then the map shows where the air came from for each report, and which of your areas it passed.</p></section>
    </div>
  );
  return (
    <>
      <h1>Your sites</h1>
      <ul className="plain sites">{sites.map((s) => { const lines = getLines(ws, s.id), open = lines.filter((l) => l.event.cause === "open").length; return <li key={s.id}><h2><Link href={`/app/sites/${s.id}`}>{s.name}</Link></h2><p>{lines.length ? `${many(lines.length, "smell event")}, ${open} not settled. The latest was ${span(s, lines[0]!)}.` : "No smell reports yet."}</p></li>; })}</ul>
      <section aria-labelledby="add"><h2 id="add">Add another site</h2><SiteForm /></section>
    </>
  );
}
