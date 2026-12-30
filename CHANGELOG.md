# Changelog

Notable changes to Mind Olympiad are recorded here.

## Unreleased

- M9.10 audited all 5,400 authored questions and measured startup, gameplay and personal banks in the [production export](docs/M9.10.md). The report records first-use delays and a possible timer display issue. No gameplay or content changes.

- M9.9 added 600 Sports & Games questions across Global Sports, Olympics, Board & Card Games, and Esports & Video Games. All 36 banks now meet the 150-question target. All nine Subject Tournaments have native coverage. With fresh history, Expert Mix uses all 1,800 hard questions in 60 games and repeats all 30 in game 61.

- M9.8 added 600 Arts & Culture questions across Visual Arts, Music, Film & Theater, and Food & Traditions. The 32 populated banks provided 4,800 questions and eight Subject Tournaments. Expert Mix supported 53 repeat-free games with fresh history.

- M9.7 added 600 Language & Literature questions. English Usage, World Literature, Mythology, and Rhetoric & Writing brought the total to 4,200. With fresh history, Expert Mix delivered 46 games before the first repeat.

- Added 600 Technology questions across Computing, Internet & Cybersecurity, Engineering, and Space & Emerging Tech. The six populated Subject Tournaments each drew from 600 questions. Expert Mix supported 40 repeat-free games from fresh history.

- Added 600 Mathematics questions across Arithmetic & Algebra, Geometry, Statistics & Probability, and Problem Solving. The five populated Subject Tournaments each drew from 600 questions. Expert Mix then had 1,000 hard questions, enough for 33 repeat-free games with fresh history.

- Completed General Knowledge with four 150-question banks and a 600-question Subject Tournament pool. This brought the corpus to 2,400 questions. Expert Mix then provided 26 full repeat-free games from a fresh history, with 20 unseen questions remaining for game 27.

- Completed Philosophy & Society with four 150-question banks and a 600-question Subject Tournament pool. The 12 populated banks contain 1,800 questions. Expert Mix now supports 20 repeat-free games for a fresh player.

- Completed History with 150 questions each in Medieval & Early Modern, Modern World and Philippine & Asian History. All eight Science and History banks now support five repeat-free ordinary games for a fresh player. Each Subject Tournament draws from 600 questions.

- Added 114 Ancient & Prehistory questions. New players can now complete five ordinary games without repeats in each of the five populated banks. The native corpus contains 750 questions.

- Added 114 Physics questions, completing M9.1A. Each of the four Science banks now supports five repeat-free ordinary games for a new player. Science accounts for 600 of the 636 native questions.

- Added 114 Chemistry questions. Chemistry now supports five repeat-free ordinary games for a new player. Three banks have reached 150 questions each.

- Added 114 Biology questions. Biology and General Science each support five repeat-free ordinary games for a new player. The five populated banks now contain 408 native questions.

- Raised the native target to 5,400 and added 114 General Science questions. A new player can complete five ordinary General Science games before repeats. The gameplay minimum remains 10 questions per difficulty.

- Deferred native questions until setup or Settings and added loading and retry feedback. Saved games can resume independently.
- Indexed native prompts for personal-bank checks and reused native validation, playable pools and setup coverage to reduce repeated work.

- Established the Next.js App Router, React, strict TypeScript, Tailwind CSS, ESLint, Vitest, and Playwright foundation.
- Added a minimal identity page and static export configuration.
- Added the ordered typed category registry and catalog access functions.
- Defined native/personal question records, provenance, versioned question packs, validation and duplicate diagnostics, native/personal combination, and coverage reports.
- Added isolated synthetic fixtures and focused catalog/question-data tests.
- Documented M2 data boundaries and future external-AI-assisted expansion requirements.
- Added pure ordinary game modes, history-aware 10/10/10 question selection, weighted scoring, conservative answer evaluation, serializable session transitions, absolute Time Crunch deadlines, encounter tracking, and non-blocking repeat-suggestion state.
- Added deterministic game-domain tests using isolated synthetic question fixtures.
- Added the shared responsive shell, laurel wordmark, main menu, canonical category browsing routes, History and About placeholders, and a styled not-found page.
- Added Light, Dark, and System appearance selection with system preference tracking and a narrowly scoped localStorage preference.
- Expanded Chromium coverage for route navigation, catalog order, themes, storage failure, keyboard focus, and five responsive viewport widths.
- Added setup screens for all catalog routes, with only the General Science ordinary bank enabled from its 36-question native pilot (12 per difficulty).
- Added in-memory session coordination, `/play` and `/result`, four ordinary modes, engine-backed feedback/scoring, absolute-deadline Time Crunch, manual progression, resume/quit flows, and a dismissible five-repeat expansion suggestion.
- Added native-pack validation and integrity tests while preserving the separate personal-pack validator. No persistence or import/expansion workflow was added.
- Added M5 browser coverage for setup, mode interactions, answer feedback, typed answers, timer expiry after client-side navigation, duplicate submissions, results, resume/abandon, repeat suggestions, accessibility, themes, and responsive gameplay.
- Expanded the pilot to 108 native records across General Science, Biology, and Ancient & Prehistory, with cross-pack validation and source-review provenance.
- Added coverage-driven Subject and Grand Tournament setup and allocation, including split group quotas, Lightning Mix timers, 900-point Expert Mix, and replayable Custom Mix selections using the shared engine and routes.
- Added native IndexedDB v1 storage for local profiles, sessions, encounters, personal questions and metadata, with atomic outcome writes, stale revision protection and recoverable storage errors.
- Added persisted profile greetings, latest-50 game history, saved result links, exact resume and timed reload recovery.
- Added Question Bank settings, ordinary-bank prompt generation, spoiler-free personal-pack review and atomic import, export, and repeat-suggestion expansion links.
- Added version-1 complete backups, transactional replacement restoration, scoped resets and separate appearance-persistence recovery feedback.
- Preserved valid personal questions across native corpus expansions, with native precedence in new games, strict import collision checks, complete exports and backups, and count-only Settings exclusion reporting.
- Added 36 native Chemistry questions and 36 native Physics questions, completing all four Science banks and increasing native coverage to 180 questions across five ordinary banks.
