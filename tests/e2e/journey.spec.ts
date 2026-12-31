import { expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

async function addSite(page: Page, name: string) {
  await page.getByLabel("Site name").fill(name);
  await page.getByLabel("Middle of the site, latitude and longitude").fill("41.0000, -99.0000");
  await page.getByLabel("From the middle to your farthest edge, in feet").fill("2600");
  await page.getByLabel("Time zone").selectOption({ label: "Central" });
  await page.getByRole("button", { name: "Add site" }).click();
  await page.waitForURL("**/areas");
}
/** One day of made-up wind, every ten minutes. */
const windFile = (from: string) => ["time,direction,speed", ...Array.from({ length: 48 }, (_, k) => `2026-03-14 ${String(Math.floor(k / 6)).padStart(2, "0")}:${k % 6}0,${from},6.7`)].join("\n");

test("sign up, work, invite, reset, export and delete", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  const email = await signUp(page);
  await expect(page.getByRole("heading", { name: "Start with your site" })).toBeVisible();
  await addSite(page, "Kettle Ridge");

  // Invite a colleague, who joins from the link in the message.
  const guest = newEmail("guest");
  await openMenu(page);
  await page.getByRole("link", { name: "Workspace" }).click();
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext();
  const theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Shop" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await expect(theirs.getByText("Kettle Ridge")).toBeVisible();
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0);
  await other.close();

  // Forget the password, reset it from the message, and find the work still there.
  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByText("Kettle Ridge")).toBeVisible();

  await page.goto("/app/history");
  await expect(page.getByText("added a site: Kettle Ridge")).toBeVisible();
  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
  expect(errors).toEqual([]);
});

test("a site manager maps, brings in wind and reports, settles, prints, and takes the log away", async ({ page, browser }) => {
  test.setTimeout(240_000);
  await signUp(page, "Rosa", "Ridge County");
  await addSite(page, "Kettle Ridge");
  const root = page.url().replace("/areas", "");
  // Each kind of area once, by its numbers. The last by a click on the map.
  const kinds = ["Leachate", "Working face", "Gas system", "Cover or soil work", "Compost or yard waste", "Something else on the site"], spots = ["41, -99.00595", "41, -98.99405", "41.0054, -99", "40.9946, -99", "41.003, -98.997"];
  for (const [i, kind] of kinds.entries()) {
    const form = page.locator("form.with-map").last();
    await form.getByLabel("Area name").fill(`Area ${i + 1}`); await form.getByLabel("Kind").selectOption({ label: kind });
    if (spots[i]) await form.getByLabel("Latitude, longitude").fill(spots[i]); else { const map = form.locator("svg").first(), box = (await map.boundingBox())!; await map.click({ position: { x: box.width * 0.65, y: box.height * 0.3 } }); await expect(form.getByText(/^Marked /)).toBeVisible(); }
    await page.getByRole("button", { name: "Add area" }).click();
    await expect(page.getByText(`Area ${i + 1} is on the map.`)).toBeVisible();
  }
  await checkPage(page);
  // Off the site is refused, in words.
  const add = page.locator("form.with-map").last(); await add.getByLabel("Area name").fill("Plant next door"); await add.getByLabel("Latitude, longitude").fill("41.05, -99"); await page.getByRole("button", { name: "Add area" }).click();
  await expect(page.getByText("Only areas on your own site can be mapped")).toBeVisible();
  await page.getByRole("button", { name: "Close area" }).last().click(); await expect(page.getByText("(closed)")).toBeVisible();
  await page.getByRole("button", { name: "Open again" }).click(); await expect(page.getByText("(closed)")).toHaveCount(0);

  await page.goto(`${root}/wind`);
  const box = page.getByLabel("Paste rows from your station's file"), where = page.getByLabel("Where was it measured?"), read = page.getByRole("button", { name: "Read the rows" });
  await box.fill(windFile("W")); await read.click(); await expect(page.getByText("Say first where the wind was measured.")).toBeVisible();
  // Every unit and clock is read, and a wrong row says why.
  await where.selectOption("site");
  for (const unit of ["m/s", "km/h", "knots", "mph"]) { await page.getByLabel("Speeds are in").selectOption(unit); await read.click(); await expect(page.getByText("48 rows read. All of them are ready.")).toBeVisible(); await page.getByRole("button", { name: "Back to the text" }).click(); }
  for (const clock of ["standard", "utc", "local"]) { await page.getByLabel("The station's clock").selectOption(clock); await read.click(); await expect(page.getByText("All of them are ready.")).toBeVisible(); await page.getByRole("button", { name: "Back to the text" }).click(); }
  await box.fill(`${windFile("W")}\n2026-03-14 08:00,sideways,5`); await read.click(); await expect(page.getByText('"sideways" is not a direction')).toBeVisible(); await expect(page.getByRole("button", { name: "Add 49 readings" })).toBeDisabled(); await checkPage(page);
  await page.locator(".rows li").first().getByLabel("direction").fill("270"); await page.getByRole("button", { name: "Add 49 readings" }).click(); await expect(page.getByText("Added 49 readings.")).toBeVisible(); await expect(page.getByText("49 readings, from March 14, 2026, 12:00 am")).toBeVisible();

  // One report rules areas in or out. A second from somewhere else puts one first.
  await page.goto(`${root}/report`); await checkPage(page);
  const report = async (at: string, spot: string) => { await page.goto(`${root}/report`); const f = page.locator("form.with-map").first(); await f.getByLabel("Latitude, longitude").fill(spot); await f.getByLabel("When it was smelled").fill(at); await f.getByLabel("Yes, within about 5 minutes").check(); await f.getByLabel("How strong").selectOption("3"); await f.getByLabel("Like what").selectOption("Rotten eggs"); await page.getByRole("button", { name: "Add report" }).click(); await page.waitForURL("**/app/events/**"); };
  await report("2026-03-14T06:00", "41.0009, -98.998"); await expect(page.getByText("One report can't put areas in order.")).toBeVisible(); await expect(page.getByText("fits these reports best")).toHaveCount(0);
  await report("2026-03-14T06:20", "40.9991, -98.9988"); await expect(page.getByText("Area 1 fits these reports best. The wind fits it for 2 of 2 reports.")).toBeVisible(); await checkPage(page);

  // Every cause.
  const event = page.url();
  for (const cause of ["Not from this site", "Looked, not found", "Not settled yet", "One of our areas"]) {
    await page.getByLabel(cause, { exact: true }).check();
    if (cause === "Not from this site") await expect(page.getByText("Please don't name another plant or business here.")).toBeVisible();
    if (cause === "One of our areas") { await page.getByLabel("Which area").selectOption({ label: "Area 1" }); await page.getByLabel("Why").fill("Smelled it at the berm"); }
    if (cause !== "Not settled yet") { await expect(page.getByLabel("Settled by")).not.toHaveValue(""); await page.getByLabel("Settled by").fill("Rosa Delgado"); }
    await page.locator("form.settle").getByRole("button", { name: "Save" }).click(); await expect(page.getByText(cause === "Not settled yet" ? "Saved. Still open." : "Settled.", { exact: true })).toBeVisible();
    if (cause === "Not from this site" || cause === "Looked, not found") { await page.goto(`${root}?cause=${cause === "Looked, not found" ? "unknown" : "elsewhere"}`); await expect(page.locator(".settled li")).toHaveCount(1); await page.goto(event); }
  }
  const pdf = page.waitForEvent("download"); await page.getByRole("link", { name: "Page for the agency (PDF)" }).click(); expect((await pdf).suggestedFilename()).toBe("Kettle Ridge, 2026-03-14.pdf");

  // Change a report, then move it to an event of its own.
  await page.getByRole("button", { name: /^Change/ }).first().click(); const edit = page.locator(".edit"); await edit.getByLabel("Complaint number").fill("AQ-77"); await edit.getByRole("button", { name: "Save report" }).click(); await expect(page.getByText("number AQ-77")).toBeVisible();

  // The log brought in from a sheet, then taken out again.
  await page.goto(`${root}/report`); await page.getByLabel("Paste rows from your complaint log").fill('time,place,exact,strength,smell,came,ref\n2026-03-14 06:40,"41.0121, -99.0098",yes,3,Rotten eggs,agency,AQ-1021\n2026-03-14 06:50,Elm Street,yes,3,Garbage,phone,'); await page.getByRole("button", { name: "Read the rows" }).click();
  await expect(page.getByText('"Elm Street" is not a latitude and longitude')).toBeVisible(); await page.getByRole("button", { name: "Leave out row 3" }).click(); await page.getByRole("button", { name: "Add 1 report", exact: true }).click(); await expect(page.getByText("Added 1 report.")).toBeVisible();
  await page.goto(root); const log = page.waitForEvent("download"); await page.getByRole("link", { name: "Download the whole log as CSV" }).click(); expect(readFileSync(await (await log).path(), "utf8")).toContain("AQ-1021");

  await page.goto(`${root}/activity`); await page.getByLabel("What was going on").fill("Aerators on"); await page.getByLabel("From").fill("2026-03-14T05:00"); await page.getByLabel("Until").fill("2026-03-14T07:00"); await page.getByRole("button", { name: "Add line" }).click(); await expect(page.getByText("Aerators on").first()).toBeVisible(); await checkPage(page);
  await page.goto(event); await expect(page.getByText("Aerators on, 5:00 am to 7:00 am")).toBeVisible();
  await page.goto(`${root}/patterns`); await checkPage(page);

  // A neighbor with the link, who has no account.
  await page.goto(`${root}/report`); await page.getByRole("button", { name: "Make a link" }).click(); const url = await page.locator("[data-part=share] code").innerText();
  const other = await browser.newContext({ viewport: { width: 360, height: 740 }, geolocation: { latitude: 41.009, longitude: -99.004 }, permissions: ["geolocation"] }), theirs = await other.newPage();
  await theirs.goto(url); await expect(theirs.getByRole("heading", { name: "Did you smell something near Kettle Ridge?" })).toBeVisible(); await expect(theirs.getByText("Area 1")).toHaveCount(0); await checkPage(theirs);
  for (const show of ["10 miles", "3 miles", "1 mile"]) { await theirs.getByRole("button", { name: show, exact: true }).click(); await expect(theirs.getByRole("button", { name: show, exact: true })).toHaveAttribute("aria-pressed", "true"); }
  await theirs.getByRole("button", { name: "Send report" }).click(); await expect(theirs.getByRole("heading", { name: "Thank you" })).toHaveCount(0);
  await theirs.getByRole("button", { name: "Use my phone's place" }).click(); await expect(theirs.getByText("Got it, rounded to about 100 meters.")).toBeVisible();
  await theirs.getByLabel("Yes, within about 5 minutes").check(); await theirs.getByLabel("How strong?").selectOption("4"); await theirs.getByLabel("What was it like?").selectOption("Garbage"); await theirs.getByRole("button", { name: "Send report" }).click(); await expect(theirs.getByRole("heading", { name: "Thank you, your report is in" })).toBeVisible(); await other.close();
  await page.goto(root); await expect(page.getByRole("heading", { name: "2 smell events to settle" })).toBeVisible();

  await page.goto(`${root}/wind`); await page.getByLabel("First day").fill("2026-03-14"); await page.getByLabel("Last day").fill("2026-03-14"); await page.getByRole("button", { name: "Take out these days" }).click(); await expect(page.getByText("49 readings taken out.").or(page.getByText("There is no wind on record yet."))).toBeVisible();
  await page.goto(event); await expect(page.getByText("There is no wind on record for the time of these reports")).toBeVisible();
});

test("the sample landfill opens without an account and fills every screen", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await page.getByRole("button", { name: "Open a sample landfill" }).first().click();
  await page.waitForURL("**/app/sites/**");
  await expect(page.getByText("This is sample data")).toBeVisible(); await expect(page.getByRole("heading", { name: "2 smell events to settle" })).toBeVisible(); await checkPage(page);
  const root = page.url();
  for (const path of ["report", "areas", "wind", "activity", "patterns"]) { await page.goto(`${root}/${path}`); await checkPage(page); }
  await page.goto(root); await page.locator(".open-events a").first().click(); await page.waitForURL("**/app/events/**"); await expect(page.locator("main p").filter({ hasText: "Leachate pond fits these reports best." })).toBeVisible(); await checkPage(page);
  await page.goto("/app/history"); await expect(page.getByText("settled").first()).toBeVisible(); await checkPage(page);
});

test("the map on the home page answers to every dial, at every end", async ({ page }) => {
  await page.goto("/");
  const says = page.locator(".hero-says"), wind = page.getByLabel("Turn the wind at 5:50"), speed = page.getByLabel("Wind speed");
  await expect(says).toContainText("Leachate pond fits these reports best.");
  for (const [dial, to] of [[wind, "90"], [speed, "0.6"]] as const) { const before = await says.innerText(); await dial.fill(to); await expect(says).not.toHaveText(before); }
  for (const from of ["0", "45", "90", "135", "180", "225", "270", "315", "359"]) for (const v of ["0.6", "2.5", "8"]) { await wind.fill(from); await speed.fill(v); await expect(says.getByRole("status")).toHaveText(/\.$/); expect(await says.innerText()).not.toMatch(/NaN|undefined|source/); }
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.getByRole("banner").getByRole("link", { name: "Pricing" });
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/pricing"); await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your message is saved")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(180_000); // about twenty pages, each checked by axe
  for (const path of ["/", "/how-it-works", "/method", "/pricing", "/help", "/privacy", "/terms", "/contact", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await checkPage(page); }
  await signUp(page); await page.goto("/app"); await checkPage(page); await addSite(page, "Kettle Ridge"); const root = new URL(page.url()).pathname.replace("/areas", "");
  // Empty pages too: a new site has nothing on it yet.
  for (const path of [root, `${root}/report`, `${root}/areas`, `${root}/wind`, `${root}/activity`, `${root}/patterns`, "/app?all=1", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});
