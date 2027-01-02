# Roadmap

## M1 — Foundation (complete)

Set up the static-export-compatible application, quality checks, and approved product documentation. The application includes a minimal identity page. Hosted CI run `51964429493` passed on the M1 baseline commit.

## M2 — Category catalog and question-bank architecture (complete)

The typed category catalog, native/personal question record and pack contracts, pure validation and combination functions, coverage reports, native corpus directory, and isolated synthetic fixtures are implemented. No production question corpus, persistence, import UI, or gameplay is included.

## M3 — Core game engine (complete)

Pure ordinary game selection, four mode definitions, scoring, typed and multiple-choice evaluation, serializable session transitions, absolute Time Crunch deadlines, encounter history, and the five-repeat suggestion state are implemented under `src/lib/game/`. UI, browser timers, persistence, tournament allocation, and production questions remain outside M3.

## M4 — Application Shell, Themes and Navigation (complete)

The responsive shared shell, main menu, static category routes, History and About placeholders, not-found page, and Light/Dark/System appearance control are implemented. The appearance choice is localStorage-only and separate from gameplay data. Category pages browse the canonical registry without launching games.

## M5 — Gameplay, feedback, results, and repeat suggestions (complete)

The static-compatible setup, `/play`, and `/result` routes connect the game engine to a client-memory coordinator. M5 introduced the General Science pilot and atomic repeat suggestion. Hosted CI run [#11](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52005365099) passed, and gameplay and visual acceptance was approved.

## M6 — Subject and Grand Tournaments (complete)

The three-bank pilot introduced 108 of 1,296 native questions. All nine Subject Tournaments and five Grand variants share the same engine and routes; M6 coverage enabled Science and History Subject Tournaments plus all Grand formats with a valid Custom Mix selection. Hosted [run #12](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52034719120) passed on the M6 commit, and tournament gameplay and visuals were accepted.

## M7 — Persistence, Profiles and History (complete)

IndexedDB version 1 persists local player profiles, exact session snapshots, question encounters, personal questions, and app metadata. Game writes are transactional with a revision conflict safeguard. History, resume, saved results, and timed reload recovery use the existing static routes. M7 and M7.1 were accepted and hosted [run #14](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52075685917) passed.

## M8 — Question Bank Expansion, Backup and Recovery (complete)

Settings includes ordinary-bank coverage, guided external prompt generation, validated personal question-pack import/export, full version-1 JSON backup and transactional restore, and three confirmed reset scopes. Expansion suggestions link to affected ordinary banks; gameplay snapshots and timing rules are retained. Hosted [run #15](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52120564550) passed all checks, and visual and functional acceptance was approved.

## M9 — Native corpus expansion

M9.0 implemented the compatibility safeguard. Existing personal records and full backups remain valid when a native release introduces overlapping same-bank prompts. Native records take precedence in new gameplay; strict import admission and saved snapshots are preserved. Hosted [run #16](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52129596574) passed all checks.

M9.1 added Chemistry and Physics. Hosted [run #17](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52193808137) passed. [M9.P and M9.P1](M9P.md) measured scalability and deferred native loading. Hosted [run #19](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52291779543) passed for M9.P1.

M9.1A.1 raised the native target to 50 easy, 50 medium and 50 hard questions per ordinary bank. [Hosted run #20](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52297999214) passed for General Science. M9.1A.2 brought Biology to the same 150-question target. [Hosted run #21](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52351009683) passed for Biology. M9.1A.3 brought Chemistry to 150. [Hosted run #22](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52364123671) passed for Chemistry.

M9.1A.4 completed M9.1A by bringing Physics to 150. All four Science banks meet the target, with 600 questions in total. [Hosted run #23](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52374624022) passed for Physics.

M9.2.1 brought Ancient & Prehistory to 150 questions. [Hosted run #24](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52401386526) passed for Ancient & Prehistory.

M9.2.2 through M9.2.4 completed History. [Hosted run #25](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52408110386) passed at `1386457`.

M9.3 completed Philosophy & Society. Science, History and Philosophy & Society each have 600 questions across four ordinary banks. The 12 packs contain 1,800 questions, 600 per difficulty. [Hosted run #26](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52415563469) passed at `2a0b75b`.

M9.4 completed General Knowledge at 2,400 questions. [Run #27](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52428868561) failed only the committed whitespace check. M9.4P removed the extra blank line at the end of the Pop Culture & Media pack. [Run #28](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52478837203) passed at `20a9a5c`.

M9.5 completed Mathematics at 3,000 questions across 20 ordinary banks. [Hosted run #29](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52489585743) passed at `c65c83e`.

M9.6 completed Technology at 3,600 questions. [Hosted run #30](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52548797905) passed at `d8c1513`.

M9.7 completed Language & Literature at 4,200 questions. M9.8 completed Arts & Culture at 4,800 questions in the same batch. [Hosted run #31](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52616236155) passed at `9f9cf9e`.

M9.9 reached the 5,400 target across 36 banks. The owner accepted it and [hosted run #33](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52658576642) passed at `3df873d`. The [M9.10 audit](M9.10.md) established conditional performance disposition B. The owner accepted M9, and hosted [run #34](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52669338906) passed on the M9.10 documentation commit. Independent specialist corpus review, remaining source checks, and player calibration remain outstanding.

| Milestone | Subject or scope | Additional questions | Cumulative |
|---|---|---:|---:|
| M9.0 | Compatibility safeguard | 0 | 108 |
| M9.1 | Chemistry and Physics | 72 | 180 |
| M9.P1 | Startup optimization | 0 | 180 |
| M9.1A.1 | General Science | 114 | 294 |
| M9.1A.2 | Biology | 114 | 408 |
| M9.1A.3 | Chemistry | 114 | 522 |
| M9.1A.4 | Physics | 114 | 636 |
| M9.2.1 | Ancient & Prehistory | 114 | 750 |
| M9.2.2 | Medieval & Early Modern | 150 | 900 |
| M9.2.3 | Modern World | 150 | 1,050 |
| M9.2.4 | Philippine & Asian History | 150 | 1,200 |
| M9.3.1 | Logic & Critical Thinking | 150 | 1,350 |
| M9.3.2 | Ethics & Political Philosophy | 150 | 1,500 |
| M9.3.3 | Sociology & Anthropology | 150 | 1,650 |
| M9.3.4 | Psychology & Culture | 150 | 1,800 |
| M9.4.1 | World Trivia | 150 | 1,950 |
| M9.4.2 | Geography & Places | 150 | 2,100 |
| M9.4.3 | Arts & Literature | 150 | 2,250 |
| M9.4.4 | Pop Culture & Media | 150 | 2,400 |
| M9.5.1 | Arithmetic & Algebra | 150 | 2,550 |
| M9.5.2 | Geometry | 150 | 2,700 |
| M9.5.3 | Statistics & Probability | 150 | 2,850 |
| M9.5.4 | Problem Solving | 150 | 3,000 |
| M9.6.1 | Computing | 150 | 3,150 |
| M9.6.2 | Internet & Cybersecurity | 150 | 3,300 |
| M9.6.3 | Engineering | 150 | 3,450 |
| M9.6.4 | Space & Emerging Tech | 150 | 3,600 |
| M9.7.1 | English Usage | 150 | 3,750 |
| M9.7.2 | World Literature | 150 | 3,900 |
| M9.7.3 | Mythology | 150 | 4,050 |
| M9.7.4 | Rhetoric & Writing | 150 | 4,200 |
| M9.8.1 | Visual Arts | 150 | 4,350 |
| M9.8.2 | Music | 150 | 4,500 |
| M9.8.3 | Film & Theater | 150 | 4,650 |
| M9.8.4 | Food & Traditions | 150 | 4,800 |
| M9.9.1 | Global Sports | 150 | 4,950 |
| M9.9.2 | Olympics | 150 | 5,100 |
| M9.9.3 | Board & Card Games | 150 | 5,250 |
| M9.9.4 | Esports & Video Games | 150 | 5,400 |
| M9.10 | Final corpus audit and regression testing | 0 | 5,400 |

## M10–M12 direction

M10.2 established the shared visual identity and design foundation. The owner accepted its visuals, and hosted [CI run #37](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52787303647) passed on `b5861dcb2d05c692af93a7810e024a37cbfcb064`. M10.3 added the gameplay shell, HUD, answer grid, committed feedback, and final-five-second timer warning. The owner accepted M10.3, and hosted [CI run #38](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52807816975) passed on `83428ea84263779d8cc8306784a075c791186676`. M10.4 added automatic and manual advancement, pause and resume, and lifecycle recovery. The owner accepted M10.4, and hosted [CI run #39](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52875837772) passed all 15 steps on `8b3439019d2415cea57d0e45704f9dda34838f5d`. M10.5 added derived session streaks, milestone messages, and expressive feedback. The owner accepted M10.5, and hosted [CI run #40](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52888572353) passed all 15 steps on `6c87f53df41acbc26cc26ee48c97b90e860e0d8a`. M10.6B integrates original hero, category and theme artwork across home, category selection, setup and gameplay. The owner accepted M10.6B, and hosted [CI run #41](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52957069361) passed all 15 steps on `c2d59b4cc4cb439e2534325ba82793a06ba114ce`. M10.7B adds derived awards and statistics with a finite celebration after newly completed results. The owner accepted M10.7B, and hosted [CI #42](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52987259425) passed all 15 steps on `667201e67e2e06aca728f037fa28a71ab0a7ccfc`. M10.8 adds local gameplay sound effects and browser-local audio preferences. M10.8P.1 adds abandoned-game resume and individual History actions. It was manually accepted, and hosted CI #44 passed on its final commit. M10.8P.2 separates category, subject and mode selection and integrates the approved medallion package. See the [selection decisions](DESIGN_DECISIONS.md#selection-flow) and [application routes and artwork](ARCHITECTURE.md#application-shell-and-routes-m4m8) for current behavior.

| Milestone | Planned work |
| --- | --- |
| M10.3 | Gameplay layout and HUD redesign — owner accepted, hosted CI #38 passed |
| M10.4 | Three-second automatic advancement, pause and resume, manual preference and transitions — owner accepted, hosted CI #39 passed |
| M10.5 | Derived session streaks, milestone messages and expressive feedback — owner accepted, hosted CI #40 passed |
| M10.6B | Original hero, category and theme artwork integration — owner accepted, hosted CI #41 passed |
| M10.7B | Derived awards, results statistics and completion celebrations — owner accepted, hosted CI #42 passed |
| M10.8 | Original gameplay sound effects and browser-local audio preferences — owner accepted, hosted CI #43 passed |
| M10.8P.1 | Resume abandoned games and delete individual History entries — owner accepted, hosted CI #44 passed |
| M10.8P.2 | Separate category, subject and mode pages with medallions — owner accepted, hosted CI #45 passed |
| M10.8P.3 | Compact Settings refinements: Theme icons, selected-mode explanation, aggregate Question Bank counts, aligned file controls, and hold-to-confirm resets — owner accepted, hosted CI #46 passed |
| M10.8P.4 | Configurable background music and difficulty-based tracks — owner accepted; hosted CI #48 passed on the accepted revision |
| M10.8P.5 | Decorative Home motion with reduced-motion support — owner accepted; hosted CI #48 passed on the accepted revision |
| M10.9 | Physical performance and regression audit — owner accepted with conditional performance disposition B; see [audit limits](../PROGRESS.md#m109-physical-performance-and-regression-audit) |
| M11 | Hosting and offline-capable PWA |
| M12 | Persistent progression, achievements and mastery |

Daily challenges, challenge codes, unlockable cosmetics and other longer-term mechanics remain deferred.

## Release acceptance requirements

- M9 — closed with conditional performance acceptance. Independent specialist review, outstanding reference checks, and player calibration remain open.
- M10.0 and M10.0F — the Poco X6 baseline and gameplay layout correction were verified. M10.0F closed at `64d731b` with [hosted CI #35](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52739759910).
- M10.1 — [Poco X6 timer measurements](../PROGRESS.md) cover the corrected initial countdown and timeout scheduling. M10.1 was accepted after [hosted CI #36](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52747677339) passed on `5183af4`. Test future animations and performance on the physical Poco X6 before final platform acceptance.
- M10.3 — owner acceptance and hosted CI #38 are recorded above. Physical Poco X6 checks remain open.
- M10.4 — owner acceptance and hosted CI #39 are recorded above. The advancement preference remains browser-local and outside version-1 backups. Physical Poco X6 acceptance remains open.
- M10.5 — owner acceptance and hosted CI #40 are recorded above. Physical Poco X6 responsiveness checks remain open.
- M10.6B — owner acceptance and hosted CI #41 are recorded above. Physical Poco X6 checks remain open.
- M10.7B — owner acceptance and hosted CI #42 are recorded above. See [Results verification](../PROGRESS.md) for local Chromium evidence and production measurements. Physical Poco X6 checks remain open.
- M10.8 — the owner accepted gameplay and sound. [Hosted CI #43](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/53043121196) passed all 15 steps on `d02fb28370ca60155992e3ebfb8c807fe1c86bd1`. See [Gameplay sound effects](../PROGRESS.md) for preference behavior, cue mapping, provenance and asset sizes. Physical Poco X6 sound and performance checks and native accessibility acceptance remain open.
- M10.8P.1 — restores abandoned games and adds individual History deletion and result navigation without changing IndexedDB or backup version 1. The owner accepted this change and hosted CI #44 passed.
- M10.8P.2 — separates category, subject and mode selection and integrates medallions. The owner accepted the work. Hosted CI #45 passed all 12 workflow steps on the final push, including 290 unit tests, 142 Chromium tests and the 70-page production export.
- M10.8P.3 — compacts Settings while preserving the profile, appearance, gameplay, sound, question bank and data management controls. Hosted CI #46 passed all 12 steps on the accepted commit, including 290 unit tests, 147 Chromium tests and the 70-page export.
- M10.8P.4–P.5 — adds local background music and Home motion with reduced-motion support, followed by accepted UI refinements. The owner accepted the audiovisual presentation. Hosted [CI #48](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/53246907369) passed all 12 steps on `090aa22a4b1f8ae0f0505edcaaa7c6f7810ed3fb`, including 304 unit tests, 157 Chromium tests and a 70-page export. A new local full Chromium run after final refinements was deferred by the owner.
- M10.9 — owner accepted conditional physical/performance disposition B. The POCO X6 audit observed Home and gameplay behavior, but active-play frame sampling included idle time and did not complete matched journey or precise timer-latency measurements. Hardware metrics, direct speaker latency, some physical recovery/mode/theme paths, native accessibility and non-Chromium checks remain open. See the [audit summary](../PROGRESS.md#m109-physical-performance-and-regression-audit).
- M11 — verify compressed static delivery on the selected production host before release.

Each milestone should be scoped and verified before its behavior is described as implemented. No backend, account service, external AI, analytics, ads, or hosting is part of the approved foundation.
