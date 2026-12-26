# Roadmap

## M1 — Foundation (complete)

Set up the static-export-compatible application, quality checks, and approved product documentation. The application includes a minimal identity page. Hosted CI run `51964429493` passed on the M1 baseline commit.

## M2 — Category catalog and question-bank architecture (implemented for review)

The typed category catalog, native/personal question record and pack contracts, pure validation and combination functions, coverage reports, native corpus directory, and isolated synthetic fixtures are implemented. No production question corpus, persistence, import UI, or gameplay is included.

## M3 — Core game engine (implemented for review)

Pure ordinary game selection, four mode definitions, scoring, typed and multiple-choice evaluation, serializable session transitions, absolute Time Crunch deadlines, encounter history, and the five-repeat suggestion state are implemented under `src/lib/game/`. UI, browser timers, persistence, tournament allocation, and production questions remain outside M3.

## M4 — Application Shell, Themes and Navigation (implemented for review)

The responsive shared shell, main menu, static category routes, History and About placeholders, not-found page, and Light/Dark/System appearance control are implemented. The appearance choice is localStorage-only and separate from gameplay data. Category pages browse the canonical registry without launching games.

## M5 — Gameplay, feedback, results, and repeat suggestions (implemented for review)

The static-compatible setup, `/play`, and `/result` routes connect the game engine to a client-memory coordinator. The native General Science pilot contains 36 of the 1,296-question target (1,260 remain). Sessions and encounter history survive client-side navigation only; refresh/close loses them. There is no question-pack import or guided expansion workflow. Native records have structural validation and recorded editorial/source review, not independent subject-matter fact-checking.

## Later milestones

- M7 — IndexedDB persistence, saved sessions and history interfaces.
- Tournament rules and allocation remain a later domain milestone.
- IndexedDB persistence, history, backup/restore, and scoped reset.
- Remaining independently authored and validated question corpus (1,260 questions).
- External-AI-assisted question-pack prompt and personal import/export workflow, only through the approved spoiler-reduction requirements.

Each milestone should be scoped and verified before its behavior is described as implemented. No backend, account service, external AI, analytics, ads, or hosting is part of the approved foundation.
