import type { Metadata } from "next";
export const metadata: Metadata = { title: "Terms", alternates: { canonical: "/terms" } };
// DRAFT: needs a lawyer's review before launch, above all the parts on responsibility. The owner must add the company's name, address and governing law.
export default function Page() {
  return (
    <main className="page narrow"><h1>Terms</h1>
      <section><h2>What Backbearing is</h2><p>A log and a map. It works out where the air came from for each report, from the wind you bring in, and shows which of your own areas it passed.</p></section>
      <section><h2>What stays with you</h2><p>What the cause was, what you do about it, and what you tell your agency and your neighbors. The map can be wrong. It is not a finding, not a measurement of gas or odor, and not legal advice. We don&apos;t claim that the log or its pages meet your permit or any rule.</p></section>
      <section><h2>What you may not do with it</h2><p>Use it to claim that some other plant, business or person caused a smell. Wind alone can&apos;t show that. Don&apos;t enter names, phone numbers or addresses of people who complained.</p></section>
      <section><h2>Not for emergencies</h2><p>Nobody watches the reports for danger. A gas leak or a fire is a call to 911.</p></section>
      <section><h2>Your account and your data</h2><p>Use your own name and keep your password safe. The data is yours, and we use it only to run the service for you. Your own rules may say how long complaint records must be kept, so download them before you delete a workspace.</p></section>
      <section><h2>Paying and stopping</h2><p>Plans run by the year. Stop whenever you like, and the plan ends with the year you paid for. You can still read and download your data after that.</p></section>
    </main>
  );
}
