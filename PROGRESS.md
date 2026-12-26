# Project Progress

## Current milestone

M3 — core game engine, implemented for review.

## Implemented

- Minimal responsive home page showing Mind Olympiad, OLYMPIAD, and Trivia Championship.
- Next.js App Router with static export configuration.
- Strict TypeScript, Tailwind CSS, ESLint, Vitest, and Playwright Chromium configuration.
- Initial documentation and CI quality gate.

## M2 implemented

- Typed ordered catalog with 10 main categories, 50 children, 36 ordinary banks, 9 subject tournaments, and 5 Grand Tournament variants.
- Pure catalog accessors, typed question/provenance model, native/personal ID namespaces, version-1 JSON pack parser and validator.
- Record and collection validation, exact normalized-prompt duplicate diagnostics, native/personal combination, and per-bank/difficulty coverage reports.
- Isolated synthetic fixture data for all difficulties, several banks, both origins, Unicode/math, duplicate/malformed records and packs, and empty/partial/minimum/target coverage.
- No production question records, game-selection logic, tournament allocations, UI, or persistence were added.

## M3 implemented

- Added four typed ordinary modes with progressive or shuffled order, multiple-choice or typed answers, and Time Crunch deadlines.
- Added history-aware ordinary selection with exact 10/10/10 quotas, native/personal eligibility, immutable snapshots, stable choice permutations, and typed per-difficulty coverage diagnostics.
- Added weighted scoring, result mastery/greeting thresholds, conservative Unicode typed-answer matching, feedback-safe question presentation, and immutable start/answer/timeout/advance/abandon transitions.
- Added absolute question deadlines, idempotent timeout processing, per-outcome encounter updates, and one non-blocking five-repeat suggestion state with responsible bank IDs.
- Added synthetic game-domain tests under `src/lib/game/`; no fixtures were added to production question data.
- M3 local verification passed: `npm run lint`; `npm run typecheck`; `npm test` (6 files, 30 tests); `npm run test:e2e` (1 Chromium home-page test); `npm run build` (static `/` and `/_not-found`); `npm run check:docs` (11 required paths/links in 11 Markdown files); and `git diff --check`.
- Hosted CI has not run for M3. The existing home-page browser test passes, but game behavior has domain tests only because M3 does not add gameplay UI.

## Still not implemented

- Production question corpus, tournament allocations, gameplay screens, themes, and navigation.
- IndexedDB persistence, profiles, game history, backup/restore UI, or reset controls.
- Any runtime backend, authentication, analytics, advertisements, or external AI service.

## Verification status

Local checks completed on the initial foundation:

- `npm ci` — passed; npm reported 0 vulnerabilities.
- `npm run lint` — passed without warnings.
- `npm run typecheck` — passed.
- `npm test` — passed (1 test).
- `npm run test:e2e` — passed (1 Chromium test; 390px, 768px, and 1440px widths).
- `npm run build` — passed; `/` and `/_not-found` were prerendered as static pages.
- `npm run check:docs` — passed; all 11 required paths and links in 10 Markdown files validated.
- `git diff --check` — passed after final whitespace cleanup.

M1 hosted GitHub Actions run [51964429493](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/51964429493) passed all checks on baseline commit `956ebf3350d29872034cbf9516fbe04c6d6831c5`.

M2 local verification:

- `npm run lint` — passed without warnings.
- `npm run typecheck` — passed.
- `npm test` — passed (5 files, 21 tests).
- `npm run test:e2e` — passed (1 Chromium test; existing identity page and 390px, 768px, and 1440px widths). Playwright logged environment color and filesystem-speed notices.
- `npm run build` — passed; `/` and `/_not-found` were statically prerendered.
- `npm run check:docs` — passed; 11 required paths and links across 11 Markdown files.
- `git diff --check` — passed; a separate scan also checked trailing whitespace in all 21 changed and untracked files.

No M2 hosted CI, native Firefox/Safari, physical-device, or manual accessibility acceptance has been performed.
