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
- `src/app/categories/[mainSlug]/page.tsx` statically generates one setup route for each main category in the registry. Playability follows validated pooled coverage and format-specific quotas.
- `src/lib/questions/fixtures/` contains synthetic test data only. Do not bundle it with native questions.
- Game tests use deterministic random sources and explicit timestamps. `GameProvider` in `src/components/` bridges the pure engine to UI; session and encounter state lives in memory across client-side navigation and is lost on reload/close. Time Crunch uses engine absolute deadlines and checks elapsed time when the play screen is active again.
- `src/data/question-packs/native/` contains three version-1 packs for `sci-general`, `sci-biology`, and `hist-ancient` with 36 read-only native records each. Native loading and cross-pack structural tests are in `src/lib/questions/native*.ts`.
- Personal questions are a logical data collection only. IndexedDB and import/export UI are not implemented.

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

`npm test` runs catalog, record/pack, combination, Unicode, coverage, and game-domain tests. Native coverage reports each ordinary bank/difficulty bucket against the 10-question minimum and 12-question native target. Game allocation reports available and required distinct prompts for each format-specific bucket, including both Science vs Humanities groups. Synthetic full-catalog fixtures exercise all formats, including four-bank Custom Mix.

`npm run test:e2e` checks shell navigation, category setup, all four modes, feedback, typed answers, absolute-deadline expiry, duplicate submissions, results, resume/abandon, repeat suggestions, themes, keyboard focus, and responsive gameplay using isolated Chromium contexts. It also exercises real tournament gameplay, forced mode and timers, Expert Mix scoring, Custom Mix limits and replay, and mixed-bank repeat suggestions. Representative M6 previews are captured under ignored `test-results/m6-previews/`.

## Dependency policy

Direct dependencies are exact-pinned in `package.json`; `package-lock.json` records the complete npm dependency graph. Use `npm ci` for reproducible installs. Review and update the lockfile with intentional dependency changes.
