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

M9.1 completed all four Science banks with Chemistry and Physics. Hosted [run #17](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52193808137) passed. [M9.P](M9P.md) evaluates a larger proposal in isolation. The corpus now contains 180 of the target 1,296 native questions across five ordinary banks. The original 108 records are preserved. M9.2 through M9.10 remain planned, with 1,116 questions still to add across the remaining 31 ordinary banks, each with 12 questions per difficulty.

| Milestone | Subject or scope | Additional questions |
|---|---|---:|
| M9.0 | Compatibility safeguard | 0 |
| M9.1 | Science | 72 |
| M9.2 | History | 108 |
| M9.3 | Philosophy & Society | 144 |
| M9.4 | General Knowledge | 144 |
| M9.5 | Mathematics | 144 |
| M9.6 | Technology | 144 |
| M9.7 | Language & Literature | 144 |
| M9.8 | Arts & Culture | 144 |
| M9.9 | Sports & Games | 144 |
| M9.10 | Final corpus audit and regression testing | 0 |

## Later milestones

- M10 — visual refinement and final platform acceptance.
- M11 — deployment and release.

Each milestone should be scoped and verified before its behavior is described as implemented. No backend, account service, external AI, analytics, ads, or hosting is part of the approved foundation.
