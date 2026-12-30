# M9.P — Corpus scalability

For the complete authored corpus see [M9.10](M9.10.md). The historical 5,400-question comparisons below use 180 authored and 5,220 synthetic questions.

The original M9.P findings follow. See [M9.P1](#startup-and-native-corpus-delivery) for the updated recommendation and first-use measurements.

**Further investigation required.** At 5,400 questions the revised build opened Science in 52 ms and Settings in 39 ms on this desktop. Cold homepage traffic still reached 5.18 MB. With 4× CPU slowdown, readiness took 1.84 s and the median longest task was 1.18 s. Keep the existing 1,296 target pending delivery and device review.

## Method

Clean main at `93cfc1345bd332fc337006f5503462fa03d1e088`, version 0.1.0-dev.1. [M9.1 checks #17](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52193808137) succeeded with an Actions runtime deprecation warning. Baseline counts were 75 unit tests, 54 Chromium tests and 20 generated pages.

Windows 11 Home build 26300, Intel i5-10300H (4 cores, 8 threads), 16 GB RAM (15.87 GiB visible), 1920×1080 display. Node 26.13.0, npm 11.20.0, Next.js 16.5.3 Turbopack static export, Playwright 1.66.1 headless Chromium 161.0.8219.4. Light appearance, 1440×900, device scale 1. Mobile uses 390×844. Slow uses desktop with CDP 4× CPU slowdown. Loopback HTTP served uncompressed files with a one-hour cache and no network shaping.

The genuine export was measured first. Isolated builds appended synthetic records to one of five imported envelopes. IDs encode bank, difficulty and ordinal. Prompts use difficulty-specific length averages and unique serials. Choices, aliases and explanations use same-difficulty templates. Synthetic attribution, generation labels and unreviewed status replace provenance. Shorter metadata and repeated templates may understate real sizes, particularly with compression. Five JSON payloads extracted per export passed native validation with zero issues. The audit compared all original records by ID and checked every expanded bucket.

| Native | Per bank per difficulty | Synthetic | Compact record bytes | All exported JS bytes |
|---|---|---|---|---|
| 180 | 12 in five banks | 0 | 167646 | 981773 |
| 1,296 | 12 | 1116 | 1074555 | 1891580 |
| 3,240 | 30 | 3060 | 2671923 | 3489569 |
| 5,400 | 50 | 5220 | 4449073 | 5267403 |
| 10,800 | 100 | 10620 | 8890408 | 9710467 |
| 5,400 revised | 50 | 5220 | 4449073 | 5267693 |

Tables show median (minimum–maximum), in ms unless indicated. Three fresh contexts per row. Unqualified rows use original code. Mobile and Slow use revised 5,400. The machine was shared and the first stress navigation run overlapped local checks. Ranges are descriptive.

## Homepage

Cold uses a fresh context and warm reloads it. Ready means the profile greeting appeared after storage initialization. Load is the browser load event. Transfer includes document and completed resources at readiness, with Resource Timing header estimates. Prefetch completion varies. CSS was 38,846 decoded bytes. Cold CDP counters report V8 compilation as a parsing proxy, script time including data processing, layout and sampled JS heap. Warm CPU deltas were discarded because counters reset across navigation.

| Native | Cold ready | Load | Transfer B | Warm ready | Load | Transfer B | Cold JS decoded B | Compile | Script | Layout | Heap MiB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 180 | 170.2 (152.8–172.4) | 81.3 (73–92.5) | 843211 (805753–888515) | 81.1 (77.8–89) | 67.1 (65.1–70.3) | 24302 (24002–24302) | 726378 (699149–760032) | 0.7 (0.6–1) | 63.2 (61.8–65.5) | 28.3 (28–29.3) | 5.1 (5–5.1) |
| 1,296 | 331.8 (305.8–377.3) | 81.8 (73.3–123.2) | 1677749 (1677749–1716758) | 243.9 (242–260) | 231.9 (229.7–236) | 24337 (24337–24637) | 1608956 (1608956–1608956) | 0.8 (0.6–1.2) | 232.7 (217.6–242.4) | 27.3 (22.9–54.2) | 8.4 (8.3–10.3) |
| 3,240 | 646.9 (601–673.2) | 105.5 (85.4–564) | 3314747 (3272528–3397891) | 578.7 (528.7–622.4) | 560.7 (518.4–594.5) | 24637 (24337–24637) | 3206945 (3206945–3267828) | 1.4 (1.2–2) | 536.2 (506.7–572.6) | 28 (27.1–39.9) | 15.2 (14.5–15.3) |
| 5,400 | 960.6 (957.7–1066.6) | 92.2 (83.2–107.9) | 5071788 (5065651–5092581) | 908.9 (874.2–957.3) | 886.6 (853.5–933.6) | 24637 (24637–24637) | 4984779 (4984779–4984779) | 1.4 (1.4–1.6) | 856.8 (856.4–946.9) | 30.3 (27.9–33.6) | 22.2 (22.1–22.3) |
| 10,800 | 1923.2 (1821.7–2238.7) | 173 (152.3–174.3) | 9535645 (9508715–9535645) | 1861.5 (1755.7–1972.2) | 1833.7 (1731.4–1950.3) | 24637 (24337–24637) | 9427843 (9427843–9427843) | 2.1 (2–2.4) | 1733.3 (1658–2048.3) | 35.5 (29.2–35.5) | 47.4 (47.3–47.5) |
| 5,400 revised | 393.1 (381.6–568.5) | 95.2 (83.9–188.6) | 5176024 (5113322–5176024) | 321.9 (315.1–409.4) | 300.2 (297.5–386.4) | 24637 (24637–24637) | 5045961 (4995390–5045961) | 1.6 (1.5–2.9) | 276.2 (274.1–357.7) | 31.3 (30–39) | 23.5 (23.5–23.8) |
| Mobile | 374.2 (364.6–393.7) | 87.9 (87.7–337.2) | 5176024 (5065867–5176024) | 296.8 (296.6–328.7) | 279.7 (279.2–304.5) | 24637 (24637–24637) | 5045961 (4984995–5045961) | 1.4 (1.3–1.4) | 274.3 (267.8–278.7) | 29.2 (28.4–29.8) | 23.4 (23.1–23.8) |
| Slow | 1840.1 (1800.2–1884.6) | 324.1 (321.1–330.1) | 5120626 (5092797–5120626) | 1516.4 (1498–1561.4) | 1432 (1430.1–1483.9) | 24337 (24337–24337) | 5012224 (4984995–5012224) | 5.8 (5.5–7.3) | 1418.6 (1374.8–1453.2) | 119.3 (115.3–125.5) | 23.2 (22.9–23.4) |

Load varied with script scheduling. At 3,240 it occurred at 85–564 ms while readiness took 601–673 ms. At 5,400 median cold script time fell from 857 to 276 ms. Static packs still reach the homepage via the provider. Warm caching saves transfer but validation still runs on reload.

## Client navigation

After warm reload, open Settings, expand coverage, return home, open New Game then Science, choose Biology and repeat. Next open Grand Tournament and select two Custom Mix banks. DOM clicks were timed to the expected state or enabled control via animation frames. The server mapped extensionless HTML and dotted Next payload paths to exported files. Production React component timings were unavailable.

| Native | New Game | Science | Revisit | Bank | Settings | Reopen | Expand | Grand | Picker | Second bank |
|---|---|---|---|---|---|---|---|---|---|---|
| 180 | 17.3 (15.2–33) | 100.7 (93.3–107.8) | 47.7 (39.3–90.9) | 37.1 (36.1–40.6) | 126.6 (126–140.8) | 32.8 (30.7–33.6) | 11.4 (11.4–11.5) | 51.1 (41.8–63.3) | 51.5 (43.1–52.2) | 36.5 (34.7–38.5) |
| 1,296 | 17.1 (17–17.1) | 380.8 (371–398.7) | 157 (156.3–239.2) | 158.2 (154.3–166.5) | 519.1 (510–552.3) | 104.8 (100.5–148.8) | 11 (9.8–11.5) | 238.6 (179.8–332.8) | 207.6 (175.3–331.1) | 228.5 (172.7–271.4) |
| 3,240 | 19.9 (17.3–22) | 866.2 (865.7–924.9) | 385.1 (363.9–386.1) | 377.2 (368.6–446.9) | 1315.6 (1255.3–1368.3) | 264.1 (241.2–288.7) | 9.9 (9.9–10.3) | 448.9 (445.9–450) | 433.7 (413.8–438.8) | 428.1 (419.8–483.2) |
| 5,400 | 16.9 (16.4–17) | 1480.2 (1399.7–1512.2) | 625.2 (616.5–732.1) | 613.1 (599.5–651.8) | 1939.9 (1932.6–2101.3) | 413.2 (393.4–508.2) | 10 (9.7–10.7) | 757.3 (724.2–767.3) | 703.4 (676.3–725.9) | 688.6 (673.6–700.1) |
| 10,800 | 17 (15.9–18.7) | 3215.8 (2807.1–3734.2) | 1396.7 (1315.1–1713.3) | 1461.1 (1222.6–1786.7) | 4407.7 (4008–4918.3) | 871.7 (832.5–1039) | 10.1 (9.4–11.5) | 1614.3 (1537.1–1664.7) | 1544.6 (1412.1–1617) | 1593.6 (1463.4–2062.9) |
| 5,400 revised | 15.8 (15.5–17.5) | 52 (42.6–62.8) | 36 (20.4–37.8) | 8.3 (6–11) | 39.2 (34.9–54.9) | 15.3 (12.6–17.3) | 9.9 (9.8–11.5) | 51.1 (47.1–63.4) | 8.9 (8.6–9.6) | 27.5 (25.4–30.1) |
| Mobile | 16.8 (16.5–25.1) | 56.3 (41.8–60.7) | 16.4 (16.4–17.1) | 10 (6–15.2) | 34.7 (34.6–36.5) | 16.3 (16.3–16.7) | 8.8 (8.7–8.9) | 36 (35.3–40.4) | 14.6 (10.6–22.1) | 25.7 (24.2–27.1) |
| Slow | 85.2 (79.9–107.7) | 198.3 (196.8–201.5) | 101.2 (100.3–110.5) | 21.1 (19.9–25.7) | 224 (208.1–250) | 50.3 (42.9–52) | 61.5 (57.1–72.7) | 216.7 (194.8–221.9) | 43 (40.9–65.4) | 137.4 (134.4–142.5) |

## Gameplay and animation

Start timed Custom Mix, observe the first displayed second change, then answer and manually advance 30 questions to results. Mobile and Slow sample three answers. Tick is the residual wait to the next display change. The absolute deadline begins before navigation, so a smaller value can indicate lost time on arrival. The deadline check runs every 200 ms. Frame and interaction statistics pool active samples. Pre-play shows the largest observed task per run from warm reload through configuration. Active long tasks use the 50 ms threshold and exclude initial timer wait and results.

| Native | Pre-play max | Begin to Q1 | Tick | Frame gap | Active long tasks | Feedback | Advance | Results |
|---|---|---|---|---|---|---|---|---|
| 180 | 118 (105–129) | 431.2 (410–501) | 576 (573–811.5) | 16.7 (16.5–16.8) | 0 | 16.6 (14.6–34) | 17 (14.9–36.5) | 332.7 (316.7–349.4) |
| 1,296 | 627 (534–763) | 787.8 (736.4–799.5) | 393 (392.7–416.6) | 16.7 (16.6–16.8) | 0 | 16.7 (14.8–33.5) | 16.9 (15.2–18.4) | 333.4 (333.2–333.7) |
| 3,240 | 859 (686–1274) | 1289.6 (1285.2–1368.6) | 993.3 (792.1–995.3) | 16.7 (16.6–16.8) | 0 | 16.5 (13.3–33.6) | 16.9 (15–33.9) | 333 (317.2–333.3) |
| 5,400 | 2066 (2056–2223) | 1955.4 (1892.7–2133.5) | 399.5 (192.6–417.7) | 16.7 (16.5–16.8) | 0 | 17 (14.6–50.3) | 17.1 (15.1–48.8) | 332.5 (315.7–333.2) |
| 10,800 | 4541 (4174–6241) | 3979.4 (3507.3–5260.4) | 599.4 (592.5–1011) | 16.7 (16.5–16.8) | 0 | 16.8 (15.3–48.7) | 16.7 (15.2–33.6) | 333.7 (332.5–334.4) |
| 5,400 revised | 240 (234–306) | 368.2 (362–369.7) | 779.4 (772.3–788) | 16.7 (16.5–16.8) | 0 | 16.5 (14.7–33.9) | 17.1 (12.8–35.8) | 332.8 (316.5–333.7) |
| Mobile | 223 (221–243) | 359.5 (355–360.6) | 786.9 (781.1–795.2) | 16.7 (16.6–16.7) | 0 | 16.8 (15.1–31.3) | 16.6 (16.1–18.2) | — |
| Slow | 1176 (1152–1208) | 574.9 (562.3–575.9) | 579.1 (568.7–589) | 16.7 (16.6–16.8) | 0 | 32.4 (31.3–34.1) | 33.9 (33–50.9) | — |

Session commits preserve the personal array. Answer and advance operate on snapshots, sessions and encounters without recombining the corpus. Frame intervals near 16.7 ms support animation during play, though individual responses can span several frames. For M10, avoid starting motion across validation or imports. Check actual compositing, transform and opacity transitions and timer visibility on hardware.

## Start phases

Revised 5,400 with mapped navigation, in order below, abandoning each game after Q1. Only the first start loads Play for the first time. Isolated selection runs the TypeScript modules compiled with the browser test helper in Chromium with empty history. It is a separate measurement. Pre-write includes selection, session creation, validation and database opening. Write measures transaction creation to completion. Post-write includes publication, routing and rendering. Phase medians need not sum to totals.

| Format | Isolated selection | Pre-write | Write | Post-write | Total |
|---|---|---|---|---|---|
| ordinary | 0.9 (0.8–2.2) | 7.5 (6.3–7.5) | 4.4 (3–6.8) | 334 (329.9–347.6) | 347.1 (341.8–358.1) |
| subject-tournament | 1.5 (1.4–1.9) | 5 (4.9–6.3) | 1.7 (1.6–2) | 25.7 (25.5–26.1) | 32.6 (32.2–34) |
| all-categories | 6.3 (5.8–7.3) | 12.4 (9.6–20.7) | 2 (1.7–5) | 45 (34.6–52.9) | 59.1 (46.2–78.6) |
| science-vs-humanities | 5.4 (5.2–5.8) | 9.5 (8.1–11) | 1.6 (1.3–1.6) | 42.7 (40.7–55.4) | 53.5 (50.4–68) |
| lightning-mix | 6.7 (6.2–7.5) | 10.6 (9.5–12.2) | 1.7 (1.2–1.9) | 42.5 (37–45.2) | 53.7 (51.1–57) |
| expert-mix | 2.8 (2.6–3.8) | 6.6 (5.7–6.7) | 1.2 (1.1–1.3) | 42.8 (41.6–42.9) | 49.8 (49.5–50.6) |
| custom-mix | 1.3 (1–1.3) | 5.2 (5.1–7.2) | 1.6 (1.4–1.6) | 44.1 (41.1–50.9) | 50.8 (47.9–59.5) |

First start spent most time after commit. Subsequent starts took 33–59 ms. A separate first start with Custom Mix took 368 ms. Route warmth matters when comparing formats.

## Direct loads and fresh starts

The initial server resolved HTML but missed some prefetched Next payloads. These paired runs retain that configuration across sizes and include Playwright actionability and routing fallback delays. Investigating the roughly half-second spread in starts led to the mapped runs above. Use those for navigation decisions. Science measures direct entry to the first radio. Settings combines direct entry and expansion. Modes pool four changes per run using a scoped checked-state assertion. Reload restores Q2. Feedback and advance use ordinary Q1. Incorrect initial heading and mode selectors, timed-out probes and intermediate builds are excluded.

| Native | Science | Mode | Settings + expand | Reload | Feedback | Advance |
|---|---|---|---|---|---|---|
| 180 | 213.1 (207.8–237.1) | 64.3 (45.3–100.5) | 348.8 (305.4–449.6) | 126.8 (125.4–157.8) | 59.6 (59.6–64.5) | 79.1 (77.6–91.2) |
| 1,296 | 741.5 (740.9–821.7) | 185.9 (168.5–217.9) | 1069.2 (1063.7–1089.7) | 282 (281.9–327.8) | 64 (60.3–71.5) | 69 (62.6–86.7) |
| 3,240 | 1971.9 (1835.9–2217.7) | 460.3 (393.9–657.3) | 3237.2 (2544.9–3438.9) | 671.9 (661.5–724.1) | 59.8 (54.3–68.9) | 75 (63.2–77.9) |
| 5,400 | 3464.8 (3196–4667.3) | 671.6 (600.3–1051.5) | 4714.3 (3998–4889.4) | 936.6 (931.9–1071.5) | 86.7 (81.7–99.5) | 73.5 (62–77.7) |
| 10,800 | 5686.3 (5487–6791.4) | 1239.5 (1195.6–1304.6) | 7888.5 (7834–7963.5) | 1698 (1671.9–1701.1) | 66.2 (54.5–81.5) | 60.5 (58–64.4) |
| 5,400 revised | 317.4 (311.7–410.1) | 33.1 (18–83.2) | 379 (357.4–456.1) | 349.2 (348.9–360.2) | 65.3 (52.6–90) | 62.7 (60.9–78.8) |

| Native | Ordinary | Subject | All | Science vs Humanities | Lightning | Expert | Custom |
|---|---|---|---|---|---|---|---|
| 180 | 924.9 (455.7–946.3) | 916.7 (467.3–946.7) | 474.3 (451.1–917.8) | 453.5 (451.9–958.2) | 458.6 (453–943.9) | 459.4 (446.3–952.3) | 928.4 (918.5–931) |
| 1,296 | 733.5 (720.9–762.1) | 736.5 (731–1188.7) | 1276.1 (777.6–1314.6) | 1271.6 (806.2–1358.9) | 1320.3 (822.4–1359.2) | 1250.3 (777.5–1294.5) | 1317 (784.4–1344.3) |
| 3,240 | 1574 (1258.5–2032.3) | 1998.3 (1329.5–2130.8) | 1982.2 (1720.3–2257.6) | 1859.1 (1362.6–1972.5) | 1446.9 (1436.5–1948.9) | 1346.7 (1327.9–1371.7) | 1813.5 (1367.4–1890.8) |
| 5,400 | 1866.4 (1861.2–2128.7) | 1991 (1942.1–2752.5) | 2066.5 (2050.1–2255) | 2666.5 (2646–2683.4) | 2467.7 (2021.8–2547.6) | 2438.9 (2139.6–2487) | 2006.9 (1932.1–2501.5) |
| 10,800 | 3178.7 (3156–3216.3) | 3176.5 (3163.2–3642.2) | 3671.4 (3624.9–4261.6) | 3662.6 (3611.7–4147.8) | 4194.1 (3677–4229.9) | 3731.8 (3663.6–4358.1) | 3434.4 (3346.3–5463.2) |
| 5,400 revised | 854.6 (394.7–862.9) | 842.5 (423.8–931.7) | 423.1 (419.8–880.8) | 872.5 (870.7–878.3) | 934.2 (433.6–938.1) | 875.1 (874.2–878.3) | 888 (416.9–890.1) |

## Personal banks with 5,400 native questions

Isolated CPU samples use one saved same-bank collision and one cross-bank match and check exclusion and reporting. File imports include one cross-bank match which remains playable. Settings showed 5,500, 6,400 and 10,400 playable records. M9.0 regressions cover strict admission and saved overlaps. Review includes file input and UI. Confirmation ends at success. The transaction includes validation. Reopen and setup are page loads to enabled controls. Begin starts after readiness.

| Personal | Revised combine | Revised coverage | Review before | Review revised | Confirm before | Confirm revised | Revised transaction | Settings reload | Science ready | Begin |
|---|---|---|---|---|---|---|---|---|---|---|
| 100 | 70.4 (67.1–71.1) | 70.2 (68.1–74.7) | 2286.8 (1962.9–2327.8) | 153.3 (152.5–182.7) | 4464.1 (4345.4–4487.6) | 278.6 (272.9–288.5) | 100.9 (97.3–107.2) | 487.1 (471.7–505.5) | 408.8 (388.1–420.7) | 848.2 (845.8–848.8) |
| 1000 | 79.8 (79–81.9) | 82.1 (80.9–82.4) | 2456.9 (2453.7–2713.6) | 265.1 (263–274.7) | 27871.1 (27211.9–28554.6) | 419.4 (408.7–430.3) | 209 (199–216.1) | 572.4 (549.9–579) | 454.9 (453–472.4) | 875.2 (862.3–877.4) |
| 5000 | 130.9 (127.4–138.2) | 130.7 (130.3–141.8) | 2793.8 (2779.2–3124.5) | 621.7 (601.3–644) | 128527 (127827.2–133167.1) | 1028.2 (995–1115.4) | 711.8 (671.1–758.2) | 826.4 (804.1–858) | 654.8 (653.6–697.6) | 865.2 (850.9–867.2) |

The two larger original packs had slightly different filler (3,920,070 vs 3,935,067 bytes at 5,000). Original review could include waiting for input readiness. Original 100-record setup and start took 6.77 and 8.50 s. At 1,000, Begin exceeded 30 s even after readiness. The 5,000 baseline was measured through import and expansion only. A queued-write trial still exceeded 120 s at 5,000. The original sequential transaction remains in place.

## Local verification

Lint, type checking and 77 Vitest tests in 10 files passed. Two full Chromium runs passed 54/54 each with two workers and zero retries. New tests cover default cache reuse, rechecking supplied packs and ordered cross-bank matches with same-bank precedence. The genuine static build generated 20 pages, with 982,063 bytes of JavaScript. All 180 records extracted from its five packs matched the baseline by ID and content. No benchmark markers appeared in the export. [Hosted M9.P CI run #18](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52287784991) passed at `b3c3af6`.

## Changes and decision

- The old combine path normalized almost the entire native collection per personal question. At 1,000 personal records isolated combination took 12,409 ms (12,215–12,663) and fell to 80 ms. A fingerprint map preserves all native matches in order and same-bank precedence. ASCII uses equivalent lowercase conversion while other text retains English locale handling.
- Coverage reuses validated collections. Default native loading is cached and explicit inputs always checked. Setup and start share the provider pool. Setup reuses allocation across modes with identical quotas. Failed selection still computes full diagnostics. Settings reuses native coverage for an empty personal bank.
- Before adopting 5,400, compare compressed static hosting and deferred bank loading against the same flows. Check cold startup and timed play on Poco X6. Physical devices, real networks, native Firefox/Safari and M10 effects remain unverified. All three schemas stay at version 1 and ordinary games still draw 10 questions per difficulty.

## Startup and native corpus delivery

**M9.P1 recommendation. Conditionally approve 5,400 and retain the shared deferred load.** At that size the median cold homepage took 106 ms instead of 408 ms on local uncompressed delivery. First Science setup took 207 ms instead of 50 ms. The full cold journey to a playable question improved in each paired scenario below. Before adopting the target, verify compressed delivery on the intended host and test first setup, responsiveness and timed play on Poco X6 with representative authored content. No production target changed.

### Why the homepage paid for all five packs

The root layout mounts GameProvider. The provider and persistence code imported the native loader through the shared questions entry point. Static JSON imports and module-level validation put all packs on the startup path. A warm HTTP cache still left the browser to execute code and validate the corpus in each new document.

Setup and Settings now request a single dynamic import. A shared promise covers concurrent callers and the cached result lasts for the document. The build can split this import across several files. Pack validation feeds cross-pack duplicate checks and coverage directly, avoiding repeat record validation. Explicit inputs still receive full checks. Indexed matching, personal exclusions, shared pools and allocation reuse remain in place. There is no background preload, separate hosting service or per-bank scheduler.

### Method

Compared the optimized M9.P export at `b3c3af6` with the candidate on the same M9.P machine and Chromium setup at 1440 × 900, light appearance. Used production exports for 180 genuine questions and the isolated 5,400 fixture. The loopback server resolved exported HTML and Next navigation payloads including dotted page paths. It served raw bytes, Node gzip defaults or Brotli quality 5 (br), with one-hour caching. Checked response Content-Encoding and Chromium encoded and decoded sizes. No missing routes or page errors were recorded.

Each profile had three fresh contexts. Values are medians with observed ranges in parentheses where shown. Times are milliseconds. Network rows use 40 ms latency and 10/4 Mbps down/up. Other rows use loopback. Only rows marked 4× use CPU slowdown. Results are local samples and can vary with scheduling, cache state and garbage collection.

### Cold journey without a reload

An additional 18 runs measured elapsed time from navigation through the greeting, a 60 ms sampling pause, New Game, Science and Begin to the first enabled answer grid. This measures the whole path directly. The main series below reloads before navigation to capture warm startup.

| 5,400 profile | Original | Deferred |
| --- | --- | --- |
| Raw | 849 (845–853) | 778 (759–795) |
| Brotli network | 1527 (1458–1558) | 1440 (1422–1440) |
| Brotli network 4× | 3071 (3066–3548) | 2523 (2489–2550) |

### Transfer and processing

All sizes below are bytes. Total transfer uses Chromium transferSize including navigation and estimated headers, sampled 60 ms after readiness, so prefetch timing matters. JS columns are cold body sizes. Pack columns count whole JS files containing pack JSON, including any other bundled code. Compact records alone occupy 167,646 and 4,449,073 bytes respectively.

| Profile | Cold transfer | JS decoded | JS encoded | Warm transfer | Pack files decoded through setup | Pack files encoded through setup |
| --- | --- | --- | --- | --- | --- | --- |
| 180 original raw | 889288 | 760331 | 760331 | 24302 | 219805 | 219805 |
| 180 deferred raw | 721655 | 592698 | 592698 | 24302 | 169272 | 169272 |
| 5,400 original raw | 5176024 | 5045961 | 5045961 | 24637 | 4505435 | 4505435 |
| 5,400 deferred raw | 721214 | 592731 | 592731 | 24302 | 4454902 | 4454902 |
| 5,400 original gzip | 352785 | 5045961 | 314533 | 6182 | 4505435 | 145949 |
| 5,400 deferred gzip | 222793 | 592731 | 185030 | 6145 | 4454902 | 131098 |
| 5,400 original br | 280660 | 5045961 | 244236 | 5858 | 4505435 | 84992 |
| 5,400 deferred br | 211055 | 592731 | 175135 | 5813 | 4454902 | 70825 |

Originally every pack file arrived on the homepage. With deferral, cold and warm homepages contained zero pack bytes. Each distinct pack file arrived once across two starts in the same document (one file at 180, two at 5,400). Resume required none. The synthetic templates and repeated provenance compress exceptionally well. Independently authored content could transfer substantially more bytes.

Readiness means the saved profile greeting was visible. Script is CDP ScriptDuration, heap is sampled JSHeapUsedSize in MiB without forced collection, and max is the longest observed main-thread long task (zero means none reached 50 ms). Compression reduced original transfer sharply but left 5,045,961 decoded JS bytes and substantial execution time at 5,400.

| Profile | Cold ready | Script | Max | Heap | Warm ready | Script | Max | Heap |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 180 original raw | 136.2 (135.2–156) | 40.9 | 0 (0–0) | 4.2 | 89.1 (85.7–96) | 23 | 0 (0–0) | 5.7 |
| 180 deferred raw | 107.1 (102.7–122.7) | 22.2 | 0 (0–0) | 3.5 | 72.2 (70.6–79.3) | 7.5 | 0 (0–0) | 5.5 |
| 180 original raw 4× | 626.5 (610–651.5) | 212.1 | 122 (115–124) | 4.2 | 271.4 (263.5–274.7) | 111.5 | 86 (77–93) | 5.7 |
| 180 deferred raw 4× | 570.7 (568.5–575.2) | 124.4 | 124 (119–131) | 3.5 | 188.4 (164.7–209.7) | 30.6 | 0 (0–0) | 5.5 |
| 5,400 original raw | 407.9 (383.6–722) | 285.9 | 262 (257–471) | 23.7 | 320.9 (305.2–362.1) | 247.1 | 242 (230–246) | 36.7 |
| 5,400 deferred raw | 106.1 (87.3–117.9) | 21.2 | 0 (0–0) | 3.5 | 31.3 (30.5–33.7) | 5.3 | 0 (0–0) | 5.5 |
| 5,400 original gzip | 371.8 (368.3–382.7) | 269.9 | 249 (248–265) | 23.7 | 315 (310.1–318.4) | 234.6 | 229 (222–239) | 36.9 |
| 5,400 deferred gzip | 110.1 (90.2–114.3) | 21.4 | 0 (0–0) | 3.5 | 75.3 (47–89.9) | 6.4 | 0 (0–0) | 5.5 |
| 5,400 original br | 383.6 (375.3–387.9) | 270.5 | 253 (249–265) | 23.5 | 313.6 (313.4–354.9) | 246.8 | 242 (235–272) | 36.7 |
| 5,400 deferred br | 106.2 (105.7–107.1) | 21.7 | 0 (0–0) | 3.5 | 31.6 (31.5–89.8) | 5.3 | 0 (0–0) | 5.5 |
| 5,400 original raw 4× | 1950.6 (1949.5–1971.4) | 1505.2 | 1387 (1380–1396) | 23.5 | 1633.8 (1628.7–1634.3) | 1291.7 | 1251 (1244–1297) | 40.2 |
| 5,400 deferred raw 4× | 534.2 (513.5–547.1) | 119.3 | 121 (114–126) | 3.5 | 188.7 (183.2–191.2) | 30.6 | 0 (0–0) | 5.5 |
| 5,400 original br 4× | 2004.2 (1846.6–2498.1) | 1575.9 | 1460 (1303–1926) | 23.6 | 1685.1 (1602.2–2027.1) | 1375.7 | 1339 (1242–1621) | 36.7 |
| 5,400 deferred br 4× | 526.3 (515–539.7) | 116.8 | 126 (113–129) | 3.5 | 204 (184.3–215.7) | 30.8 | 0 (0–0) | 5.5 |
| 5,400 original raw network | 4637.5 (4617.1–4654) | 279.1 | 252 (250–261) | 23.1 | 362.8 (351.3–421.1) | 243.6 | 239 (223–271) | 36.3 |
| 5,400 deferred raw network | 734.9 (718.1–783.4) | 25.9 | 0 (0–0) | 3.2 | 104.9 (103.6–134.9) | 6.2 | 0 (0–0) | 4.9 |
| 5,400 original gzip network | 785.8 (772.3–914.6) | 283.5 | 261 (251–359) | 23.1 | 379.9 (369–402.1) | 245 | 239 (227–240) | 36.3 |
| 5,400 deferred gzip network | 433.4 (405.6–446) | 22.1 | 0 (0–75) | 3.2 | 110.8 (86.4–120.4) | 5.3 | 0 (0–0) | 4.8 |
| 5,400 original br network | 771.6 (754.5–794.5) | 302.3 | 280 (255–285) | 23.1 | 363.8 (351.7–418.7) | 245.4 | 240 (231–294) | 36.3 |
| 5,400 deferred br network | 402.9 (384.9–419.2) | 21.7 | 0 (0–0) | 3.2 | 103.5 (87.3–107.5) | 5.4 | 0 (0–0) | 4.8 |

### Setup and game start

Science measures category click to enabled Begin. Start measures Begin to the first enabled answer grid. After quitting, the same path ran again. Max covers navigation through the second start. Load runs from the first deferred pack request to enabled setup. Tail starts at the last pack response and includes processing, validation, rendering and observation. Original loads are part of startup.

| Profile | Science | Repeat | Start | Restart | Max | Load | Tail |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 180 original raw | 41.4 (39.7–50) | 17 (16.6–17.8) | 327.3 (324.5–336.3) | 16.5 (15.8–17.4) | 0 (0–0) | — | — |
| 180 deferred raw | 48.5 (43.8–51.3) | 18.3 (18.2–20.7) | 333.2 (329.8–366.4) | 15.3 (12.5–15.7) | 0 (0–0) | 27.1 (20.1–28) | 25.5 (18.5–26.4) |
| 180 original raw 4× | 219.9 (212.2–240.3) | 72.7 (68.1–79.3) | 427.7 (416.6–437.4) | 66.4 (63.6–71.6) | 82 (78–87) | — | — |
| 180 deferred raw 4× | 218.1 (205.1–218.9) | 68.8 (68.3–79.2) | 477.1 (474.6–480.7) | 71 (52.5–78.6) | 87 (86–89) | 90.9 (89.6–96) | 89.4 (88.1–94.7) |
| 5,400 original raw | 49.8 (45.8–64.2) | 23.3 (21.6–24.4) | 349.8 (344–351.4) | 12.1 (11.8–25.7) | 0 (0–0) | — | — |
| 5,400 deferred raw | 206.9 (205.4–235.1) | 26.6 (19.5–29.3) | 345.1 (343.8–360.6) | 13.4 (12.3–16.9) | 124 (123–144) | 186.3 (184.7–209.6) | 169.7 (166.5–193.3) |
| 5,400 original gzip | 45.1 (44.9–53.2) | 19.7 (17.7–19.8) | 351.3 (345.8–354.4) | 15.3 (12.5–15.4) | 0 (0–0) | — | — |
| 5,400 deferred gzip | 205.6 (203.4–210.2) | 19.3 (19.2–22) | 336.1 (332.4–337.3) | 13.8 (13.3–14.7) | 122 (121–122) | 180.3 (179.9–183) | 167.6 (166.4–168.9) |
| 5,400 original br | 64.4 (50.7–70.1) | 20.6 (19.3–22.4) | 349 (345.5–389.9) | 13.1 (12.4–13.4) | 0 (0–0) | — | — |
| 5,400 deferred br | 208.2 (203.3–211.9) | 20.2 (19.1–20.3) | 342.3 (331.2–348.4) | 13.3 (12.4–14.2) | 121 (120–123) | 180 (178.4–186.5) | 166.5 (165.4–171.5) |
| 5,400 original raw 4× | 257.8 (237.5–263.4) | 102.1 (102–112) | 505.1 (502.2–510.1) | 61.5 (60.9–68.3) | 86 (84–92) | — | — |
| 5,400 deferred raw 4× | 895.1 (841.1–895.5) | 92.7 (90.3–98) | 500.5 (498.3–509.8) | 65.2 (55.1–78.4) | 628 (597–644) | 741.7 (711.3–765.4) | 726.7 (696–749) |
| 5,400 original br 4× | 260.8 (247.7–366.4) | 116.5 (98.3–122.7) | 521.1 (494.5–565.7) | 74.5 (69.7–82.9) | 88 (82–94) | — | — |
| 5,400 deferred br 4× | 839.7 (833.1–862.6) | 87.8 (81.4–94.6) | 497.2 (490.7–513.5) | 62.5 (60.9–80.2) | 606 (600–617) | 716 (708.4–734.6) | 703.7 (695.6–721.8) |
| 5,400 original raw network | 183 (175.6–199.3) | 20.3 (18–41.1) | 393.1 (384.9–395.3) | 79 (75.4–81.2) | 0 (0–0) | — | — |
| 5,400 deferred raw network | 4049 (4048.3–4080) | 16.1 (15.5–17.7) | 404.6 (383.6–414.4) | 84 (82.4–84.1) | 130 (126–132) | 3883 (3866.8–3904.1) | 169 (165.5–194.5) |
| 5,400 original gzip network | 178.6 (175.6–194.5) | 31.4 (18–33) | 402.8 (383.1–405.4) | 70.3 (66.3–100.5) | 0 (0–0) | — | — |
| 5,400 deferred gzip network | 492.8 (476.1–510.2) | 16.4 (16.2–16.8) | 393.1 (392.9–419.1) | 83.7 (69.2–85.4) | 124 (121–126) | 329.9 (323.4–353.8) | 164.8 (158.3–170) |
| 5,400 original br network | 165.9 (159.1–175.7) | 16.6 (16.5–24.4) | 383 (375–406.9) | 81.7 (67.7–96.8) | 0 (0–0) | — | — |
| 5,400 deferred br network | 422.9 (408.9–456.4) | 16.4 (15.7–17.2) | 404.3 (397.4–411) | 82.6 (70.1–88.3) | 122 (120–124) | 291.1 (290.2–305.2) | 167.9 (163.4–177.5) |

Uncompressed throttled delivery moved roughly four seconds to the first Science visit. With Brotli that visit took 423 ms. Under 4× CPU slowdown even local raw delivery produced a 628 ms median long task on first use. The combined Brotli network and CPU journey recorded a 653 ms median maximum during navigation and starts. This pause is the main remaining device risk. It occurs before the game clock starts.

### Direct routes, recovery and play

Direct Science and Settings used a cleared HTTP cache and waited for enabled Begin and import respectively. Resume reloaded the active game after five advances and checked question six. Heap samples include any retained browser allocations.

| Profile | Science | Max | Heap | Settings | Max | Heap | Resume | Max | Heap |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 180 original raw | 69.9 (68.7–88) | 0 | 18.1 | 108.1 (86.4–118.2) | 0 | 14.7 | 60.8 (48.8–62.7) | 0 | 11.9 |
| 180 deferred raw | 60.6 (58.3–65.3) | 0 | 15 | 68.1 (66–74.2) | 0 | 14.2 | 31.8 (31.3–32.8) | 0 | 10.8 |
| 180 original raw 4× | 355.9 (333.4–369.6) | 83 | 17.6 | 357.9 (355.7–402.8) | 86 | 19.4 | 249.6 (246.3–268.6) | 98 | 11.2 |
| 180 deferred raw 4× | 277.2 (274.9–290.2) | 0 | 14.7 | 308.9 (300.1–315) | 53 | 14.1 | 166.2 (162.6–168.9) | 0 | 10.5 |
| 5,400 original raw | 349.9 (332.8–367.6) | 225 | 54.5 | 367.8 (346.4–383.7) | 235 | 64.1 | 265.9 (263.8–283.4) | 233 | 36.3 |
| 5,400 deferred raw | 200.7 (198.7–206.4) | 101 | 28.3 | 221.8 (202.7–258) | 102 | 34.9 | 33.9 (30.8–73.7) | 0 | 24.8 |
| 5,400 original raw 4× | 1622.9 (1591–1665.8) | 1256 | 37.4 | 1614.9 (1542.3–1712.2) | 1267 | 44.4 | 1476.8 (1460.3–1498.4) | 1308 | 50.1 |
| 5,400 deferred raw 4× | 812.4 (776.7–818.7) | 540 | 18.2 | 840.1 (824.7–848.2) | 539 | 26.7 | 146.6 (145.3–180.2) | 0 | 23.6 |

Frame intervals and response times pool five answer and advance cycles per run. Long tasks count those starting during active play.

| Profile | Frame interval | Answer to feedback | Advance | Long tasks |
| --- | --- | --- | --- | --- |
| 180 original raw | 16.7 (16.6–16.8) | 17 (15.3–34) | 17.2 (14.6–33.5) | 0 |
| 180 deferred raw | 16.7 (16.5–16.8) | 16.6 (14.9–32.4) | 17.2 (16.6–34.4) | 0 |
| 180 original raw 4× | 16.7 (16.6–16.8) | 33.5 (30.7–40.7) | 34.1 (32.3–66.8) | 0 |
| 180 deferred raw 4× | 16.7 (16.5–33.3) | 33.7 (31.7–52.6) | 33.7 (31.4–53.3) | 0 |
| 5,400 original raw | 16.7 (16.6–16.8) | 16.7 (13.8–31.3) | 16.7 (15.4–33.3) | 0 |
| 5,400 deferred raw | 16.7 (16.6–16.8) | 16.8 (14.1–39.9) | 16.9 (15.8–26.3) | 0 |
| 5,400 original raw 4× | 16.7 (16.6–33.4) | 33.4 (30.9–46.6) | 34 (32–66.4) | 0 |
| 5,400 deferred raw 4× | 16.7 (16.6–16.8) | 33.8 (30.2–53.5) | 33.7 (30.6–50.8) | 0 |
| 5,400 original br network | 16.7 (16.6–16.7) | 16.9 (14.3–36.2) | 16.8 (15.1–33.1) | 0 |
| 5,400 deferred br network | 16.7 (16.6–16.8) | 16.2 (12.2–17.9) | 17.1 (16.2–33.5) | 0 |
| 5,400 original br 4× | 16.7 (16.6–50) | 37.9 (33.1–51.1) | 34.8 (32–105.9) | 0 |
| 5,400 deferred br 4× | 16.7 (16.5–33.4) | 33.4 (20.5–45.2) | 33.6 (29.7–50.4) | 0 |

### Safeguards and verification

Storage, History, profile access and saved snapshots remain independent of native availability. Setup and import wait for validation. Coverage stays hidden while pending. A failure shows an alert and reload action because the module runtime can retain a failed download. Reload can lose unsaved edits. It does not reset stored records. Import resolves the bank before opening the revision-checked transaction. New timers start after selection and restored timers retain absolute deadlines. No schema, rule or native record changed.

Local lint and type checking passed. Vitest passed 78/78 across 10 files. Two full Chromium runs passed 56/56 each with CI enabled, two workers and zero retries. New tests cover concurrent reuse, delayed delivery, hidden coverage, disabled admission, failed setup, retry and snapshot recovery. The original compatibility and performance tests remain. The final production build generated 20 static pages and 984,134 bytes of JavaScript. All five extracted packs validated without issues and contained exactly the original 180 records by ID and content. The export scan found no benchmark markers. [Hosted M9.P1 CI run #19](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52291779543) passed at `5422c87` with a Node.js 20 action deprecation warning.

M9.1A.1 subsequently approved the 5,400 target. The [roadmap](ROADMAP.md) assigns full authored-corpus benchmarking to M9.10, Poco X6 and animation testing to M10, and compressed hosting checks to M11.
