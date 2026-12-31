# Split, written 2026-12-31 before any reading was set against a release

Data: controlled gas releases at a Colorado test yard, from the public code folders DLQ and MDLQ by W. Daniels (MIT license). One public week each: 9 to 15 May 2022 and about a week of February 2024. Five possible places of release, about 100 m across. Eight and ten fixed sensors.

- Settle everything on the 2022 week. Score once on the 2024 week. The published papers' accuracy for all sensors together (82% in 2022) was read in a README before this. We have not opened their result files.
- One **report** = one sensor and one release. It stands for one neighbor at one spot who notices something and gives a time. The report minute is the first minute, during a release, when the 5 minute average is 1 ppm or more above that sensor's background (10th percentile of the 3 hours around). No report if that never happens.
- Only releases where one place was releasing, and no other within 15 minutes before the report.
- The method gets: the report's spot and minute, the wind before it, and the five places. Never the ppm values.
- Simple ways to beat: the place nearest the upwind line at that minute; the place nearest to the reporter.
- Measures: right place ranked first; right place among those called a fit; how many of the five are called a fit. Reports from the same release hang together, so ranges are drawn by release.
- Also: the same with all reports of a release together, and with wind from the nearest airport in place of the wind on site.
- Known limit before we start: about 100 m, not a landfill's kilometer. Gas sensors, not noses. The steps for travel time are hardly tested.

## Frozen, before the 2024 week was scored

Spread 0.3 of the distance traveled, wander 0.4 m/s, last 5 minutes, thinning 1, fit within 1 spread, 20 minutes back. Reports of one release are joined by adding the logs of their shares, with a floor of 0.02. Picked for the best joined result on 2022 (14 of 17 releases, against 10 for the upwind line and 5 for the nearest place). One report alone was right 42% of the time in 2022, against 36% and 28%.

## A mistake in reading the 2024 wind, and a second run

The first run on 2024 came out at chance level (13 of 73 reports), and the true place was within 45 degrees of upwind only 11% of the time. We had read the wind column as compass degrees. The file doesn't state its units. It holds values from 0 to 6.28: radians, counterclockwise from east, for where the wind blows **to**. We settled that with `wd.py`, which compares the wind to the authors' own plume simulations in the same file and not to our reports or results: read this way, the simulated plume lies downwind within 45 degrees 95% of the time, and the seven other readings tried gave 0 to 58%.

Only that conversion changed. The settings stayed as frozen above. So 2024 was scored twice, once with wrong wind and once with right wind. Both outputs are kept.

## Afterward: longer windows, looked at on both weeks

A landfill is a kilometer across and people give rough times, so we asked what longer windows do. This was after the scoring, on both weeks, so it is a check and not a second test. See `result-longer-windows.txt`.

- Looking back 90 minutes in place of 20 changed no joined result (27 of 31 releases). The product uses 90, because a landfill's air needs the time.
- Taking 15 minutes in place of 5 as "when it was smelled" lost 8 of those 27 (19 of 31, below the upwind line's 21). So the product keeps 5 minutes, asks if the time is exact, and leaves reports with a rough time out of the order.

## Afterward: clear and thin leads, looked at on both weeks

`lead.ts` asks how often the first place was right by how far it was ahead of the second. At least four times ahead: 17 of 17. Less: 10 of 14. The product says "fits best" only for the first kind, and "too close to call" for the rest. The number four was picked after seeing this, so expect it to do worse on new data.
