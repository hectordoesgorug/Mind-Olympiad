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

## M6 — Subject and Grand Tournaments (implemented for review)

The three-bank pilot contains 108 of 1,296 native questions, with 1,188 remaining. All nine Subject Tournaments and five Grand variants share the same engine and routes; current coverage enables Science and History Subject Tournaments plus all Grand formats with a valid Custom Mix selection. Sessions and encounter history remain in memory. Editorial/source review is recorded for the question records; independent subject-matter verification remains outstanding.

## Later milestones

- M7 — IndexedDB persistence, saved sessions and history interfaces.
- IndexedDB persistence, history, backup/restore, and scoped reset.
- M9 — remaining independently authored and validated question corpus (1,188 questions).
- External-AI-assisted question-pack prompt and personal import/export workflow, only through the approved spoiler-reduction requirements.

Each milestone should be scoped and verified before its behavior is described as implemented. No backend, account service, external AI, analytics, ads, or hosting is part of the approved foundation.
