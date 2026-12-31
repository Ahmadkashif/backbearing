# Method

The tracing is in `src/engine/trace.ts` and `src/engine/join.ts`. The test is in `tools/test/`. The website prints the same tables at `/method`.

## What the product works out

- **The way back.** From the place and minute of a report the air is followed back, minute by minute, on the wind record. Each reading holds until the next one, for at most 90 minutes. We look back 90 minutes.
- **How sure.** The path gets wider the longer it is: 0.3 meters to the side for each meter, 0.4 meters for each second, and 40 meters for the rounding of the spot.
- **A fit.** An area fits a report when the path passes within one width of it.
- **The order.** For each report every area gets a share, higher when the path passes nearer and sooner. The shares of all reports in an event are multiplied, with a floor so that one wrong report can't rule an area out.
- **"Fits best"** is said only if there are two or more reports with an exact time, from different spots, on the site's own wind; no area fits more reports; the first area fits at least half of them; and it is at least four times ahead of the second. Otherwise the page says "too close to call", or why there is no order.
- **What was going on** at an area is shown beside the answer and changes nothing in it.
- **Left out:** hills, buildings, cold air that drains downhill at night, how strong the smell was, and rain.

## The test

We needed smells whose true place is known. No complaint log has that. So we used gas that researchers released on purpose at METEC, a test yard in Colorado, from one of five places about 100 meters apart. A sensor's first jump above its background stands for a report: a place and a minute. The method never saw the gas readings.

Settled on one week of May 2022, frozen, and scored on one week of February 2024.

| All readings of a release together, right place first | May 2022 | February 2024 |
|---|---|---|
| **Backbearing** | **14 of 17** | **13 of 14** |
| Straight line into the wind | 10 of 17 | 11 of 14 |
| Nearest place | 5 of 17 | 4 of 14 |

| One reading alone, right place first | May 2022 | February 2024 |
|---|---|---|
| Backbearing | 31 of 74 (42%) | 30 of 73 (41%) |
| Straight line into the wind | 27 of 74 (36%) | **44 of 73 (60%)** |
| Nearest place | 21 of 74 (28%) | 14 of 73 (19%) |

**With one report the straight line beat us in 2024.** So the product gives no order for one report. The right place was among the fits 92% and 97% of the time, but 3.5 and 4.2 of the five places were called a fit, so a fit alone says little.

- **Wind from an airport** about 12 miles away: the right place was among the fits in 44 of 147 readings. So that wind rules nothing in or out.
- **A time that may be 15 minutes off:** 19 of 31 releases, below the straight line's 21. So rough times stay out of the order.
- **Clear lead, four times or more:** 17 of 17 right. Thinner: 10 of 14. With all the product's own conditions it named one area in 17 of 29 releases with two or more readings, all right.

## What went wrong, and what we did

1. **The first run on 2024 was no better than chance** (13 of 73 readings). We had read the wind column as compass degrees. It holds radians, counted from the east, for where the wind blows to. We settled that against the researchers' own plume simulations and not against our score, changed the reading of the file and nothing else, and scored a second time. So 2024 was scored twice. Both outputs are in `tools/test/`.
2. **The limit of four times was picked after seeing both weeks.** So was the check on longer windows. Expect both to do worse on your site.
3. **31 releases is a small number.** In 2024 thirteen of fourteen against eleven could be luck.

## What the test can't show

- Places 100 meters apart on flat ground. A landfill is ten times that size and a neighbor may be a mile away. Nobody has tested our tracing at that distance.
- Sensors, not noses. People notice late, get used to a smell and remember a time roughly.
- One gas, let out evenly from one place at a time.
- It has not been tried at a working landfill.
