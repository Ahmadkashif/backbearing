import type { Metadata } from "next";
import { ShareLink } from "@/client/account-forms";
import { PasteBox, ReportForm } from "@/client/forms";
import { getAreas, getSite } from "@/product/book";
import { areaMarks, found } from "@/product/view";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";

export const metadata: Metadata = { title: "Add reports" };

export default async function Page({ params }: PageProps<"/app/sites/[id]/report">) {
  const ws = await pageWorkspace(), site = await params.then((p) => found(() => getSite(ws, p.id))), marks = areaMarks(getAreas(ws, site.id).filter((a) => !a.closed));
  return (
    <>
      <h1>Add a smell report</h1>
      <p>Write down the place and the time. Leave out who called: this log is made to be shown to others.</p>
      <ReportForm site={site} areas={marks} />
      <div className="two">
        <section aria-labelledby="link"><h2 id="link">Let neighbors report it themselves</h2><p>Anyone with this link can send a time and a place from their phone. They don&apos;t see other reports, your map&apos;s answers or this log.</p><ShareLink kind="site" id={site.id} link={getShare(ws, "site", site.id)} /></section>
        <section aria-labelledby="many"><h2 id="many">Bring in the log you have</h2><PasteBox kind="reports" site={site} /></section>
      </div>
    </>
  );
}
