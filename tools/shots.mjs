// Takes the pictures in docs/screenshots and the example page from a running server. usage: node tools/shots.mjs [address]
import { copyFileSync, mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
const at = process.argv[2] ?? "http://127.0.0.1:5249", out = "docs/screenshots", browser = await chromium.launch({ channel: process.env.PW_CHANNEL }); mkdirSync(out, { recursive: true });
for (const [size, viewport] of [["", { width: 1280, height: 800 }], ["-phone", { width: 360, height: 740 }]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: size ? 2 : 1 }); page.on("pageerror", (e) => console.log("ERROR", e.message));
  const shot = async (name, path, fullPage = true) => { if (path) await page.goto(path.startsWith("http") ? path : at + path); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${name}${size}.png`, fullPage }); };
  await shot("home", "/", false);
  if (!size) for (const n of ["how-it-works", "method", "pricing"]) await shot(n, `/${n}`);
  await page.goto(at); await page.getByRole("button", { name: "Open a sample landfill" }).first().click(); await page.waitForURL("**/app/sites/**"); const root = page.url(); await shot("events", root, !!size);
  await page.locator(".open-events a").first().click(); await page.waitForURL("**/app/events/**"); await page.getByRole("heading", { name: "What the wind fits" }).waitFor(); await shot("event");
  if (!size) {
    const got = page.waitForEvent("download"); await page.getByRole("link", { name: "Page for the agency (PDF)" }).click(); await (await got).saveAs("public/example-page.pdf"); copyFileSync("public/example-page.pdf", `${out}/page-for-agency.pdf`);
    for (const n of ["report", "areas", "wind", "activity", "patterns"]) await shot(n, `${root}/${n}`);
    await shot("history", "/app/history");
  } else { await page.goto(`${root}/report`); await page.getByRole("button", { name: "Make a link" }).click(); await shot("neighbor", await page.locator("[data-part=share] code").innerText()); }
}
await browser.close();
