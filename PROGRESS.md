# Project Progress

## Current milestone

M7 — Persistence, Profiles and History, implemented locally for persistent-gameplay review.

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

## M4 implemented

- Replaced the foundation page with the shared shell and four-card main menu, including an original laurel mark, responsive header, contextual back links, skip navigation, and footer.
- Added `/categories` and ten catalog-generated `/categories/[mainSlug]` routes. Each child page renders the canonical five ordered entries without starting a session.
- Added `/history`, `/settings`, `/about`, and a shared not-found page. History is explicitly empty/unavailable; About distinguishes implemented structure from planned play.
- Added Light, Dark, and System themes with semantic tokens, pre-hydration application, operating-system change handling, and one appearance-only localStorage value with an in-memory fallback.
- Added Playwright coverage for every main destination, all category/child labels and order, browser Back/direct routes, invalid paths, theme behavior, storage failure, keyboard focus, and responsive layout at five widths.
- M4 local verification passed: `npm run lint`; `npm run typecheck`; `npm test` (6 files, 30 tests); `npm run test:e2e` (6 Chromium tests); `npm run build` (17 static pages, including the main routes and ten category paths); `npm run check:docs` (11 required paths/links across 11 Markdown files); and `git diff --check`.
- Chromium responsive checks passed without horizontal overflow at 320, 390, 768, 1024, and 1440 CSS pixels in Light and Dark. Keyboard checks verified skip navigation and visible focus on primary links. A 640 CSS-pixel viewport was inspected as the closest available reflow equivalent to 200% zoom on a 1280 CSS-pixel viewport; actual browser zoom was not automated.
- Reviewed static-export screenshots for Light/Dark menu and category pages, a Science child page, Settings, and mobile layouts. Core text/accent combinations were checked for contrast; the lighter-theme gold text was darkened to retain readable contrast.
- Preview images from M4 were in the ignored local `test-results/m4-previews/` directory. Hosted GitHub Actions run [#8](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/51982527116), run ID `51982527116`, passed on push to `main` at `9f6f8a1e365d63885913cc57651ab02c56cfd30e`. No physical-device or non-Chromium browser acceptance has been performed.

## M5 implemented for local review

- Added the General Science native pilot at `sci-general`: 36 records, 12 per difficulty, stable `native:` IDs, four distinct choices, aliases, explanations, and source links. The provenance records editorial/source review; automated structural validation is not independent factual verification, and no subject-matter expert review is claimed.
- Added a static native loader that validates the native envelope and records separately from the existing personal-pack validator. Malformed data fails closed to an empty playable pool. No other native ordinary bank is populated; 1,260 of the 1,296-question target remain.
- Updated every category child route to a setup screen. It exposes the five ordered entries and four ordinary modes; only General Science starts a game while other banks show their coverage shortfall. Existing tournament entries remain unavailable.
- Added the client-memory game coordinator and `/play` and `/result`. Gameplay uses engine selection, grading, scoring, deadlines, result classification, and repeat tracking. Client navigation retains state; refresh and close lose sessions and encounters. No persistence or import/expansion action is implemented.
- Added answer feedback with manual progression, input validation, quit confirmation, main-menu resume, result replay, and a one-time dismissible repeat suggestion. Time Crunch uses absolute deadlines, checks elapsed time after client navigation, and does not auto-advance.
- Expanded native unit and Playwright coverage for pilot integrity, setup, modes, feedback, typed answers, timeout, duplicate submission, results, navigation, repeat suggestion, keyboard use, themes, and responsive layouts.
- M5 local verification passed: `npm run lint`; `npm run typecheck`; `npm test` (7 files, 34 tests); `npm run test:e2e` (16 Chromium tests); `npm run build` (19 statically generated pages, including `/play`, `/result`, and all ten category routes); `npm run check:docs` (11 required paths/links in 11 Markdown files); and `git diff --check`. A separate trailing-whitespace scan of changed/new source files found none.
- Verified the export includes `/play` and `/result`. `next-env.d.ts` remains locally generated and ignored; it is absent from `git ls-files`. Preview screenshots for setup, Standard, Time Crunch, No Choice, correct/incorrect feedback, results, repeat suggestion, and mobile Dark gameplay are in ignored `test-results/m5-previews/`.
- Static-export output and Chromium layouts were reviewed for clipping and horizontal overflow. Screenshots are local visual-review artifacts. M5 was committed at `c0e8d0a`, followed by the whitespace-only correction `3de54a4`. Hosted CI [run #10](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52003131514) on `3de54a4` passed lint, typecheck, and unit tests but failed Chromium (14 passed, 2 failed). The later checks were skipped. No physical-device, native Firefox/Safari, or independent subject-matter review has been performed.

## M5.2 repeat suggestion reliability

- Reproduced the suggestion presentation race on the original application by observing the first feedback DOM update at the fifth repeated question. Both affected browser tests observed feedback without the suggestion, which arrived in a separate update. The original tests used immediate locator counts and could advance past the suggestion before detecting it.
- The coordinator now publishes suggestion presentation with answer or timeout feedback in a single update at the existing threshold. The Play and Results screens share the same accessible region name. Dismissal or advancement hides the suggestion for the rest of the session.
- Browser tests track previously encountered question IDs, assert the exact fifth repeat, verify feedback and suggestion in the same DOM update, check absence before the threshold and after dismissal or advancement, and retain the visual previews. A timeout regression covers presentation without interrupting the countdown.
- Local Windows Chromium verification with retries disabled: the original two tests passed 10/10 executions on the baseline, and the new first-feedback assertions failed both tests before the fix. After the fix, the affected tests passed 3/3 each in isolation. Full-suite runs with four workers passed 16/17, 17/17, and 17/17; the first run timed out in an existing main-menu navigation test. Both additional runs with two workers (matching hosted CI concurrency) passed 17/17. All repeat-suggestion tests passed on every corrected run.
- Lint, typecheck, Vitest (7 files, 34 tests), production build (19 static pages), and documentation validation (11 required paths/links in 11 Markdown files) passed. Hosted [run #11](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52005365099) passed all checks on `9f34a108ada3c7a6ae03913006132b9c137bec6f`. M5 gameplay and visual acceptance was approved by the owner in Handover 6.0.

## M6 tournaments

- Three version-1 native packs supply 108 questions across General Science, Biology, and Ancient & Prehistory, with 12 questions at each difficulty per bank. The original General Science pack is preserved. New records include source links and editorial/source-review provenance; they await independent subject-matter review. Cross-pack ID collisions are rejected and cross-category prompt diagnostics are retained.
- Shared setup and allocation support all nine Subject Tournaments and five Grand variants, while keeping actual question ownership with ordinary banks. Subject Tournaments pool four sibling banks, All Categories and Lightning Mix pool all ordinary banks, and Custom Mix pools two to four distinct selected banks. Science vs Humanities selects five from each group per difficulty, with groups specified in Design Decisions. Expert Mix requires 30 hard questions (900 points); the other formats require 10/10/10 (600 points). Lightning Mix forces 7/10/13-second Time Crunch deadlines.
- The current pilot enables three ordinary banks, Science and History Subject Tournaments, and every Grand variant with sufficient coverage and valid Custom Mix choices. The seven other subjects remain blocked. All formats share memory-only sessions, question snapshots, mode-specific ordering, manual feedback, results, resume, replay, and atomic repeat-suggestion presentation. Sessions retain requested and effective modes and Custom Mix IDs for future persistence.
- Domain tests use isolated full-catalog synthetic fixtures, including four-bank selections, group shortfalls, cross-bucket prompt conflicts, deadlines, scoring, random-source failures, and shared encounter history. Browser tests exercise the pilot and preserve earlier gameplay coverage.
- Initial unit validation caught case-folded duplicate genotype choices in a new Biology record; the question was revised. Final lint, typecheck, and Vitest passed (8 files, 62 tests). The first expanded Chromium run passed 21/22, with a Lightning mode locator ambiguity. After scoping the locator, the isolated test passed and three full two-worker, zero-retry runs passed 22/22 each, including the final Custom Mix and mode metadata corrections. All repeat-suggestion tests passed in all four full-suite runs.
- Production build passed (19 static pages, including all ten category routes, `/play` and `/result`). Documentation validation passed (11 required paths/links in 11 Markdown files). The generated `next-env.d.ts` remains excluded from tracking. Eight local tournament screenshots are available under ignored `test-results/m6-previews/`, including a Dark mobile gameplay view. Hosted [run #12](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52034719120) passed every check on `8143b1c9c6ac74da62adc81eb58594a9147247ae`; tournament gameplay and visuals received owner acceptance.

## M7 persistence

- The `mind-olympiad` IndexedDB version 1 database stores `profile`, `sessions`, `question-encounters`, `personal-questions`, and `app-metadata`. Initialization is idempotent. The appearance setting remains in its existing localStorage key. Profile display names are trimmed with a 40-character limit and Champion default.
- Game outcomes commit the session and its changed encounter together with an expected metadata revision. Other transitions persist session and metadata. Duplicate or stale writes cannot increment an encounter again. React publishes committed data, blocks controls during writes, and offers refresh after storage or revision errors without deleting data.
- Static-compatible session ID links restore exact question snapshots, permutations, scores, feedback, repeat state and tournament metadata. The most recent unfinished game or final feedback is resumable. When a saved active deadline has expired, one timeout is committed and gameplay awaits manual advancement. Timers use the browser-local clock.
- History displays up to 50 latest entries while retaining all sessions; abandoned games are read-only and saved results can reopen or replay their previous setup. Local personal storage accepts validated additions without replacing native or existing personal records. Native corpus and game rules are preserved.
- Browser-local storage is tied to the origin and can be lost through deletion, eviction or private-session termination. Backup, restore, reset and personal import interfaces are not yet implemented.
- The first typecheck identified an implicit TypeScript index type in the saved-session validator; it was corrected. Early focused Chromium smoke checks passed (2/2 gameplay/menu and 6/6 home tests). The initial persistence-specific run passed 7/10; two elapsed-time tests navigated before the saved state was ready, and the unavailable-storage test restored its injected failure before the error surfaced. The tests were synchronized to the committed state and visible error.
- The first expanded full Chromium run passed 29/33; four tests read the former question while transaction-backed advancement was pending. Those checks now wait for the next active question before inspecting its prompt and choices. A duplicate-start regression brought the total to 34. The subsequent 33/34 run exposed a running-clock assertion that missed the initial 10 seconds during navigation. The timed checks now pause the simulated clock before beginning and wait for navigation before advancing elapsed time. The next two full two-worker, zero-retry runs passed 34/34 each, with additional mobile Light and Dark layout checks in the final run.
- Final lint, typecheck and Vitest passed (8 files, 62 tests). The production build generated all 19 static pages, including `/play`, `/result`, `/history`, `/settings`, and all ten category routes. Documentation validation passed (11 required paths and links in 11 Markdown files). `next-env.d.ts` remains ignored and absent from the Git index. The whitespace scan covered all 31 changed and new files, including terminating newlines. Both `git diff --check` and `git diff --cached --check` passed.
- Nine representative synthetic-state previews are in ignored `test-results/m7-previews/`, including the three history statuses, restored timeout, saved results, personalized greeting, resume card, and desktop/mobile Settings and History. Captured layouts were visually reviewed, and automated mobile overflow checks passed in Light and Dark. Hosted M7 CI, physical devices, native Firefox/Safari, and manual screen-reader acceptance remain unverified. The blocked-open handler has been inspected; the browser tests exercised unavailable storage, transaction interruption, inconsistent data and concurrent writes. M7 awaits persistent-gameplay review.

## M7.1 persistent gameplay CI reliability

- Hosted [run 52041392642](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52041392642) on `d491f3a2c6a741aa4d936c349821656394466897` passed lint, typecheck and Vitest (62/62) but failed Chromium (33/34). The ordinary-mode loop timed out waiting for the replacement dialog or question prompt. Production build, documentation validation and whitespace checks were skipped after that failure.
- Local baseline reproduction with two workers, `CI=true` and zero retries passed 11/12. The failed trace reached the No Choice route, which remained on the loading fallback after Time Crunch had paused browser timers. A separate instrumented baseline run passed 15/20. In each of its five failures, IndexedDB held the new One Piece session in the question phase and the two preceding sessions were abandoned with one recorded answer each. There was no visible storage error. Resuming Playwright's paused clock released the question on the same URL in all five cases. The diagnostic continued to report the original failures; its temporary instrumentation was removed.
- Split the ordinary modes into four isolated browser tests. Each checks its committed initial session and independently verifies durable abandonment, exactly one recorded answer and exactly one encounter after Quit. Timed interaction and reload tests use `page.clock.setFixedTime` to control `Date` while browser navigation timers continue running. The shared start helper reports visible setup/storage errors and waits for the question after replacement. Application code and persistence schema remain unchanged.
- Corrected focused Chromium verification passed 40/40 (eight tests repeated five times each). Three consecutive full runs passed 37/37 each (111/111 executions), using two workers, `CI=true` and zero retries. All repeat-suggestion and visual-preview tests passed on every full run. Lint, typecheck, Vitest (8 files, 62 tests), production static export (19 pages), and documentation validation (11 paths and links in 11 Markdown files) passed locally. `next-env.d.ts` remains ignored and untracked. Hosted confirmation of the correction is pending; the original hosted trace was unavailable, although the matching failure and clock-dependent recovery were reproduced locally.

## Still not implemented

- 1,188 additional native questions to reach the full corpus target (M9).
- Backup/restore UI, reset controls, personal question import/export and guided expansion.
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
