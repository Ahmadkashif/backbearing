import type { Metadata } from "next";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "History" };
const words: Record<string, string> = { "site.added": "added a site", "site.changed": "changed a site", "site.deleted": "deleted a site", "area.added": "added an area", "area.changed": "changed an area", "area.deleted": "deleted an area", "wind.added": "brought in wind", "wind.deleted": "took out wind", "report.added": "added a report", "report.changed": "changed a report", "report.deleted": "deleted a report", "reports.pasted": "brought in", "activity.added": "logged work", "activity.changed": "changed a line of work", "activity.deleted": "deleted a line of work", "event.settled": "settled an event", "event.saved": "wrote on an event", "event.reopened": "opened a settled event again", "link.made": "made a link for the", "link.renewed": "replaced the link for the", "link.stopped": "switched off the link for the", "member.invited": "invited", "member.joined": "joined", "member.left": "removed", "member.role": "changed the role of", "workspace.created": "created the workspace", "workspace.renamed": "renamed the workspace", "workspace.exported": "exported everything" };

export default async function Page() {
  const ws = await pageWorkspace(), rows = history(ws.id, { count: 200 });
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes in this workspace. The full record is in the export.</p>
      {!rows.length && <p>Nothing has changed yet.</p>}
      <ul className="log plain">{rows.map((h) => <li key={h.id}><time dateTime={h.at}>{h.at.slice(0, 16).replace("T", " ")} UTC</time> {h.user_name} {words[h.action] ?? h.action.replace(".", " ")}{h.subject && `: ${h.subject}`}</li>)}</ul>
    </>
  );
}
