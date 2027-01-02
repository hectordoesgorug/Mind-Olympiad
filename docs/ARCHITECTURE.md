# Architecture

## Current implementation

Mind Olympiad uses Next.js App Router with React and strict TypeScript. `src/app` contains route and global presentation code; `src/lib` contains small shared application values. Tailwind CSS is available through the PostCSS plugin. The application exports static files to `out/` and has no runtime backend.

The app includes local question-bank management, guided expansion, backup and recovery for persisted gameplay. The native corpus covers all 36 ordinary banks. All nine Subject and five Grand Tournament formats use actual distinct-question coverage to determine playability.

## Approved boundaries

- Processing is browser-local; no runtime backend, remote database, authentication, external AI service, analytics, advertisements, or Lovable dependency.
- Static export is a compatibility requirement.
- Game logic, question data, presentation, and local persistence stay separated at a proportionate scale.
- IndexedDB stores profile and gameplay records locally. Backup and recovery use explicit versioned JSON files and revision-checked transactions.

## Application shell and routes (M4–M8)

- `src/app/layout.tsx` supplies metadata, a pre-hydration appearance bootstrap, and the client `ThemeProvider`.
- `src/components/app-shell.tsx` owns the responsive header, original laurel wordmark treatment, skip link, centered content widths, back link, and footer. `src/components/theme-provider.tsx` and `theme-selector.tsx` provide Light, Dark, and System appearance choices.
- Appearance is stored under the single `mind-olympiad-appearance` localStorage key. System mode follows `prefers-color-scheme`; if storage is blocked, the choice continues to work for the current page. This preference is independent of IndexedDB game/profile data.
- Routes are `/`, `/categories`, `/categories/[mainSlug]`, `/categories/[mainSlug]/[childSlug]`, `/play`, `/result`, `/history`, `/settings`, `/expand`, and `/about`. Category and child route parameters are generated from the canonical catalog at build time, with parent-child membership checked on the mode route. Unknown routes use the shared not-found page. `/expand?bank=<id>` accepts repeated validated ordinary-bank query parameters as recommendations.
- Each category links to a subject page with five ordered choices, coverage diagnostics and relevant format descriptions. A selected child opens its mode page. Custom Mix exposes its validated two-to-four ordinary-bank picker on the subject page and carries those IDs in repeated `bank` query parameters. The mode page offers applicable modes and is the only selection page with Begin Game. Category, subject and mode pages map medallions from canonical IDs. `GameProvider` loads persisted sessions, profile, encounter records and native questions before enabling gameplay mutations. React state reflects the last committed snapshot. `/play?session=<id>` and `/result?session=<id>` select validated saved identifiers. `Play Again` uses `?replay=<id>` on the matching mode route to restore a completed game's validated setup. Legacy category replay links resolve to the matching mode page. Invalid replay links return to game selection.
- `/play` submits displayed choice indices or typed strings to the engine, uses engine feedback, derives Time Crunch display and expiry from the current absolute deadline, and uses the same committed transition for manual and automatic advancement. `/result` uses engine result classification and score. On the fifth repeated outcome, the coordinator records suggestion presentation and publishes the suggestion together with answer or timeout feedback in one state update. Advance or dismissal hides it for the rest of the session.
- `QuestionTimer` in `src/components/play-screen.tsx` initializes each countdown from the question's deadline. It schedules one callback for the next change in displayed seconds, recalculates from the same deadline after delayed callbacks or visibility changes, and cancels the callback on unmount. At expiry the timer shows zero while the provider commits the outcome. The engine checks submission timestamps independently of the display.
- Category setup and Settings request a shared dynamic import of `src/lib/questions/native-bank.ts`. The 36 bundled packs contain 5,400 questions. Each of the nine subjects contributes four ordinary banks of 150 records each, with 50 per difficulty. Tournaments draw from those banks without separate packs. Each pack validates its envelope and records before collection-wide duplicate checks and coverage. The default result is cached per module. Explicit inputs are checked each time. The provider reuses the playable pool by personal array and setup reuses allocations. Settings reuses native coverage when there are no personal records.
- The [M9.10 export](M9.10.md) split this import into 18 pack-bearing JavaScript files. Home and saved play requested none. A new document can reuse HTTP cache entries but must initialize the module again. Chunk count and transfer sizes depend on the build.
- Native availability is independent of storage. A failed load offers a reload and blocks new games and question admission. Admission awaits the bank before opening its write transaction. Saved games use their own snapshots and deadlines.

Settings presents aggregate Question Bank counts and a short purpose description. It does not render the detailed bank-by-difficulty coverage table; coverage calculations and validation remain available to setup, import, and gameplay logic. Personal question imports are checked against the native collection and the complete stored personal collection before admission. Reset Progress, Reset Bank, and Reset All Data require a 1.5-second hold and release; the reset target and revision are captured at hold start, and release or cancellation before completion aborts the operation. Backup restore retains its separate confirmation step. M10.8P.3 changes this presentation and interaction without changing the game engine or persisted formats.

## Gameplay and lobby presentation (M10.3–M10.6B)

- During play and answer review, `PlayScreen` supplies its own skip link, laurel wordmark linked to the main menu, and native Quit Game dialog. Unavailable sessions still use `AppShell`. Both paths keep storage recovery controls.
- The HUD reads the saved session and current bank. Progress counts committed outcomes, so the current question counts only after feedback arrives. The timer uses the existing deadline callback. The question card glow appears at one through five seconds and disappears at zero, even during a pending timeout save.
- Multiple-choice cards use one column below 360 CSS pixels or when any choice exceeds 80 UTF-16 code units. Otherwise they use two columns. The displayed permutation and typed evaluation stay in the game engine. A persistent live region announces committed feedback.
- Settings stores `automatic` or `manual` under `mind-olympiad-advancement` in localStorage. Missing, invalid or unreadable values default to automatic. A failed write retains the selected mode in memory until reload and offers a retry. This setting is outside IndexedDB and the version-1 backup. The compact Settings page shows both choices together. Audio, Question Bank and Data Management use independent native disclosures, collapsed by default. Hash navigation opens the containing disclosure and focuses its target. Question Bank and Data Management stay open while their operations are pending or import review needs confirmation. Audio settings remain mounted while collapsed, with storage errors visible.
- Only a successful local submission or timeout starts a running countdown. `AdvancementCountdown` tracks three seconds against `performance.now()` and preserves the remaining interval during pauses. Leaving gameplay discards the countdown. It never changes the saved question deadline.
- The countdown uses `GameProvider.advance` or `enterResults`. Both check the current committed state and write through the revision guard. Pending writes retain feedback. On failure, Refresh saved state loads the committed snapshot. If feedback remains, the player can explicitly resume or advance.
- `src/lib/game/streak.ts` derives the consecutive-correct count from committed session answers. Incorrect answers and timeouts reset it. No streak value is persisted separately and it never changes score, question selection or result classification. The HUD displays zero through 30, and newly committed correct outcomes can show milestone messages at 3, 5, 10, 15, 20, 25 and 30. Restored feedback shows the derived count without replaying a celebration.
- Correct, incorrect and timeout emphasis, point increments, milestone flourishes and question entrance use short CSS motion. Reduced-motion preferences remove decorative movement while retaining outcome indicators and text. Effects do not gate game transitions.

### Original artwork

The Hall of Knowledge hero places the greeting and New Game over the illustration. Resume appears directly below it when a game is recoverable, followed by History, Settings and About. The category grid uses two columns below 940 CSS pixels and five from 940 pixels onward. Setup uses the chosen main category. Gameplay follows the current question’s parent subject, including when a tournament changes subjects.

The static export includes 74 original WebP assets under `public/art/`. Twenty existing assets are organized in `lobby/` (2), `backgrounds/` (4), `categories/` (10) and `awards/` (4). Fifty-four new 256 × 256 RGBA medallions are organized in `subjects/` (36), `tournaments/` (14) and `modes/` (4). The existing files retain their original 1,028,790 bytes. The new medallions add 1,144,370 bytes for a total of 2,173,160 bytes. CSS selects the smaller background variant up to 640 CSS pixels and loads only the active theme's backdrop. Decorative medallions are hidden from assistive technology.

| Artwork | 1536 × 1024 | 960 × 640 |
|---|---|---|
| Twilight Hall of Knowledge | `lobby/hall.webp` (208,148 B) | `lobby/hall-small.webp` (101,734 B) |
| Ivory Marble Olympiad Backdrop | `backgrounds/ivory.webp` (110,864 B) | `backgrounds/ivory-small.webp` (48,126 B) |
| Midnight Navy Neoclassical Laurel Backdrop | `backgrounds/navy.webp` (103,830 B) | `backgrounds/navy-small.webp` (44,598 B) |

The Ten Golden Trivia Medallions sheet supplies ten transparent 240 × 240 category icons. `src/lib/category-presentation.ts` maps each main ID to `/art/categories/<id>.webp` and its theme accents. Subject and tournament medallions map from canonical child IDs, and mode medallions map from the four mode IDs. Source PNGs and reference mockups stay outside the export.

| Main category | File in `public/art/categories/` | Bytes |
|---|---|---:|
| Science | `science.webp` | 25,128 |
| History | `history.webp` | 24,078 |
| Philosophy & Society | `philosophy-society.webp` | 25,270 |
| General Knowledge | `general-knowledge.webp` | 24,828 |
| Mathematics | `mathematics.webp` | 23,960 |
| Technology | `technology.webp` | 24,086 |
| Language & Literature | `language-literature.webp` | 25,160 |
| Arts & Culture | `arts-culture.webp` | 23,832 |
| Sports & Games | `sports-games.webp` | 24,260 |
| Grand Tournament | `grand-tournament.webp` | 25,262 |

## Results presentation (M10.7B)

Results use the unrounded earned-points ratio from `src/lib/game/scoring.ts`. The screen rounds the displayed percentage only. Perfect Game adds a label and a larger celebration to the Olympian classification when all 30 committed answers are correct and the player earned the maximum score.

| Mastery | Award | Celebration | Particles up to 640px / wider | Cleanup |
|---|---|---|---:|---:|
| Below 25% | Subdued laurel | Gentle reveal | 0 / 0 | 650 ms |
| 25% to below 50% | Golden laurel | Gold sparkles | 4 / 8 | 1,100 ms |
| 50% to below 70% | Bronze medal | Bronze and gold burst | 9 / 18 | 1,400 ms |
| 70% to below 90% | Silver medal | Silver and gold shower | 16 / 32 | 1,800 ms |
| 90% or higher | Gold trophy | Gold and ivory shower | 28 / 55 | 2,200 ms |
| Perfect Game | Gold trophy | Multicolored shower with gold stars | 40 / 80 | 2,700 ms |

`GameProvider` holds a one-use reference to the exact session after the final feedback transition commits. Advancing restored final feedback can trigger the ceremony. Reopening Results through History, direct navigation, reload, browser navigation or backup restoration shows the static result. Decorative effects ignore pointer input and stay hidden from assistive technology. Reduced motion keeps the award and caption stars still. Score, statistics and actions are available immediately.

The four transparent 384 × 384 WebP files add 165,626 bytes to the export. Results request only the applicable award. Both laurel tiers share the same asset.

| File in `public/art/awards/` | File bytes | Local Chromium transfer bytes |
|---|---:|---:|
| `trophy.webp` | 42,918 | 43,218 |
| `silver.webp` | 32,594 | 32,894 |
| `bronze.webp` | 31,366 | 31,666 |
| `laurel.webp` | 58,748 | 59,048 |

## Gameplay audio (M10.8)

`src/lib/audio.ts` owns browser-local sound preferences and one bounded playback path. Settings stores `{ enabled, volume }` in `mind-olympiad-audio` in localStorage. Sound effects default to enabled at 50%. The range control accepts 0–100%. Zero is silent, and disabling sound silences playback without changing the selected volume. Settings offers a Test Sound action. Missing or malformed values use defaults. Unavailable storage uses in-memory preferences, and failed writes show a retry. Full data reset restores audio defaults. Backup and restore leave the preference unchanged. Audio does not add IndexedDB or version-1 backup fields.

Trusted pointer or Enter/Space activation of an enabled control can unlock the Web Audio context. Cue files are fetched and decoded only when first needed, and their promises are cached per document. The controller permits one active voice, applies volume through a gain node, and cancels stale pending playback. The controller drops ticks that take over 180 ms to load and other cues that take over 500 ms. It aborts stalled requests after five seconds and caches failures until reload. Game transitions never wait for audio. Hiding or leaving the page, muting, setting volume to zero, and gameplay cleanup stop active playback. Paused or hidden countdowns do not accumulate or replay ticks.

Each new committed outcome selects one cue in priority order from timeout, streak milestone, correct and incorrect. Milestone sounds replace the regular correct sound. Urgency ticks follow the existing deadline-derived display from five through one seconds. The outcome takes the first second of the automatic countdown. The two remaining seconds tick unless a longer cue is still playing. Successful manual and automatic advances play the next-question cue when the new prompt is shown. A newly consumed Results transition plays completion below 90% mastery, Olympian at 90% or higher, or Perfect Game. Restored feedback, rerenders, reopened Results and stale transitions do not replay cues. Routine primary control activations may play the button cue. Reduced motion remains independent of sound settings.

All 11 files are local 48 kHz mono MP3 at 96 kbit/s. The nine excerpts from the original generated audition reel and the two approved standalone generated replacements are listed by file, duration, size, provenance and trigger in [M10.8 progress](../PROGRESS.md). Total audio asset size is 187,684 bytes.

## Background music and Home motion (M10.8P.4–P.5)

`src/lib/music.ts` owns browser-local background music under `mind-olympiad-music`. It defaults to enabled at 20% volume, is independent from the sound-effects preference and is excluded from version-1 backups. A full data reset restores the enabled 20% default. Failed preference writes remain available in memory and expose a retry in Settings.

Music creates one looping native audio element with preload disabled. The first trusted pointer activation or supported keyboard action unlocks playback. The current local track starts at zero volume and fades in over 350 ms. The lobby track is used when no game is in progress and continues through menu navigation. Active games follow the current difficulty, except One Piece uses the medium track and Expert Mix uses the hard track. Page hiding pauses playback. It resumes when visible following prior activation with enabled, nonzero volume. Autoplay rejections can retry on later trusted input. Missing or corrupt tracks remain suppressed until reload, and music errors do not block game actions. The four MP3 tracks total 2,172,752 bytes.

`src/components/home-hero.tsx` places CSS motion over the existing Hall of Knowledge artwork. The camera slowly zooms over a 19-second alternating cycle; 14 dust details drift in the scene. Reduced-motion settings remove the animation. Hidden tabs pause it, and mouse movement on fine pointers shifts the artwork by a few pixels. The effect is decorative, so the Home controls retain independent positioning and interaction.

## Planned application areas

## Category and question boundaries

- `src/lib/catalog` is the single typed registry for main categories, ordinary banks, subject tournaments, and Grand Tournament variants. Only `ordinary-bank` categories are valid question owners.
- `src/lib/questions/model.ts` defines the JSON-serializable question record, provenance metadata, and version-1 pack shape.
- `src/lib/questions/validation.ts` validates records and collections, creates the deterministic normalized-prompt key, and reports same-bank duplicates separately from cross-category prompt matches.
- `src/lib/questions/combine.ts` exposes a selection-facing native + personal pool and reports valid personal records excluded by a native same-bank prompt. Native records win the overlap in new gameplay; cross-category prompt matches remain available and are reported for review.
- `src/lib/questions/pack.ts` parses JSON as untrusted input and validates version-1 personal packs against native data and all stored personal records, including excluded records.
- `src/lib/questions/coverage.ts` reports native, stored personal, playable personal, excluded personal count, and combined playable coverage against a minimum of 10 playable questions and a target of 50 native questions per difficulty in each ordinary bank.
- Synthetic fixtures are isolated under `src/lib/questions/fixtures/`. Bundled production question packs live under `src/data/question-packs/native/`.

Native questions are bundled, read-only data. Validated personal questions are stored separately in IndexedDB through the append-only import API. Question IDs use `native:<stable-id>` and `personal:<stable-id>` namespaces. Provenance records authorship, generation, and factual review independently; import validation never marks content factually reviewed.

The exact prompt duplicate key applies NFC Unicode normalization, case folding, trimming, and whitespace collapsing while preserving punctuation and mathematical symbols. It is deterministic and not a cryptographic digest. Exact duplicates within a collection or in new imports to the same ordinary bank are rejected. A valid saved personal record that overlaps a later native release remains stored. The combined pool derives exclusions on demand without a schema change. Cross-category matches are reported separately for review. The native corpus records editorial/source review in provenance; independent subject-matter verification remains outstanding.

## Game domain (M3–M6)

- `src/lib/game/model.ts` defines the four ordinary modes, serializable question/session/encounter records, feedback, and presentation shapes.
- `src/lib/game/setup.ts` resolves an ordinary bank or tournament to eligible banks, difficulty/group quotas, and effective mode. Science vs Humanities has two five-question buckets per difficulty. Lightning Mix forces Time Crunch with 7/10/13-second deadlines; Expert Mix requires 30 hard questions. Custom Mix requires 2–4 distinct ordinary bank IDs.
- `src/lib/game/selection.ts` fills the quotas from the combined pool, prioritizing unseen questions, then lower encounter counts, then older encounter timestamps; ties use injected randomness. It allocates globally unique normalized prompts and IDs and can reassign a competing prompt when another quota would otherwise be unfillable. Standard, Time Crunch, and No Choice are progressive (Science vs Humanities mixes each block). One Piece shuffles the complete set. Multiple-choice order is snapshotted per question, including random-source validation.
- `src/lib/game/answers.ts` evaluates display-choice mappings and conservative typed matches. `src/lib/game/scoring.ts` owns the 10/20/30 weights and result classifications.
- `src/lib/game/session.ts` returns immutable transitions for start, presentation, answer/timeout, advancement, abandonment, resumption, and repeat-suggestion state. It accepts explicit ISO timestamps and returns updated encounter records; it does not write storage or run browser timers.
- Session snapshots contain answer keys used to restore feedback and choice permutations without reselecting records. Presentation omits those keys until feedback; saved data remains inspectable in the browser.

The engine accepts the validated combined question pool produced by M2. It validates tournament membership, quotas, mode and answer permutations before starting a session. Encounter and repeat tracking uses original ordinary-question IDs and bank IDs across every format. Native data remains immutable and session snapshots retain stable question references.

## IndexedDB (M7)

`src/lib/persistence/database.ts` uses browser-native IndexedDB with database name `mind-olympiad`, version `1`. `model.ts` validates saved data independently from React and reconstructs a display-limited history. Object stores:

| Store | Key | Records |
|---|---|---|
| `profile` | `id` (`player`) | Display name, creation/update timestamps |
| `sessions` | `id` | Serializable session snapshot and suggestion visibility; `updatedAt` index |
| `question-encounters` | `questionId` | Count and last encounter time |
| `personal-questions` | `id` | Validated personal-origin records |
| `app-metadata` | `id` (`app`) | Revision, current session ID, and last setup |

An answer or timeout writes its session, single encounter record, and metadata revision in one read/write transaction. Other game transitions save the session and metadata; profile and personal updates transact with metadata separately. The coordinator captures interaction time before the write and only publishes feedback or navigates after completion. Opening an existing database does not overwrite or seed records.

The metadata revision is compared inside each transaction. A stale revision aborts the write, which prevents conflicting updates across tabs. The app reloads saved state on focus when no write is pending. Failed and unrecognized data states block gameplay mutations and provide a refresh action; browsing and appearance remain available. No volatile gameplay fallback or destructive recovery is used.

Unfinished games and completed final-question feedback remain resumable. Reload restores the exact snapshots, answer permutations, repeat state, saved suggestion visibility and feedback reconstructed from recorded answers. If a session is abandoned after its suggestion was presented or dismissed, the suggestion remains hidden when resumed. If the current question deadline has expired, initialization records one timeout. Restored feedback starts with its advancement countdown paused for review. Browser-local clocks govern question deadlines, including 7/10/13 seconds for Lightning Mix.

History displays the latest 50 saved sessions ordered by update time and provides Resume, View Results, and Delete actions as applicable. Deleting a saved game requires holding its Delete button for 1.5 seconds then releasing, with the revision captured at hold start. Switching games retains its confirmation dialog. Older sessions are retained. Resuming an abandoned game reactivates the same record and preserves its snapshots and answer history. An unanswered timed question receives a fresh full deadline. Switching abandons an unfinished current game or finalizes completed final-question feedback before navigating. View Results from final feedback finalizes the result without replaying its ceremony. The switch writes both sessions and the current pointer in one revision-checked transaction. Deleting the current game clears that pointer without promoting another game. Deletion preserves the last setup and question encounters. Subsequent backups omit the deleted game. Restoring an earlier backup can bring it back. IndexedDB and backup format version 1 are unchanged. Current records are loaded and validated on refresh, so very large local histories may increase load time. Storage availability, private browsing, eviction and origin changes affect persistence.

## Local file workflows (M8)

- `src/lib/questions/expansion.ts` constructs prompts from ordinary-bank IDs, difficulty and requested quantity. Settings and Results link to the expansion route; the existing fifth-repeat suggestion supplies affected bank IDs. No AI call or player data leaves the app through this workflow.
- `question-bank-settings.tsx` reviews packs with `validateQuestionPack`, shows count-only diagnostics and confirms accepted records using `addPersonalQuestions`. The revision captured at review must still match the database at commit; records are revalidated with current personal and native data inside the transaction. Subsequent games use the new combined pool; selected snapshots remain immutable.
- `src/lib/persistence/backup.ts` defines the backup envelope with `format` equal to `mind-olympiad-backup`, `schemaVersion` equal to `1`, and `exportedAt`, `profile`, `appearance`, `sessions`, `encounters`, `personalQuestions`, `currentSessionId` and `lastSetup`. `sessions`, `encounters` and `personalQuestions` are complete arrays. `profile`, `currentSessionId` and `lastSetup` may be null. `appearance` is `light`, `dark` or `system`. The local revision and standalone native corpus are excluded. Export reads all stores in one consistent transaction, including sessions beyond the latest 50.
- The restore transaction checks the current local revision, validates all records, replaces all five stores, and increments the local revision. Snapshot and key integrity, current-session references, valid prior setup, score and answer consistency, and personal record validity and internal uniqueness are checked. Saved personal records are validated without reference to the native corpus. Personal exports and full backups include every valid stored personal record, including excluded records. Encounter counts are independent of retained history because progress reset clears encounters while preserving completed and abandoned sessions.
- Progress reset atomically removes unfinished sessions and encounters and clears current/last setup. A completed final-feedback record is converted to results while preserving its snapshots and score. Personal reset clears only the personal store plus metadata revision. Full reset clears player stores and writes fresh metadata. None deletes the database. Appearance is applied after successful restore/full reset using the existing localStorage key; failure is reported separately with a retry action.
- Restored active deadlines use the existing timeout recovery transaction. Browser file handling uses UTF-8 JSON, 16 MiB pack and 128 MiB backup limits in both directions. Files exceeding limits are rejected without truncation. Personal management and backup summaries do not render question or answer text.
