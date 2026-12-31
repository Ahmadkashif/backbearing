# Status

Version 0.1, 2026-12-31. Each acceptance criterion in `docs/PRODUCT.md`, with its proof.

| # | What must be true | Proof |
|---|---|---|
| 1 | The air is followed back on the changing wind | `tests/unit/engine.test.ts`, five wind directions worked by hand and "follows a wind that turned on the way" |
| 2 | Nothing calls an area "the source" or gives a percentage | `tests/unit/site.test.ts`: 162 winds and report sets, where every word of the answer is checked, and a scan of every product screen |
| 3 | An order only from two or more exact times, different spots, own wind | `tests/unit/engine.test.ts`, "what it won't answer", one case for each reason |
| 4 | Wind from elsewhere rules nothing in or out | `tests/api/book.test.ts`, "wind from an airport rules on nothing" |
| 5 | Only areas inside the site. If none fits, no one else is named | `tests/api/book.test.ts`, "only ground on the site can be mapped, and the page never points off it"; the manager's journey |
| 6 | Spots are rounded before they are saved | `tests/api/book.test.ts`, "places are rounded before they are kept"; `tests/api/share.test.ts` |
| 7 | A neighbor reports without an account and sees nothing of others | `tests/api/share.test.ts`; the manager's journey, on a second browser |
| 8 | Pasted wind and reports, with a screen for bad rows, and clocks | `tests/unit/paste.test.ts`, `tests/unit/engine.test.ts`; the journey corrects one of each and reads every unit and clock |
| 9 | Every cause can be chosen, and needs a name | `tests/api/book.test.ts`, "every choice in the forms is saved as chosen" and "a cause needs a person"; the journey picks all four |
| 10 | What was going on is shown and changes no order | The engine never receives it: `src/engine/join.ts`. The journey sees it on the event |
| 11 | The agency's page has the same result and claims to meet nobody's rules | Both use `readEvent` in `src/product/book.ts`; `tests/api/book.test.ts` reads the PDF; `docs/screenshots/page-for-agency.pdf` |
| 12 | The site's own record counts only settled events | `patterns` in `src/product/book.ts`; `docs/screenshots/patterns.png` |
| 13 | One workspace never sees another's data | `tests/api/isolation.test.ts`, every route |

## Limits

- No landfill has used it yet. The test was on a flat yard with places 100 meters apart, sensors and not noses.
- One report alone: right 41 times in 100, and in the second week worse than a straight line into the wind. The product gives no order for one report.
- Hills, buildings and cold air draining downhill are not in the sums.
- Wind comes in as a file. There is no live feed.
- The map shows the site's circle, areas and distances. No streets or aerial picture.
- A site is a circle. An odd-shaped one may let an area be mapped a little over its fence.
- Free text, such as the reason for a cause, can hold any words a person types. The form asks them not to name another plant or business.
- The home page scored 72, 84 and 93 for speed in three Lighthouse runs on a busy computer, so its true score is not settled. The other pages scored 90 to 94, and accessibility, best practices and SEO 100.
- The Docker image and compose file were written but have not been run.

## Before launch, for the owner

- [ ] Lawyer's review of `/privacy` and `/terms`. Both are drafts.
- [ ] A lawyer's view on what a landfill's own smell log means in a lawsuit.
- [ ] Trademark search for "Backbearing". It is a working name.
- [ ] `AUTH_SECRET`, `APP_URL`, `CONTACT_EMAIL`, `SMTP_URL`, `MAIL_FROM`, the Stripe keys, and two **yearly** prices in Stripe.
- [ ] Without `CONTACT_EMAIL` and `SMTP_URL`, contact messages wait in the outbox. Read them with `npm run outbox`.
- [ ] One landfill that compares the map with its own findings for a season.
- [ ] A server with daily backups.

## Changed in the shared kit

`src/server` and `scripts` are unchanged. The kit's tests point at sites, as its guide asks. `tsconfig.json` asks for ES2024, for `Map.groupBy`. In `tests/e2e/helpers.ts`, `signIn` accepts any address under `/app`, because the app opens on the site when there is only one. `next.config.ts` sends each page title with the page (`htmlLimitedBots`).
