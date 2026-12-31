import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { product } from "@config";
import { env } from "@/server/env";
import "./globals.css";

const sign = localFont({ src: "../../brand/fonts/anybody.woff2", weight: "500 900", display: "optional", variable: "--sign", declarations: [{ prop: "font-stretch", value: "75% 150%" }] });
const text = localFont({ src: "../../brand/fonts/atkinson-next.woff2", weight: "200 800", display: "optional", variable: "--text" });
const description = "For landfills that get smell complaints. Follow the wind back from each report, see which of your own areas all of them fit, and keep the log. A named person settles the cause.";
export const metadata: Metadata = { metadataBase: new URL(env.appUrl), title: { default: `${product.name}: follow the wind back from a smell complaint`, template: `%s | ${product.name}` }, description, openGraph: { siteName: product.name, type: "website", description, images: [{ url: "/share.png", width: 1200, height: 630, alt: "Backbearing: which way did the smell come from?" }] }, twitter: { card: "summary_large_image" } };
export const viewport = { themeColor: "#e7ecdb" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${sign.variable} ${text.variable}`}><body>{children}</body></html>;
}
