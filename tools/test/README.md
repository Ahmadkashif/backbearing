# Repeat the test

This folder has our scripts and our printed results, and no data. `SPLIT.md` was written before scoring and says what was settled when.

1. In an empty data folder, fetch the two public code folders by William Daniels and unpack them as `dlq/DLQ-main` and `mdlq/MDLQ-main`: https://github.com/wsdaniels/DLQ (9 to 15 May 2022) and https://github.com/wsdaniels/MDLQ (12 to 19 February 2024). Both are under the MIT license.
2. In that folder, with Python and the packages `rdata`, `pandas` and `numpy`: `python3 conv.py`. It writes `m22.csv`, `l22.csv`, `m24.csv` and `r24.csv`: readings by the minute, and which place released gas when. `wd.py` shows how the wind column of 2024 has to be read.
3. Wind from an airport: hourly direction and speed in knots for station FNL, in UTC, from the Iowa Environmental Mesonet, https://mesonet.agron.iastate.edu/request/download.phtml, saved as CSV.
4. With Node 24, and `DATA` set to that folder:

```sh
node settle.ts                          # the settings, on 2022 only
node score.ts 22                        # result-2022.txt
node score.ts 24                        # result-2024.txt
node score.ts 24 airport.csv            # result-2024-airport.txt
PRODUCT='{"back":90}' node score.ts 24  # looking back as far as the product does
node lead.ts                            # clear and thin leads, looked at afterward
```

`result-2024-first-run-wrong-wind.txt` is the first run on 2024, before we found that we had read the wind wrongly.
