# Design Decisions

This document records approved product requirements. Items described as future behavior are not implemented in the current foundation.

## Product identity and presentation

- Product name: Mind Olympiad.
- Visible wordmark: OLYMPIAD. Subtitle: Trivia Championship.
- M10.2 pairs a navy header and gold laurel with ivory and white surfaces in Light and deep navy and slate surfaces in Dark. Category icons and card borders retain their subject colors.
- The wordmark and prominent headings use Cinzel with local serif fallbacks. Questions, controls and body copy use Inter with system sans-serif fallbacks.
- Light, Dark, and System appearance options are implemented in M4. System follows the current operating-system preference; System is the initial default.
- Interfaces should be responsive and accessible.

## Gameplay presentation

M10.3 gives the question priority over general navigation. The OLYMPIAD wordmark returns to the menu without abandoning the session. Quit Game requires confirmation. The HUD shows the mode, game, question number, score and maximum, progress, difficulty, available points and any active countdown. The icon and accent follow the current bank’s subject. Tournaments also show the bank name. A subtle geometric pattern sits behind the panel. Questions have no illustrations.

Short answers use a 2×2 grid on phones and larger screens. Narrow screens and long answers use one column. Only fine pointers that support hover highlight an answer on hover. No Choice keeps typed input and Enter submission. After a successful save, a check marks the correct choice and a cross marks a wrong selection. Feedback shows the outcome and points. After a wrong choice or timeout, the live region announces the correct answer without repeating it below the choices. No Choice shows the typed response and, for a wrong answer, the correct answer. Timeout earns zero. In the final five seconds, the timer turns red and a red glow pulses along the question card border. Reduced motion keeps the glow steady.

Automatic advancement is the default. After a correct answer, wrong answer or timeout commits, the player has three seconds before the next question or Results. Pause and Resume preserve the remaining time. Settings → Gameplay also offers Manual advancement with Next Question and See Results. Settings presents Automatic and Manual as a compact horizontal choice and shows only the selected mode's explanation: Automatic continues after three seconds with an option to pause and review; Manual waits for the player to select Next Question or See Results.

Settings uses Theme, with icons in the Light, Dark and System choices and no saved-choice helper line. Question Bank explains that it stores the player's additions and supports their management, while showing aggregate counts without the historical bank-by-difficulty coverage table. The detailed coverage calculations remain in the question-bank domain and continue to govern eligibility and validation. Import Question Pack and its file drop target share a row; Restore Backup and its file drop target do as well. Reset Progress, Reset Bank and Reset All Data have uniform widths and use a 1.5-second pointer or keyboard hold followed by release. The action target and revision are captured at hold start, and an early release or cancellation aborts it. Restore Backup continues to use a confirmation dialog.

Hiding the page pauses advancement until Resume. Keep Playing restores the state from before the quit dialog opened. The dialog never stops an active answer deadline. When the feedback and controls cannot fit together, the countdown pauses for review. The fifth-repeat suggestion also starts paused. Players can follow the expansion link, dismiss the suggestion or resume directly. Dismissal alone leaves the countdown paused. If an abandoned session had already presented or dismissed its suggestion, it stays hidden on resume. Restoring saved feedback starts paused with three new seconds.

The gameplay HUD derives the current session streak from committed answer history. Each correct answer increases it. An incorrect answer or timeout resets it. The count applies across modes, difficulties and tournament banks. At 3, 5, 10, 15, 20, 25 and 30 correct answers in a row, the corresponding messages are “On a roll!”, “Excellent streak!”, “Outstanding!”, “Phenomenal!”, “Extraordinary!”, “Olympian brilliance!” or “Perfect game!” A new committed answer triggers the message at its threshold. Restored feedback does not replay it. Streaks do not change scoring, selection, advancement or results classification. They are not stored separately.

Correct answers show +10, +20 or +30 points. A short green emphasis and checkmark mark a correct choice. A wrong selection gets a red emphasis. A timeout fades from red to the steady warning state. Reduced motion keeps the text and indicators visible without movement. Motion does not delay saves, timer startup, focus, advancement or results navigation.

M10.6B extends this identity with original Hall of Knowledge hero art, ten category medallions, and ivory and navy ornamental backgrounds. Artwork is local WebP under `public/art/`. Smaller hero and background variants serve narrow viewports. The canonical category ID selects each medallion while existing subject accents remain in use. Text and controls stay above decorative art with theme colors as their base. The home, category, setup and gameplay presentation keeps existing navigation and game behavior. M10.6B does not add question illustrations.

M10.7B derives the [award and ceremony](ARCHITECTURE.md#results-presentation-m107b) from the same unrounded points ratio as the greeting. Perfect Game requires all 30 committed answers correct and maximum points. It adds a label and celebration without changing classification or score.

M10.8 adds optional local sound effects. Sound is on by default at 50% volume. Players can disable it or set volume from zero to 100% in Settings, and can preview the correct cue with Test Sound. Audio preferences are stored in browser localStorage, outside IndexedDB and backups. A full data reset restores audio defaults. Unsupported or failed audio and unavailable storage do not block gameplay. A failed preference write remains temporary until reload unless saved again. The owner accepted M10.8. Hosted [CI #43](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/53043121196) passed all 15 steps on `d02fb28370ca60155992e3ebfb8c807fe1c86bd1`. Physical Poco X6 checks remain pending.

M10.8P.4 adds a separate background music preference, enabled at 20% by default. It is independent of sound effects and stored locally outside backups. Full data reset restores its defaults. Playback waits for trusted user activation, uses one looping local track, follows game difficulty with fixed medium music for One Piece and hard music for Expert Mix, and pauses while hidden. The lobby loop continues across menu navigation, and game completion or exit returns to the lobby track. A 350 ms fade-in softens starts. Settings controls the preference and volume independently from sound effects.

M10.8P.5 layers decorative motion over the existing Hall artwork on Home. The camera zooms over 19 seconds and 14 dust details drift. Reduced-motion preferences disable these effects. Hidden tabs pause them. Fine-pointer mouse movement adds a small parallax shift. Home actions stay visually separate from the decorative layer.

Only fresh committed outcomes, successful question advances, active countdown boundaries, enabled primary control activation, and a newly completed Results transition can trigger cues. Timeout, streak, correct and incorrect feedback each use one cue. A streak cue replaces the ordinary correct cue. Result cues distinguish below 90% mastery, 90% or higher mastery, and Perfect Game. Hidden pages, pauses, mute, zero volume and navigation stop relevant sounds. Missed ticks are not replayed. Reopening a saved result or restoring feedback does not replay its ceremony or outcome. Sound does not change score, timing, advancement, or saved game data. Reduced motion remains a separate preference.

Accuracy divides correct answers by all questions. Weighted mastery divides earned points by maximum points, so two games with the same number correct can have different mastery. Incorrect answers exclude timeouts. Best streak counts the longest uninterrupted run of correct answers, even if the game ended on a miss. The saved session supplies all values. Awards and statistics require no additional storage or backup fields.


### Final M10.8P presentation polish

The common header and gameplay header stay visible during scrolling on desktop and mobile. Manual question advancement uses a centered action without an arrow, and Play Again uses its centered label. History Resume actions are green, View Results actions are blue and include an icon, and each deletion requires a 1.5-second hold and release. The existing switch confirmation and revision-checked mutations continue to apply. Audio is an independent collapsed Settings disclosure. About emphasizes expansion through personal question packs. Storage and backup guidance remains in the dedicated profile, About and data management content.

## Selection flow

The main category page retains the ten ordered categories. A category opens a subject selection page. Each subject page shows its five ordered child choices and coverage. Selecting an ordinary bank, subject tournament or Grand Tournament format opens that game's mode page. Players start only from the mode page. Lightning Mix forces Time Crunch. Expert Mix uses 30 Hard questions and a 900-point maximum.

Custom Mix keeps its picker on the Grand Tournament subject page. It accepts two to four distinct ordinary banks and continues to the mode page only with a covered selection. The selected banks remain in the URL while moving through that flow. A completed game reopens its matching mode page for replay with its previous game selection and requested mode. Existing coverage validation, game rules and persistence version 1 continue to govern game creation.

The selection pages use original category, subject, tournament and mode medallions with visible text labels. Artwork is decorative to assistive technology. Narrow screens use a single-column mode grid, and missing artwork leaves readable labels. Selection screens preserve category accents and both themes.

## Catalog

The approved catalog has 10 main categories, 36 ordinary question banks, 9 subject tournaments, and 5 Grand Tournament variants. Preserve this order and these labels:

1. **Science** (`science`): General Science (`sci-general`), Biology (`sci-biology`), Chemistry (`sci-chemistry`), Physics (`sci-physics`), Tournament (`sci-tournament`).
2. **History** (`history`): Ancient & Prehistory (`hist-ancient`), Medieval & Early Modern (`hist-medieval`), Modern World (`hist-modern`), Philippine & Asian History (`hist-ph-asian`), Tournament (`hist-tournament`).
3. **Philosophy & Society** (`philosophy-society`): Logic & Critical Thinking (`phi-logic`), Ethics & Political Philosophy (`phi-ethics`), Sociology & Anthropology (`phi-socio`), Psychology & Culture (`phi-psych`), Tournament (`phi-tournament`).
4. **General Knowledge** (`general-knowledge`): World Trivia (`gk-trivia`), Geography & Places (`gk-geo`), Arts & Literature (`gk-arts-lit`), Pop Culture & Media (`gk-pop`), Tournament (`gk-tournament`).
5. **Mathematics** (`mathematics`): Arithmetic & Algebra (`math-arith`), Geometry (`math-geo`), Statistics & Probability (`math-stats`), Problem Solving (`math-problem`), Tournament (`math-tournament`).
6. **Technology** (`technology`): Computing (`tech-computing`), Internet & Cybersecurity (`tech-internet`), Engineering (`tech-engineering`), Space & Emerging Tech (`tech-space`), Tournament (`tech-tournament`).
7. **Language & Literature** (`language-literature`): English Usage (`lang-english`), World Literature (`lang-worldlit`), Mythology (`lang-myth`), Rhetoric & Writing (`lang-rhetoric`), Tournament (`lang-tournament`).
8. **Arts & Culture** (`arts-culture`): Visual Arts (`art-visual`), Music (`art-music`), Film & Theater (`art-film`), Food & Traditions (`art-food`), Tournament (`art-tournament`).
9. **Sports & Games** (`sports-games`): Global Sports (`sport-global`), Olympics (`sport-olympics`), Board & Card Games (`sport-board`), Esports & Video Games (`sport-esports`), Tournament (`sport-tournament`).
10. **Grand Tournament** (`grand-tournament`): All Categories (`grand-all`), Science vs Humanities (`grand-svsh`), Lightning Mix (`grand-lightning`), Expert Mix (`grand-expert`), Custom Mix (`grand-custom`).

Only ordinary subcategories own questions. Subject tournaments reuse their four sibling pools; Grand Tournament variants draw from ordinary pools.

## Modes and scoring

- **Standard:** easy, then medium, then hard; multiple choice; untimed.
- **Time Crunch:** progressive difficulty; multiple choice; 10, 15, and 20-second timers for easy, medium, and hard.
- **One Piece:** shuffle the selected difficulty groups together; multiple choice; untimed.
- **No Choice:** progressive difficulty; typed answer; untimed.
- Ordinary games use 10 questions at each difficulty. Correct answers earn 10, 20, or 30 points; wrong answers and timeouts earn zero. A full ordinary run is worth at most 600 points.
- Grand variants: All Categories uses all 36 ordinary banks; Science vs Humanities uses five questions from each group per difficulty; Lightning Mix forces 7/10/13-second timers; Expert Mix uses 30 hard questions for at most 900 points; Custom Mix selects 2–4 ordinary subcategories.
- Subject tournaments pool the four ordinary sibling banks without equal-allocation requirements and use the 10/10/10 quotas for 600 points. All Categories and Custom Mix likewise use 10/10/10 for 600 points. Science vs Humanities draws exactly five per difficulty from Science, Mathematics, and Technology, and five from History, Philosophy & Society, Language & Literature, and Arts & Culture. General Knowledge and Sports & Games are excluded from this variant. Progressive modes mix the two groups within difficulty blocks. Expert Mix allows all four modes, including a 20-second Hard Time Crunch deadline. Lightning Mix alone forces Time Crunch and the shorter deadlines.
- Tournament selection uses original ordinary-question IDs and excludes exact normalized prompt duplicates across the entire session. A shared encounter history governs selection across ordinary and tournament games. Coverage is data-driven, including both groups for Science vs Humanities, and replay preserves the requested mode and Custom Mix bank IDs.

## Question and session requirements

- M9.1A.1 raised the approved native corpus target from 1,296 to 5,400 questions.
- Validate accuracy, difficulty, accepted answer aliases, choices, and duplication. Do not generate questions at runtime.
- Select unseen questions first, then least frequently seen, then least recently seen. Do not repeat a question in a game. Refuse to start when the required quota cannot be met.
- Persist profile, sessions/history, encounters and personal questions in IndexedDB. Appearance remains in the existing localStorage key and is included in manual backups. Advancement and audio preferences use separate localStorage keys outside backups. No cloud synchronization.
- Resume the latest unfinished game and persist after each answer. Timed deadlines continue across reloads/background tabs; abandoned and completed games are distinguishable.
- Prevent duplicate submissions. Publish feedback after the outcome commits. Typed answers use exact normalized matching and accepted aliases while preserving meaningful mathematical symbols.
- Settings provides manual JSON backup/restore, scoped progress reset, personal-bank reset, and full-data reset. Reset Progress, Reset Bank, and Reset All Data use hold-and-release confirmation. The Reset Bank button and its Question Bank link are disabled while there are no stored personal questions. Backup restore retains a confirmation dialog.

## M2 question-bank architecture

- The native question bank is bundled, read-only application data, updated only through releases. The release target is 50 independently authored English questions per difficulty in each of 36 ordinary banks. This gives 150 per bank, 1,800 per difficulty and 5,400 total.
- The personal question bank contains player-owned additions separately from native records. M7 provides validated append-only storage, used by M8 personal imports. M8 provides personal export and reset controls.
- The shared question record stores a logical bank origin, stable namespaced ID, ordinary subcategory ID, difficulty, plain-text prompt, four distinct choices, correct choice index, canonical answer, up to six aliases, optional explanation, provenance, and canonical UTC creation timestamp. Bank origin is independent of authorship and factual-review status.
- Native IDs use `native:<stable-id>`; personal IDs use `personal:<stable-id>`. IDs do not derive from file names, positions, prompt text, or answer positions. The namespace and collision checks prevent imports from replacing native or existing personal records.
- Provenance separates authorship (`human`, `ai`, `mixed`, or `unknown`), generation method/source/date, and factual-review status (`unreviewed`, `editorially-reviewed`, or `fact-checked`). Validation of an import never upgrades factual-review status.
- Version-1 JSON packs use `{ "format": "mind-olympiad-question-pack", "schemaVersion": 1, "subcategoryIds": [...], "questions": [...] }`. All listed subcategories and question references must be ordinary banks. Unsupported pack versions and malformed envelopes are rejected; malformed records are excluded while valid records can be accepted.
- Prompt fingerprints use NFC Unicode normalization, case folding, trimming, and whitespace collapsing. Punctuation and mathematical symbols remain significant. Exact same-bank duplicates within a collection or in new imports are rejected; exact cross-category matches are reported separately for review. No semantic duplicate or factual check is claimed.
- Combined pool functions accept native and personal collections, validate each collection, and give native records precedence for same-bank prompt matches. Previously valid personal records remain stored when later native content overlaps and are dynamically excluded from new games. Cross-category prompt matches remain available for review.
- Coverage logic reports counts by bank and difficulty for native, stored personal, playable personal, and combined data. Settings shows aggregate counts, including excluded stored personal records, without revealing prompts or answers; it no longer displays the detailed bank-by-difficulty table. Readiness is measured against 10 playable questions per bucket and the native release target of 50. Personal question generation retains its separate default of 12.
- Synthetic fixtures are development-only and must never enter the bundled native question corpus.

## Question expansion and management (M8)

- AI-assisted expansion is external and player-driven: choose an ordinary bank, difficulty, and quantity; copy a constrained prompt; obtain a JSON download from the player's preferred assistant; import it through validation. No AI endpoint, API key, network request, or provider-compliance guarantee is part of the app.
- Generation prompts request a downloadable JSON file directly and instruct the assistant not to display questions, choices, answers, or explanations in the conversation. External assistants may ignore that instruction. This reduces accidental spoilers only; it is not an anti-cheat mechanism. Do not use encryption, substitution, or Base64 to conceal questions.
- Imports validate all records and duplicates against native data, the complete stored personal collection (including playable exclusions), and the incoming pack. Only accepted new personal questions are added; native questions and existing personal records are never silently replaced. Summaries report accepted, duplicate, and invalid counts without question or answer text.
- A game session counts a question as repeated when it was answered or timed out in an earlier session. At five repeated questions, one non-blocking expansion suggestion is shown during feedback and may be dismissed. Suggestions point to affected ordinary banks; ordinary games preselect the affected bank and tournaments recommend the responsible banks. The workflow remains available from Results and Settings. Suggestions never change an active game's selected questions. New questions become eligible in later games.
- Settings supports personal-bank export, import, and reset. Full backups include personal questions. Resetting personal questions restores native-only selection and preserves saved session snapshots and history, even when removed questions appear in a saved game.

## M3 game-domain decisions

- Ordinary selection requires exactly ten available questions per difficulty and returns per-difficulty counts when coverage is insufficient. Selection uses encounter history in this order: unseen first, least encounter count, oldest `lastEncounterAt`, then injected random tie ordering. Both native and personal questions use the same ranking.
- Typed answer normalization applies Unicode NFC, lowercase conversion, trim, and collapsing consecutive Unicode whitespace. Punctuation, signs, units, diacritics, and mathematical symbols remain significant except where NFC or lowercase maps them. Aliases handle approved variants. There is no fuzzy, semantic, numeric-tolerance, or expression-equivalence grading.
- A selected answer/timeout is recorded once in a transition, increments that question's encounter exactly once, and yields immediate feedback. Advancement is a separate transition. Final answer marks status completed while phase remains feedback; a further advance moves to results. Abandonment preserves prior answers and points.
- Time Crunch deadlines are absolute UTC timestamps, 10/15/20 seconds by difficulty. At or after a deadline, an answer submission is a zero-point timeout. Calling timeout processing again in the resulting feedback phase returns the existing outcome without another encounter. Feedback has no deadline.
- Repeat status is captured for selected questions at session creation. A repeat is one selected question with any positive earlier encounter count, counted once after its outcome (correct, incorrect, or timeout). Five repeats make a single session suggestion available, with responsible ordinary bank IDs. It can be presented or dismissed only during feedback/results and never changes selected questions.
- Session snapshots include canonical answers and aliases for future resumption. This domain API hides them from question presentation before feedback, but browser-local session data is not protected from deliberate inspection.

## M4 shell and appearance decisions

- The shared shell uses a centered content area, a home-linked OLYMPIAD/laurel lockup, page title, contextual back link, skip link, and a small footer. It has no sidebar, sign-in controls, or persistent navigation bar.
- The shared header uses navy in both themes. Semantic CSS variables define surfaces, actions, selection, focus, status and difficulty colors. Gold text darkens on light surfaces. Reduced motion disables smooth scrolling, hover movement and transitions.
- Main-category card and arrow accents have theme-specific values. Their dark-theme colors keep clear separation from the dark card surfaces.
- The main menu links to New Game/category browsing, History, Settings, and About. A resume card appears for a recoverable session. Category setup uses the available question coverage.
- Appearance preference is stored as one `light`, `dark`, or `system` value in localStorage under `mind-olympiad-appearance`. CSS follows the OS until the pre-hydration script applies the saved preference. First paint can precede that script. The provider tracks subsequent OS changes in System mode. Storage failures fall back to an in-memory selection and system CSS behavior. Settings presents the three choices in a horizontal segmented group.
- This localStorage key is the sole authoritative persistent appearance preference. M8 backup/reset operations include it without introducing a second persistent preference record.
- UI icons use the installed Lucide package. No remote font service is required.

## M7 local data decisions

- Display names are trimmed, limited to 40 characters and safely rendered as text. Blank names use Champion. No other personal details are requested.
- IndexedDB schema version 1 stores profile, sessions, encounters, personal questions, and app metadata. An expected metadata revision is checked in the same transaction as each write. Gameplay mutations wait for a successful commit; a failed write leaves the previous committed state intact and offers refresh.
- Persist the exact selected questions, permutations, requested/effective mode, Custom Mix IDs, score, answers, deadlines and repeat state. Restored feedback uses stored answer records. A reload or closed tab consumes at most the one expired active question before the player chooses to continue.
- History displays the latest 50 entries by update time without deleting older records. Unfinished and abandoned games can be resumed. Completed final feedback can be resumed or opened with View Results, which finalizes the result without replaying the ceremony. Switching finalizes completed feedback or abandons an unfinished game. Individual session deletion is confirmed and does not alter independent encounters. Session and backup formats remain version 1.

## M8 file and recovery decisions

- Guided generation supports all 36 ordinary banks, three difficulties and 1–100 questions, with 12 suggested. A copyable prompt requests a downloadable version-1 personal pack and unreviewed AI provenance. Tournament formats cannot own generated questions.
- Pack review partitions rows into accepted, duplicate and invalid counts. Cross-category prompt matches are separate diagnostics. Partial valid imports require confirmation and are revalidated within the revision-checked write. Reimporting the same pack adds no records.
- A full backup is `mind-olympiad-backup` version 1 and contains the exact complete local data snapshot, including valid excluded personal records and excluding revision and standalone native records. Restoration is a confirmed replacement. Personal validity and internal uniqueness are checked independently of the current native corpus, and the active gameplay pool is derived after restoration. The current revision is checked in the transaction and a fresh local revision is assigned. Ordinary personal-pack reimport remains subject to strict current import admission.
- Reset Progress clears encounters, in-progress sessions and setup/current reference; completed final feedback becomes a completed results record. Personal reset preserves session snapshots. Full reset preserves the native corpus and unrelated localStorage values and restores Champion, System appearance, automatic advancement, sound effects on at 50%, and background music on at 20%.
- IndexedDB and localStorage cannot participate in one native transaction. Apply appearance only after the database commit, and report appearance failure as partial success with a retry. Browser-local timestamps govern restored deadlines. Both file directions enforce 16 MiB question-pack and 128 MiB backup limits; larger files are rejected explicitly.
