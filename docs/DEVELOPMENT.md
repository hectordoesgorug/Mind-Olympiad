# Development

## Requirements

Use Node.js 22.12 or later and npm. The initial environment used Node.js 26.13.0 and npm 11.20.0.

## Setup

```sh
npm ci
npm run dev
```

The development server is available at `http://localhost:3000`.

## Quality commands

```sh
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
npm run check:docs
git diff --check
```

`npm run build` runs the production build and writes the static export to `out/`. Playwright uses Chromium; install its browser with `npx playwright install chromium` when it is not already available. The end-to-end suite starts a local development server.

## Catalog and question data

- `src/lib/catalog/` owns the ordered typed category registry and pure catalog accessors.
- `src/lib/questions/` owns the record/pack types, validation, pool combination, coverage reporting, and domain tests.
- `src/lib/game/` owns ordinary and tournament setup/allocation, answer evaluation, scoring, serializable sessions, absolute deadline transitions, encounter history updates, and repeat tracking.
- `src/components/app-shell.tsx` owns shared route chrome. The theme provider and selector in `src/components/` handle appearance only.
- `src/lib/category-presentation.ts` maps canonical main-category IDs to visual metadata; keep category identifiers and labels in `src/lib/catalog/`.
- `src/app/categories/[mainSlug]/page.tsx` renders each subject selection page. `src/app/categories/[mainSlug]/[childSlug]/page.tsx` statically generates the 50 mode pages from registry entries with validated parent-child membership. Playability follows validated pooled coverage and format-specific quotas.
- `src/lib/questions/fixtures/` contains synthetic test data only. Do not bundle it with native questions.
- Game tests use deterministic random sources and explicit timestamps. `GameProvider` bridges the pure engine to the IndexedDB persistence module, then publishes committed state to the UI. Time Crunch recovers elapsed absolute deadlines on initialization and on resuming a question.
- `src/data/question-packs/native/` contains 36 version-1 packs covering all nine subjects. Each has 150 records. Native loading and cross-pack structural tests are in `src/lib/questions/native*.ts`.
- `src/lib/persistence/` owns the `mind-olympiad` IndexedDB v1 schema, validation, revision checks, transactions, profile/game saves, personal-question addition, complete backup replacement and scoped resets. Native and personal questions are combined at selection time. No storage dependency is required.

Question-pack JSON uses the version-1 envelope:

```json
{
  "format": "mind-olympiad-question-pack",
  "schemaVersion": 1,
  "subcategoryIds": ["sci-physics"],
  "questions": []
}
```

Question records require a bank `origin` (`native` or `personal`) matching a namespaced stable ID (`native:` or `personal:`), an ordinary subcategory ID, one supported difficulty, a 5–500 character prompt, four distinct 1–200 character choices, a matching correct-choice index and canonical answer, valid provenance, and a canonical UTC ISO creation timestamp. Aliases are optional (up to six); explanation is optional (up to 500 characters). Pack parsing returns untrusted JSON as `unknown` and must be followed by validation. Validation is available through the pure functions in `src/lib/questions/`; it does not fact-check content.

`npm test` runs catalog, record/pack, combination, Unicode, coverage, and game-domain tests. Native coverage reports each ordinary bank/difficulty bucket against the 10-question minimum and 50-question native target. Game allocation reports available and required distinct prompts for each format-specific bucket, including both Science vs Humanities groups. Synthetic full-catalog fixtures exercise all formats, including four-bank Custom Mix.

`npm run test:e2e` checks shell navigation, category-to-subject-to-mode selection, all four modes, feedback, typed answers, absolute-deadline expiry, duplicate submissions, results, resume/abandon, repeat suggestions, themes, keyboard focus and responsive gameplay using isolated Chromium contexts. It also exercises real tournament gameplay, forced mode and timers, Expert Mix scoring, Custom Mix limits and replay, and mixed-bank repeat suggestions. Representative M6 previews are captured under ignored `test-results/m6-previews/`.

M7 adds real-browser persistence module tests using unique test database names and isolated Chromium contexts, plus reload, timer recovery, history, profiles, interrupted writes, unavailable storage, stale-tab conflict and personal-data protection checks. Synthetic fixtures are confined to tests. M7 previews are captured under `test-results/m7-previews/`.

For M10.8P.2, check affected route navigation, mode selection and launch, Custom Mix validation and replay, artwork paths, static export and focused Chromium regressions. For M10.8P.3, check compact Settings layout and disclosures, icons and selected-mode explanation, aggregate Question Bank counts, import and backup file controls, hold-and-release reset cancellation/revision safety, and backup restore confirmation. For M10.8P.4, check separate music preference persistence and retry, trusted-activation playback, single-loop behavior, track selection, visibility pause/resume, and playback failure handling. For M10.8P.5, check Home rendering and controls with motion enabled, reduced motion, hidden tabs, and fine-pointer movement. M10.8P.4–P.5 were accepted; hosted [CI #48](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/53246907369) passed on `090aa22a4b1f8ae0f0505edcaaa7c6f7810ed3fb` (304 unit tests, 157 Chromium tests and a 70-page export). The owner deferred a new local full Chromium run after the final refinements. M10.9 was accepted with conditional physical/performance disposition B; see [M10.9 audit notes](../PROGRESS.md#m109-physical-performance-and-regression-audit) for measurement limits. M11 hosting and offline work remains pending; validate routing, compressed responses, caching and media delivery on the selected production host before release.

History regression coverage includes resuming abandoned sessions, switching from an active or completed final-feedback game, viewing results from final feedback without replaying its ceremony, keeping suggestions hidden after resuming an abandoned session when previously presented or dismissed, and deleting individual entries while preserving unrelated session and encounter data. Ordinary active-session reload preserves saved suggestion visibility. The IndexedDB schema and backup format remain version 1.

M8 adds unit coverage for prompt construction, pack round trips and complete backup validation. `e2e/expansion-recovery.spec.ts` exercises the normal file-input and download workflows in isolated Chromium contexts, restoration of sessions beyond the History display limit, transaction interruption, stale revision safety, resets, and independent appearance failures. `e2e/gameplay.spec.ts` checks navigation from the repeat suggestion and exact resume. M8 previews are under `test-results/m8-previews/`.

M9.0 adds native-corpus compatibility regression coverage in question combination, coverage, backup and selection tests. `e2e/storage.spec.ts` and `e2e/expansion-recovery.spec.ts` simulate earlier and expanded native corpora in isolated browser storage, including strict import admission after exclusions, retained snapshots and encounters, export and restoration, scoped resets, and count-only Settings presentation in Light and Dark. The test-only module loader supplies the earlier corpus without editing native JSON files. Preview screenshots are under `test-results/m9.0-previews/`.

Native corpus tests validate all 36 packs and exercise all nine Subject Tournaments. The corpus-upgrade regression still uses the M9.0 corpus and M9.1 Physics overlap.

All production banks now meet the native target. Only the Playwright scenarios that need missing coverage use `e2e/sparse-sports.ts`. It intercepts the development server’s Sports & Games JSON modules on the selected page, leaving one Easy Board & Card Games record and no other sports questions. This preserves incomplete ordinary and subject setup, empty Custom Mix combinations, personal-only gameplay, import, backup and reset checks. If the development bundler changes, verify the module matcher. Keep the file input readiness wait before upload. Representative Science setup and gameplay previews are under `test-results/m9.1-previews/`.

The repeat tests exercise six completed games per ordinary mode in all 36 ordinary banks, starting each sequence with fresh encounter history. The first five games use all 150 records once. Game six checks repeat tracking and the fifth-repeat suggestion. Chromium completes five Standard games per bank and checks the suggestion on replay, including a Time Crunch timeout in Biology. Expert Mix uses 1,800 distinct hard questions in 60 games. Game 61 must contain 30 repeats and offer expansion on the fifth repeat. Science vs Humanities draws five questions per difficulty from each side. The populated science side includes Science, Mathematics and Technology. The humanities side includes History, Philosophy & Society, Language & Literature and Arts & Culture.

Before review, run `git diff --check` and include untracked files from `git ls-files --others --exclude-standard` in a separate non-staging check. Inspect every changed file for trailing spaces or tabs, encoding and line-ending drift, and exactly one terminating newline. After committing, check the committed range as well.

The backup contract is `mind-olympiad-backup` schema version 1. See [Architecture](ARCHITECTURE.md) for its fields and transaction boundaries. Keep reset tests isolated from real browser storage. To repeat the full Chromium suite with hosted worker settings and retries disabled, run `npm run test:e2e -- --workers=2 --retries=0` twice with `CI=true` in the environment. For file uploads, wait for the relevant input to be enabled. Backup controls may be ready before the deferred native bank finishes loading.

## Corpus performance checks

Use [M9.P and M9.P1](M9P.md) for historical synthetic comparisons and [M9.10](M9.10.md) for the 5,400 authored questions. Benchmark the production export separately from regressions. Use fresh contexts for cold runs, check response encoding and Resource Timing, and separate first setup from steady play. Keep synthetic personal fixtures in disposable storage. The measurements used temporary external scripts. No benchmark command ships with the application.

## Dependency policy

Direct dependencies are exact-pinned in `package.json`; `package-lock.json` records the complete npm dependency graph. Use `npm ci` for reproducible installs. Review and update the lockfile with intentional dependency changes.
