# Architecture

## Current implementation

Mind Olympiad uses Next.js App Router with React and strict TypeScript. `src/app` contains route and global presentation code; `src/lib` contains small shared application values. Tailwind CSS is available through the PostCSS plugin. The application exports static files to `out/` and has no runtime backend.

M6 extends the in-memory gameplay coordinator, static-compatible setup/play/result routes and native pilot to three ordinary banks and all fourteen tournament formats. Availability depends on actual distinct-question coverage.

## Approved boundaries

- Processing is browser-local; no runtime backend, remote database, authentication, external AI service, analytics, advertisements, or Lovable dependency.
- Static export is a compatibility requirement.
- Game logic, question data, presentation, and local persistence stay separated at a proportionate scale.
- IndexedDB and backup/restore are future requirements, not current behavior.

## Application shell and routes (M4–M6)

- `src/app/layout.tsx` supplies metadata, a pre-hydration appearance bootstrap, and the client `ThemeProvider`.
- `src/components/app-shell.tsx` owns the responsive header, original laurel wordmark treatment, skip link, centered content widths, back link, and footer. `src/components/theme-provider.tsx` and `theme-selector.tsx` provide Light, Dark, and System appearance choices.
- Appearance is stored under the single `mind-olympiad-appearance` localStorage key. System mode follows `prefers-color-scheme`; if storage is blocked, the choice continues to work for the current page. This preference is independent of future IndexedDB game/profile data.
- Routes are `/`, `/categories`, `/categories/[mainSlug]`, `/play`, `/result`, `/history`, `/settings`, and `/about`. The ten category slugs are generated from the canonical catalog at build time; unknown routes use the shared not-found page.
- `src/lib/category-presentation.ts` maps catalog IDs to Lucide icons, short descriptions, and separate light/dark accent colors without changing canonical category data.
- Category detail pages show ordered banks, tournament variants, coverage diagnostics, mode choices, and the Custom Mix picker. `GameProvider` connects the pure engine to the routes and retains session, requested/effective mode, selected Custom Mix banks, feedback, and encounter history in React memory across client-side navigation. A full reload or closing the app clears this state; there is no gameplay localStorage/sessionStorage or IndexedDB persistence.
- `/play` submits displayed choice indices or typed strings to the engine, uses engine feedback, derives Time Crunch display and expiry from the current absolute deadline, and advances only on player action. `/result` uses engine result classification and score. On the fifth repeated outcome, the coordinator records suggestion presentation and publishes the suggestion together with answer or timeout feedback in one state update. Advance or dismissal hides it for the rest of the session.
- Native JSON is loaded statically through `src/lib/questions/native-bank.ts`, which validates each envelope and the combined collection, including cross-pack ID collisions. Malformed native data fails safely to an empty playable pool. The three pilot packs contain 108 records, 12 per difficulty in General Science, Biology, and Ancient & Prehistory.

## Planned application areas

## Category and question boundaries

- `src/lib/catalog` is the single typed registry for main categories, ordinary banks, subject tournaments, and Grand Tournament variants. Only `ordinary-bank` categories are valid question owners.
- `src/lib/questions/model.ts` defines the JSON-serializable question record, provenance metadata, and version-1 pack shape.
- `src/lib/questions/validation.ts` validates records and collections, creates the deterministic normalized-prompt key, and reports same-bank duplicates separately from cross-category prompt matches.
- `src/lib/questions/combine.ts` exposes a selection-facing native + personal pool. Native records win same-ID or same-bank prompt collisions; cross-category prompt matches remain available and are reported for review.
- `src/lib/questions/pack.ts` parses JSON as untrusted input and validates version-1 personal packs without UI or persistence.
- `src/lib/questions/coverage.ts` reports native, personal, and combined counts and 10/12-per-bucket readiness.
- Synthetic fixtures are isolated under `src/lib/questions/fixtures/`. Bundled production question packs live under `src/data/question-packs/native/`.

Native questions are bundled, read-only data. Personal questions are a separate logical collection intended for future IndexedDB persistence; no storage schema or repository API exists. Question IDs use `native:<stable-id>` and `personal:<stable-id>` namespaces. Provenance records authorship, generation, and factual review independently; import validation never marks content factually reviewed.

The exact prompt duplicate key applies NFC Unicode normalization, case folding, trimming, and whitespace collapsing while preserving punctuation and mathematical symbols. It is deterministic and not a cryptographic digest. Exact duplicates in one ordinary bank are rejected. Cross-category matches are reported separately for review. Structural validation does not independently establish factual accuracy; the pilot's provenance reports editorial/source review rather than independent subject-matter verification.

## Game domain (M3–M6)

- `src/lib/game/model.ts` defines the four ordinary modes, serializable question/session/encounter records, feedback, and presentation shapes.
- `src/lib/game/setup.ts` resolves an ordinary bank or tournament to eligible banks, difficulty/group quotas, and effective mode. Science vs Humanities has two five-question buckets per difficulty. Lightning Mix forces Time Crunch with 7/10/13-second deadlines; Expert Mix requires 30 hard questions. Custom Mix requires 2–4 distinct ordinary bank IDs.
- `src/lib/game/selection.ts` fills the quotas from the combined pool, prioritizing unseen questions, then lower encounter counts, then older encounter timestamps; ties use injected randomness. It allocates globally unique normalized prompts and IDs and can reassign a competing prompt when another quota would otherwise be unfillable. Standard, Time Crunch, and No Choice are progressive (Science vs Humanities mixes each block). One Piece shuffles the complete set. Multiple-choice order is snapshotted per question, including random-source validation.
- `src/lib/game/answers.ts` evaluates display-choice mappings and conservative typed matches. `src/lib/game/scoring.ts` owns the 10/20/30 weights and result classifications.
- `src/lib/game/session.ts` returns immutable transitions for start, presentation, answer/timeout, manual advance, abandonment, and repeat-suggestion state. It accepts explicit ISO timestamps and returns updated encounter records; it does not write storage or run browser timers.
- Session snapshots contain answer keys to support future resume. Presentation omits those keys until feedback, but data held in browser memory is inspectable and is not an anti-cheat boundary.

The engine accepts the validated combined question pool produced by M2. It validates tournament membership, quotas, mode and answer permutations before starting a session. Encounter and repeat tracking uses original ordinary-question IDs and bank IDs across every format. Future persistence must keep native data immutable and retain stable question references for session history.
