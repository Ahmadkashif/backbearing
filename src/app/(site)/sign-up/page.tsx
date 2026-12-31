import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/client/account-forms";
export const metadata: Metadata = { title: "Create account" };
export default function Page() {
  return <main className="door"><div><h1>Create your account</h1><SignUpForm /><p>Have an account? <Link href="/sign-in">Sign in</Link></p></div><div className="limits"><h2>What you need to hand</h2><ul><li>The coordinates of your site, from any map app.</li><li>A file from your weather station with time, wind direction and speed.</li><li>The last few complaints, with their times and rough places.</li></ul><p>No card is asked for. The free time is 45 days.</p></div></main>;
}
