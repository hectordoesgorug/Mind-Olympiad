# Architecture

## Current implementation

Mind Olympiad uses Next.js App Router with React and strict TypeScript. `src/app` contains route and global presentation code; `src/lib` contains small shared application values. Tailwind CSS is available through the PostCSS plugin. The application exports static files to `out/` and has no runtime backend.

The home page only presents the project name, visible wordmark, and subtitle. M2 adds a typed catalog and question data contracts. M3 adds a pure game domain in `src/lib/game/` for ordinary selection, scoring, answer evaluation, and serializable session transitions. There are still no gameplay screens or production question records.

## Approved boundaries

- Processing is browser-local; no runtime backend, remote database, authentication, external AI service, analytics, advertisements, or Lovable dependency.
- Static export is a compatibility requirement.
- Game logic, question data, presentation, and local persistence stay separated at a proportionate scale.
- IndexedDB and backup/restore are future requirements, not current behavior.

## Planned application areas

## Category and question boundaries

- `src/lib/catalog` is the single typed registry for main categories, ordinary banks, subject tournaments, and Grand Tournament variants. Only `ordinary-bank` categories are valid question owners.
- `src/lib/questions/model.ts` defines the JSON-serializable question record, provenance metadata, and version-1 pack shape.
- `src/lib/questions/validation.ts` validates records and collections, creates the deterministic normalized-prompt key, and reports same-bank duplicates separately from cross-category prompt matches.
- `src/lib/questions/combine.ts` exposes a selection-facing native + personal pool. Native records win same-ID or same-bank prompt collisions; cross-category prompt matches remain available and are reported for review.
- `src/lib/questions/pack.ts` parses JSON as untrusted input and validates version-1 personal packs without UI or persistence.
- `src/lib/questions/coverage.ts` reports native, personal, and combined counts and 10/12-per-bucket readiness.
- Synthetic fixtures are isolated under `src/lib/questions/fixtures/`. Future bundled production question packs belong under `src/data/question-packs/native/`; this directory currently has no production questions.

Native questions will be bundled, read-only data. Personal questions are a separate logical collection intended for future IndexedDB persistence; no storage schema or repository API exists. Question IDs use `native:<stable-id>` and `personal:<stable-id>` namespaces. Provenance records authorship, generation, and factual review independently; import validation never marks content factually reviewed.

The exact prompt duplicate key applies NFC Unicode normalization, case folding, trimming, and whitespace collapsing while preserving punctuation and mathematical symbols. It is deterministic and not a cryptographic digest. Exact duplicates in one ordinary bank are rejected. Cross-category matches are reported separately for review. No semantic duplicate detection or factual verification is performed.

## Game domain (M3)

- `src/lib/game/model.ts` defines the four ordinary modes, serializable question/session/encounter records, feedback, and presentation shapes.
- `src/lib/game/selection.ts` selects ten distinct questions at each difficulty from an ordinary bank. It prioritizes unseen questions, then lower encounter counts, then older encounter timestamps; ties use injected randomness. Standard, Time Crunch, and No Choice are progressive. One Piece shuffles the complete set. Multiple-choice order is snapshotted per question.
- `src/lib/game/answers.ts` evaluates display-choice mappings and conservative typed matches. `src/lib/game/scoring.ts` owns the 10/20/30 weights and result classifications.
- `src/lib/game/session.ts` returns immutable transitions for start, presentation, answer/timeout, manual advance, abandonment, and repeat-suggestion state. It accepts explicit ISO timestamps and returns updated encounter records; it does not write storage or run browser timers.
- Session snapshots contain answer keys to support future resume. Presentation omits those keys until feedback, but data held in browser memory is inspectable and is not an anti-cheat boundary.

The engine accepts the validated combined question pool produced by M2. It does not allocate tournaments, persist records, implement import/export UI, or provide production question content. Future persistence must keep native data immutable and retain stable question references for session history.
