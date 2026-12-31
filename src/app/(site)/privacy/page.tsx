import type { Metadata } from "next";
export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };
// DRAFT: needs a lawyer's review before launch. The owner must add the company's name and address.
export default function Page() {
  return (
    <main className="page narrow"><h1>Privacy</h1>
      <section><h2>If you sent a smell report</h2><p>We keep the time, the place rounded to about 100 meters, how strong it was, and the words you wrote. We don&apos;t ask for your name. The site you reported to sees all of it and may pass it on to an agency. The exact spot from your phone is rounded before it is saved. To stop floods of false reports we count reports for each internet address for a short time.</p></section>
      <section><h2>If you have an account</h2><ul><li>Your name, email address and a scrambled form of your password.</li><li>What you enter: sites, areas, wind, reports, work on site, causes and reasons.</li><li>A history of changes with names and times.</li><li>What you write on the contact page, so we can answer.</li></ul></section>
      <section><h2>Who sees it</h2><p>The people in your workspace, and nobody else. If you pay, Stripe handles your card and we never see its number. Emails go through our mail provider. We don&apos;t sell data, show ads or use tracking cookies, and we never send your log to an agency or anyone else. If a court orders us to hand it over, we will tell you unless the law forbids it.</p></section>
      <section><h2>Cookies</h2><p>One, to keep you signed in. The neighbors&apos; form uses none.</p></section>
      <section><h2>Getting it out and deleting it</h2><p>An owner can download everything and can delete the workspace. Deleting removes it at once from the live system, and from backups as they are replaced. Sample workspaces are deleted after 24 hours.</p></section>
    </main>
  );
}
