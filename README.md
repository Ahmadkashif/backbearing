# Backbearing

For landfills that get odor complaints. Mark the areas on your own site, bring in the wind from your own station, and write down each smell report. Backbearing follows the air back from every report and shows which of your areas it passed. A log and a page for the agency come out of it.

It never says whose smell it is. It shows what the wind and the reports fit, and a named person at the site writes down the cause. Only areas on the site's own ground can be mapped, so it can't point at anyone else.

## Run it

Needs Node 24.

```sh
npm ci
npm run build && npm start   # http://127.0.0.1:5249
```

Or `docker compose up --build`. For work on the code: `npm run dev`. The database makes itself on the first start.

- **Sample:** press "Open a sample landfill" on the home page, or run `npm run seed` for a sample account. A made-up site with five areas, a year of wind and more than 80 reports.
- **Settings:** copy `.env.example` to `.env`. Without keys it still works: no payments, and emails go to an outbox that `npm run outbox` prints.
- **Health check:** `/api/health`.
- **Backup:** `npm run backup` copies the database and files while the server runs. To restore, stop the server, put the copy in `DATA_DIR` and start it.

## Test it

```sh
npm run typecheck
npm test                              # engine, API and isolation tests
PW_CHANNEL=chrome npm run test:e2e    # whole journeys on laptop and phone, with axe
```

## How often it is right

Nobody knows the true answer behind a real complaint. So we tested on gas that researchers released on purpose at a test yard in Colorado, from one of five places about 100 meters apart. Settled on a week of 2022, scored on a week of 2024.

| Right place put first | May 2022 | February 2024 |
|---|---|---|
| **All readings of a release together** | | |
| Backbearing | **14 of 17** | **13 of 14** |
| Straight line into the wind | 10 of 17 | 11 of 14 |
| Nearest place | 5 of 17 | 4 of 14 |
| **One reading alone** | | |
| Backbearing | 42% | 41% |
| Straight line into the wind | 36% | **60%** |
| Nearest place | 28% | 19% |

**With several reports it beats the simple ways. With one report it doesn't:** in 2024 a straight line did better. So for one report the product only says which areas fit and gives no order.

The first 2024 run was no better than chance, because we had read the wind file wrongly. We fixed the reading and scored again, so 2024 was scored twice. With wind from an airport 12 miles away the right place was among the fits only 44 times in 147, so that wind rules nothing in or out.

This was a flat yard with sensors. **It has not been tried at a working landfill.** More in `docs/METHOD.md` and at `/method`. The scripts are in `tools/test/`.

## How it is built

- `src/engine/` follows the air and weighs the areas. Plain TypeScript with no web or database code, so it also runs in the browser on the home page.
- `src/product/` joins it to the database: sites, areas, wind, reports, events, the pasted table reader and the PDF.
- `src/server/` is the shared kit for accounts, workspaces, files, share links and plans.

See `STATUS.md` for what is proven and what is missing, `DATA_LICENSES.md` for sources, `docs/PRODUCT.md`, `docs/MARKET.md`, `docs/METHOD.md` and `brand/BRAND.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
