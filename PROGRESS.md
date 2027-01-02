# Project Progress

## Current milestone

M10.8P.4–P.5 and M10.9 are closed with owner acceptance; M10.9 carries conditional physical/performance acceptance. Hosted [CI #48](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/53246907369) passed all 12 steps on `090aa22a4b1f8ae0f0505edcaaa7c6f7810ed3fb`, including 304 unit tests, 157 Chromium tests and a 70-page export. M10.8P.4–P.5's revised integrated Chromium run was deferred locally by the owner; CI #48 is the hosted integration result. See the sections below for the audit limits and remaining M11 work.

## M10.8P.3 — Compact Settings

Settings uses compact rows for the player profile and appearance, segmented appearance and gameplay choices, and a compact sound-effects slider. Question Bank and Data Management are independently collapsed on entry. Hash links reveal their destination and move focus after expansion. Pending operations and import review prevent a disclosure from closing, while feedback remains visible. Existing preference keys and backup behavior are preserved. The mockup's proposed 20% Background Music value was planning input for P.4; P.3 did not include a music control. Initial implementation checks passed lint, typecheck, all 290 unit tests and the 70-page production build. The first focused Chromium run passed 19 of 20 tests; one existing export test timed out because it had not opened Data Management. The corrected test and six affected checks passed in the follow-up with two workers and zero retries. The owner accepted M10.8P.3, and CI #46 passed all 12 steps on `d96a28184e319dabf874f1ccbc5ab2d0bf175f7d`, including 290 unit tests, 147 Chromium tests and a 70-page export.

## M10.8P.4–P.5 — Background music and Home motion

Background music uses a separate `mind-olympiad-music` localStorage preference, enabled at 20% by default. It has its own range and temporary-save retry. SFX preferences remain independent. Music is outside backups, while a full reset restores music defaults. A native looping audio element is created with no preload after trusted pointer or keyboard activation. The desired local track loads and begins at zero volume, then fades in over 350 ms. The lobby track plays outside an in-progress session and continues through menu navigation. Timed and progressive games follow current question difficulty, with track changes on question difficulty changes. One Piece uses the medium track, while Expert Mix uses the hard track. Hiding the page pauses playback. Showing it resumes music following prior activation when enabled at a positive volume. Rejected autoplay can retry on a later trusted interaction. Missing or corrupt tracks are suppressed until reload. Playback and loading errors do not block gameplay.

Home uses the existing Hall of Knowledge artwork with layered CSS camera, star, flame and dust effects. The camera cycle lasts 19 seconds and 14 dust details are placed in the scene. Motion is removed for reduced-motion preferences and paused while the document is hidden. Fine-pointer input moves the art by a few pixels; the controls remain separate from the decorative layer. The New Game label has no decorative arrow. The four original tracks total 2,172,752 bytes. Local lint, typecheck, 304 unit tests and the 70-page build passed. The initial scoped Chromium checks passed 19 of 23; updated selector and activation assertions and a duplicate track switch were corrected, and the ten affected checks passed with two workers and zero retries. The 70-page export preserved all four MP3 bytes. Exploratory Home export loads produced the same 28 first-party requests, no initial music or native-question requests, and zero measured layout shift in three fresh contexts per revision. The owner accepted the audiovisual presentation and subsequent UI refinements. An earlier integrated Chromium run passed all 157 cases in 25.1 minutes before the final refinements; the owner deferred another local full Chromium run. CI #47 later failed after 153/157 Chromium cases. Two scoped test-only corrections passed 29/29 affected cases; hosted CI #48 passed all 157 Chromium cases and all 12 workflow steps on the accepted revision. This hosted result does not change the record of the deferred local run.

## M10.9 Physical performance and regression audit

On the POCO X6 5G running Android 16 and Chrome, the Home observation lasted 73.5 seconds: animation-frame median 16.77 ms, p95 16.8 ms, two gaps above 33 ms, none above 50 ms, and CLS 0.01472. A complete 30-question Standard Manual game traversed all three difficulty stages; the feedback panel remained at y=182.17 CSS px and gameplay CLS was 0. Time Crunch expiry and automatic advancement were observed. The owner accepted the requested audiovisual, touch, timer, slider, loop and SFX-balance checks and approved conditional disposition B; no blocking defect was reported.

This was not a complete performance or platform benchmark. Active-play frame sampling included idle time; no matched cold/warm journey or precise deadline-to-feedback measurements were completed. CPU, GPU, memory and direct speaker latency were not measured. Some recovery, mode, theme, reduced-motion and History deletion paths were not physically exercised, and native accessibility and non-Chromium checks remain open. The isolated static server's nested RSC route mapping was corrected in disposable tooling; actual-host route handling, response metadata, compression, caching and media-range delivery remain M11 work.

Owner refinements keep the heading as Theme and restore icons in the Light, Dark and System choices. Only the selected gameplay mode's explanation is shown. Question Bank now has a brief purpose description and aggregate counts. The former coverage-by-bank-and-difficulty table was retired. Coverage validation still governs playability and imports. The Question Bank includes a boxed Reset Personal Bank link to the Reset Bank action. Import Question Pack and its file drop control share a row, as do Restore Backup and its file drop control. Reset Progress, Reset Bank and Reset All Data use uniform-width hold controls: hold for 1.5 seconds, with pointer or keyboard, and release to confirm. The target and its current revision are captured when holding begins; early release or cancellation aborts the reset. Restore Backup retains its confirmation dialog. These presentation and confirmation changes do not alter question selection, the game engine, or persisted formats. The refinement passed lint, typecheck, all 290 unit tests and the 70-page export. The first focused Chromium run used stale test selectors and passed 7 of 13. After synchronizing tests and correcting the file-row assertion, all six affected cases passed. The dedicated keyboard hold regression also passed. Final presentation polish aligns Gameplay choices with its heading, removes routine gameplay/audio preference notes and disables both personal-bank reset entry points when no personal records are stored. Final polish passed lint, typecheck, 290 unit tests and the 70-page build. The scoped Chromium run passed four of seven tests. Three radio-selection cases exposed an intercepted click target after row alignment. Extending the native radio to the full pill corrected the issue, and the four affected browser checks passed with two workers. The owner accepted the final layout and hosted CI #46 passed.

## M10.8P.2 — Selection flow and medallions

Category selection opens a subject page. Each subject choice opens its statically generated mode page, where a player can start after choosing a mode. Custom Mix keeps its two-to-four-bank picker on the subject page. Completed-game replay opens the matching mode page with the saved selection. The 54 supplied subject, tournament and mode medallions are integrated under `public/art/`. The existing 20 artwork files are organized into `lobby/`, `backgrounds/`, `categories/` and `awards/`. Source artwork remains unchanged.

Lint, typecheck and 290 unit tests passed. The production build generated 70 pages, including 10 subject and 50 mode pages. All 74 exported WebPs matched the sources. The first focused Chromium run passed 21 of 25 tests. Three assertions missed the new navigation sound and one exposed a delayed Custom Mix checkbox update. The picker now updates immediately. The affected checks and related regressions passed 10 of 10 with two workers and no retries. Desktop and mobile Chromium previews cover both themes. The full local regression is reserved for integrated M10.8P validation.

## M10.8P.1 — Resume and delete saved games

History can resume an abandoned game from its exact saved session. An unanswered timed question receives a fresh full deadline. Saved questions, answers, scoring, and repeat tracking remain intact. A switch abandons the unfinished current session or finalizes completed final-question feedback. View Results from final feedback finalizes the result without replaying the ceremony. Suggestions presented or dismissed before abandonment stay hidden when the game is resumed. History also supports viewing completed results and confirming deletion of an individual session. IndexedDB schema version 1 and backup format version 1 remain unchanged. The owner accepted the compact History layout.

Lint, typecheck and all 290 unit tests passed. The build exported 20 pages. Two early focused browser runs exposed ambiguous test selectors. The initial full Chromium run recorded a pass, but its printed summary was lost. The second passed 139 of 140 and exposed a focus race after an interrupted switch. Recovery now focuses the refresh button after rendering the error. Three switch cases passed ten repetitions each.

The next full run passed 139 of 140, including all History cases. Expert Mix timed out waiting for the replay page. The unchanged test passed separately in 7.1 minutes with one worker. The cause remains open. The final focused Chromium run passed all 12 History, storage, backup and reset checks in 41.1 seconds with two workers, no retries and no skips. The next complete local regression run is reserved for integration of all five M10.8P changes. Hosted CI #44 passed.

## M10.8 — Gameplay sound effects

Sound effects default to On at 50% volume. Settings provides a checkbox, a keyboard-operable 0–100% volume slider, and Test Sound. Preferences use the separate `mind-olympiad-audio` localStorage key, stay outside IndexedDB and version-1 backups, and are unchanged by backup restore. Full data reset restores audio defaults. If localStorage is unavailable or a write fails, defaults or the current choice work temporarily in memory and the settings panel offers a retry. Missing or malformed values use the defaults.

Playback uses one browser audio context and a single active voice. It starts only after a trusted control activation unlocks audio. Cue files load on demand and decoded buffers are cached for the document. Failed fetches, decode, or playback are contained and do not block gameplay. Muting, zero volume, a hidden page, page exit, navigation, or relevant gameplay cleanup stops active audio and cancels stale pending playback. Pausing advancement stops the current game cue. Resuming does not replay missed ticks. Audio adds no game-data fields or persistence changes.

| Cue file | Duration | Bytes | Source | Trigger |
| --- | ---: | ---: | --- | --- |
| `button-press.mp3` | 0.25 s | 3,788 | Reel excerpt | enabled primary navigation/control activation |
| `correct.mp3` | 0.85 s | 10,988 | Reel excerpt | newly committed correct outcome and Test Sound |
| `incorrect.mp3` | 0.85 s | 10,988 | Reel excerpt | newly committed incorrect outcome |
| `timeout.mp3` | 0.80 s | 10,412 | Replacement | newly committed timeout |
| `urgency-tick.mp3` | 0.14 s | 2,348 | Reel excerpt | active timed play at displayed seconds 5 through 1 |
| `advance-tick.mp3` | 0.14 s | 2,348 | Reel excerpt | automatic advancement countdown at displayed 2 and 1 |
| `next-question.mp3` | 0.65 s | 8,684 | Replacement | successful automatic or manual advance |
| `streak.mp3` | 1.55 s | 19,340 | Reel excerpt | committed correct streak thresholds 3, 5, 10, 15, 20, 25, and 30, in place of the regular correct cue |
| `complete.mp3` | 1.82 s | 22,508 | Reel excerpt | newly completed result below 90% mastery |
| `olympian.mp3` | 3.90 s | 47,564 | Reel excerpt | newly completed result at 90% or higher, excluding Perfect Game |
| `perfect.mp3` | 4.00 s | 48,716 | Reel excerpt | newly completed Perfect Game |

The nine excerpts were isolated from the original generated audition reel. The timeout tone and transition swish came from separately approved original recordings. All cues were trimmed, faded and level-adjusted. All files are 48 kHz mono MP3 encoded at 96 kbit/s under `public/audio/`. Total size is 187,684 bytes. Outcome and result cues take priority over ticks and routine clicks. Restored feedback, rerenders, and reopened results do not replay cues. The outcome takes priority at three seconds. A streak cue can also suppress the two-second tick while it finishes.

### Local verification

Lint, typecheck and 284 unit tests passed. The first focused run passed 18 of 20 cases. Two tests advanced the simulated clock through the final warning to timeout without waiting for the displayed second. Warning playback now follows the committed display in a layout effect. The revised tests check each boundary before moving the clock again. The expanded focused run passed all 21 cases, including a 30-answer game that checked every streak milestone. The build exported 20 pages with all 11 MP3 files byte-identical to the sources.

The first full Chromium run passed 134 of 134 tests in 28.9 minutes. The second passed 133 of 134 in 24.7 minutes. The Lightning Mix test expected the first warning while the display still showed six seconds. The test now samples inside each second and checks the display before the cue. It passed ten consecutive repetitions in 26.7 seconds. Two subsequent full Chromium runs each passed all 134 tests in 26.4 and 25.1 minutes, with CI mode enabled, two workers, zero retries and no skips. The owner accepted M10.8, and hosted [CI #43](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/53043121196) passed all 15 steps on `d02fb28370ca60155992e3ebfb8c807fe1c86bd1`.

### Production measurements

The comparison used local static exports of the accepted M10.7B revision and M10.8 in Chromium at 406 by 875 CSS pixels. Each export used a fresh browser context for cold Home and a reload with HTTP caching enabled for warm Home. Transfer counts cover subresources and exclude the HTML document.

| Measurement | M10.7B | M10.8 |
|---|---:|---:|
| Cold Home load / bytes | 78.9 ms / 749,513 | 176.5 ms / 752,994 |
| Warm Home load / bytes | 41.6 ms / 15,088 | 40.3 ms / 15,088 |
| Science setup load / bytes | 72.3 ms / 5,353,354 | 66.4 ms / 5,356,835 |
| Begin Game to timed prompt | 424.5 ms | 432.6 ms |
| Answer to feedback | 76.8 ms | 72.0 ms |
| Manual advance to prompt | 77.9 ms | 64.7 ms |
| Cumulative bytes through manual advance, including setup | 5,396,593 | 5,425,000 |

These single samples used different randomly selected questions and include automation overhead. They cannot establish a speed change. Neither Home sample showed a layout shift. Home created no audio context and fetched no sound files. The initial setup task lasted 184 ms before and 162 ms after integration. Cumulative layout shift through the first advance measured about 0.00003 before and 0.00714 after, mostly before audio activation. One additional 84 ms task near setup interaction did not recur in the live timer check. Two separate fresh contexts took 49.5 and 7.9 ms to initialize audio. The slower initialization coincided with a 51 ms task.

Chromium decoded all 11 clips at 48 kHz. The first Test Sound source started 48 ms after a trusted click. Three previews used one fetch and one decode. In a separate timed game, the button source started 16.7 ms after Begin Game. The timer counted from 10 to 1, with five warning ticks, one timeout, two advancement ticks and one transition. The next timer displayed 10. The prompt stayed at the same vertical position and the page did not scroll. These measurements cover browser source starts. Speaker latency was not measured. The owner accepted the sound and gameplay. Physical Poco X6 testing and native accessibility checks remain open.

## M10.7B — Results and victory presentation

The owner accepted M10.7B. Hosted [CI #42](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52987259425) passed all 15 steps on `667201e67e2e06aca728f037fa28a71ab0a7ccfc`. It adds derived score awards and statistics and a finite celebration after a newly committed result transition. Physical Poco X6 checks and native accessibility acceptance remain open.

The production build exported 20 pages. Lint, typecheck and 279 unit tests passed. Focused Chromium passed 13/14, then the remaining automatic Results case passed individually after resuming its suspended test clock. Two sequential Chromium runs each passed 126/126 in 29.0 and 29.5 minutes with CI enabled, two workers, zero retries and no skips. Both included the corrected automatic Results case. Color environment, static path and script placement warnings were nonfatal.

The gallery contains 77 indexed captures. It covers all six performance tiers in Light and Dark at 320, 390, 406, 768, 1024 and 1440 CSS pixels, plus reopened results, reduced motion, unavailable results and actual 200% Chromium zoom. No horizontal overflow or failed artwork decodes were observed.

Production Chromium measurements sampled each tier once in Light at 390 and 1440 CSS pixels, for 12 cases total. The 1,179 animation-frame intervals had a median near 16.7 ms and p95 of 16.7–16.8 ms, with none above 50 ms. No layout shifts occurred during the sampled ceremonies. Perfect Game's 40 mobile particles lasted 2,700.8 ms and its 80 desktop particles lasted 2,699.9 ms. Resource Timing reported trophy 43,218 bytes, silver 32,894, bronze 31,666 and laurel 59,048, including 300 bytes of overhead per image. The sampled Results page loaded none of the 18 JavaScript chunks containing native questions. These desktop samples do not establish phone performance. Physical Poco X6 checks remain pending.

## M10.6B — Lobby, categories and graphical identity

M10.6B was accepted, and [hosted CI #41](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52957069361) passed all 15 steps on `c2d59b4cc4cb439e2534325ba82793a06ba114ce`. It integrates the original Hall of Knowledge hero, ten category medallions and theme artwork across Home, category selection, setup and gameplay. The original 16 WebP files total 863,164 bytes under `public/art/`. See the [artwork inventory](docs/ARCHITECTURE.md#original-artwork). Physical Poco X6 responsiveness and native screen reader checks remain open.

Local checks used an isolated checkout on port 3186 with matching source, test and artwork files. Lint, typecheck and all 268 unit tests passed. The focused Chromium selection passed 39/39. After the final loading notice adjustment, all eight homepage tests passed again. Both full Chromium runs passed 118/118 in 21.1 and 18.3 minutes with CI enabled, two workers, zero retries and no skips. The development server logged non-fatal dynamic category path and script placement warnings. The build exported all 20 HTML pages and preserved the 16 WebP files byte for byte.

The gallery covers 25 states in Light and Dark at 320, 390, 406, 768, 1024 and 1440 CSS pixels, plus two gameplay images at 200% browser zoom. Checks included keyboard focus, reduced motion, long content, blocked artwork and restored sessions. Delayed images left controls in place across Home, Categories, setup and play in both themes at 320, 406 and 1440 pixels.

Production measurements used matching local static exports before and after integration. Each row covers Light and Dark in Chromium with a cold browser cache, a saved theme opposite to the system setting and one sample per theme. Before integration these routes transferred no artwork. The initial load used only the selected backdrop and the applicable size.

| Route and CSS width | Artwork transferred (Light / Dark) | Load event before | Load event after |
|---|---:|---:|---:|
| Home, 406 | 146.9 / 143.5 KiB | 152–207 ms | 74–141 ms |
| Home, 1440 | 312.1 / 305.3 KiB | 76–103 ms | 76–80 ms |
| Categories, 406 | 290.3 / 286.9 KiB | 99–152 ms | 76–84 ms |
| Categories, 1440 | 351.6 / 344.7 KiB | 91–136 ms | 78–85 ms |

Cumulative layout shift on Home fell from 0.0051–0.0097 to zero. Categories stayed at zero. Setup requested the native question bundle. Home and saved-game reload did not. With static resource caching enabled, the saved game reused its backdrop and Science medallion with zero additional artwork transfer. Across four question transitions per case, traces showed image cache activity but no full image decode events. Idle gameplay had zero layout or style recalculations during each one-second sample. Timing samples do not establish speed improvements or physical phone performance.

## M10.5 — Expressive feedback, streaks and microinteractions

M10.5 was accepted and [hosted CI #40](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52888572353) passed all 15 steps on `6c87f53df41acbc26cc26ee48c97b90e860e0d8a`. It adds [session streaks and expressive feedback](docs/DESIGN_DECISIONS.md#gameplay-presentation). Streak count comes from committed answer history. New correct outcomes show messages at streaks 3, 5, 10, 15, 20, 25 and 30. Incorrect answers and timeouts reset the streak. It has no scoring effect and no separate persisted value. Physical Poco X6 testing and native screen reader checks remain open.

Lint, typecheck, 268 unit tests and 24 focused Chromium tests passed. A regression test exposed replay when motion was re-enabled during feedback. The fix limits animation starts to new transitions. Both full Chromium runs passed 117/117 in 19.8 and 20.8 minutes with CI enabled, two workers, zero retries and no skips. The development server reported script placement and dynamic category path warnings. The production build exported 20 pages.

The production gallery covers 12 gameplay states at 320, 390, 406, 768, 1024 and 1440 CSS pixels in Light and Dark, plus browser zoom through 200%. In Chromium at 406 × 818, the HUD, prompt and answer cards moved 0 CSS pixels during six pending and completed saves. With motion enabled and reduced, each new timed question started at 10 seconds. Feedback to the next question took 3,009–3,022 ms across six samples. Timeout feedback appeared 10 ms after the deadline in one sample per motion setting. These desktop measurements do not establish phone performance. The native question bundle loaded during setup, with no request on Home or additional request on saved gameplay reload.

## M10.4 — Automatic advancement and transitions

M10.4 was accepted and [hosted CI #39](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52875837772) passed all 15 steps on `8b3439019d2415cea57d0e45704f9dda34838f5d`. The default three-second [automatic advancement](docs/DESIGN_DECISIONS.md#gameplay-presentation) starts after a successful save. Settings → Gameplay also offers manual advancement. The preference stays local and outside version-1 backups.

After mobile review, answer hover styling requires a fine pointer with hover support. In the final five seconds a red glow follows the question card border. After an incorrect choice or timeout, the marked answer stays visible and the live region announces it. Personal bank prompts now introduce Mind Olympiad in one sentence. A touch regression simulates a lingering hover over D after automatic advancement and checks that all four new choices look neutral.

The final local revisions passed lint, typecheck, 265 unit tests, five focused Chromium tests and two full Chromium runs (116/116 in 16.9 and 16.6 minutes with CI enabled, two workers, no retries or skips). Tests covered pending and aborted writes, interrupted advancement, stale revisions, final feedback, exact pause timing and separate answer deadlines. The build exported 20 pages. The development server still reports the literal `/categories/[mainSlug]` diagnostic.

Chromium review covered 12 states in Light and Dark at 320, 390, 406, 768, 1024 and 1440 CSS pixels, plus browser zoom through 200%. Long feedback that cannot fit alongside Resume starts paused and receives keyboard focus. Native screen reader testing and physical Poco X6 responsiveness remain open.

## M10.3 — Gameplay layout and HUD

The owner accepted M10.3 and [hosted CI #38](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52807816975) passed on `83428ea`. The [gameplay layout](docs/DESIGN_DECISIONS.md#gameplay-presentation) keeps score and progress above the prompt, adapts the answer grid to the content, and shows feedback after the answer commits. Time Crunch and Lightning Mix warn during the last five seconds. M10.3 used manual advancement.

Local checks passed lint, typecheck, 265 unit tests, 15 focused Chromium tests and two full Chromium runs (105/105 each in 16.4 minutes, CI enabled, two workers, zero retries or skips). The production export generated 20 pages. Home and exact recovery requested none of the 18 native pack chunks. Science setup requested all 18. The development server still logs a diagnostic for the literal `/categories/[mainSlug]` path.

Chromium checks covered 23 gameplay states in Light and Dark at 320, 390, 406, 768, 1024 and 1440 CSS pixels, plus browser zoom through 200%. Short choices used two columns at 406 pixels. A 500-character prompt and 200-character unbroken choices wrapped without horizontal overflow. Reserving space for desktop scrollbars eliminated a 7.5-pixel sideways shift when feedback made the page scroll. No Poco X6 was connected, so physical touch, scrolling, timeout latency and sustained frame performance remain unverified.

## M10.2 — Visual foundation

The owner accepted the navy and gold foundation. [Hosted CI #37](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52787303647) passed on `b5861dc`. M10.0F closed after acceptance and [hosted CI #35](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52739759910) on `64d731b`. M9 retains conditional performance acceptance (B) after [hosted CI #34](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52669338906). The [original Poco X6 measurements](docs/M9.10.md#physical-gameplay-follow-up) remain the baseline.

Local M10.2 checks passed lint, typecheck, 265 unit tests, five focused Chromium tests and two full Chromium runs (104/104 each in 20.3 and 19.1 minutes, two workers, no retries or skips). The static export generated 20 pages. Light and Dark review covered eight screens at 320, 390, 406, 768, 1024 and 1440 CSS pixels. The development server still reported the literal /categories/[mainSlug] diagnostic. Physical device acceptance remains open.

## M10.1 — Countdown and timeout response

Each timed question starts with the rounded-up seconds remaining until its saved deadline. The next check targets the next displayed second or expiry. The engine still rejects answers at or after the deadline. Zero remains valid while an expired outcome is being saved. Feedback still follows the IndexedDB commit.

The Poco X6 comparison used production exports of `64d731b` and M10.1, Chrome 159.0.8154.112, 60 Hz, wireless ADB and CDP, no mirroring, battery power and Battery Saver on. Battery temperature was 36.0–36.5°C and thermal status was 0. Each build used three isolated origins. Cold starts opened Science in a fresh document. Warm starts repeated the game in the same document after quitting. The automated probe let the first question expire, then activated Next. Times below are device-side milliseconds from the saved deadline, reported as median (range).

| Start | Outcome timestamp before | Outcome timestamp after | Enabled feedback before | Enabled feedback after |
| --- | ---: | ---: | ---: | ---: |
| Cold | 182 (172–187) | 2 (1–2) | 262 (250–269) | 86 (52–140) |
| Warm | 45 (41–50) | 1 (1–4) | 115 (111–121) | 74 (69–82) |

The original DOM showed zero before ten on all six starts and again on advancement. All six corrected starts and advances began at ten. At the first enabled frame, 9,633–9,636 ms remained cold and 9,942–9,962 ms warm. Zero first appeared at or after expiry. The question panel stayed at 237.9 CSS pixels throughout each timeout save. The touchscreen retest found no countdown, feedback or layout issue. DOM samples cannot establish the exact display paint.

The outcome timestamp precedes engine processing. In the corrected runs, processing and preparation before opening storage took 8–24 ms, opening storage through transaction creation took 22–103 ms, the transaction took 8–23 ms and commit to feedback in the DOM took 2–4 ms. Enabled feedback was sampled on the next animation frame. These measurements include instrumentation and scheduling overhead. Storage latency still varies.

Three additional five-game sequences covered 450 questions. All 90 Time Crunch questions started at the configured duration. Median frame intervals stayed at 16.7 ms with no active-play long tasks. Time Crunch median feedback and advancement were 16.6 and 17.2 ms. The earlier M10.0F performance runs used AC power with Battery Saver off.

Local verification passed lint, typecheck, 265/265 unit tests, 11 focused Chromium checks and one full Chromium run (102/102 in 18.5 minutes, two workers, zero retries or skips). The production export generated 20 pages. Chromium covered both duration schedules, resume, reload, suspended callbacks, pending and failed writes, recovery and layout stability. The development server still logged the literal `/categories/[mainSlug]` diagnostic. M10.1 was accepted after [hosted CI #36](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52747677339) passed on `5183af4`. Broader native platform acceptance remains open.

## M10.0F — Gameplay layout stability

- Routine save announcements during gameplay now use a visually hidden live status region. Loading and storage-error notices remain visible.
- After Next commits, the new prompt receives focus. The panel scrolls into view if its top is clipped or the prompt extends below the viewport. A failed advance keeps the committed feedback and offers recovery without focusing a new question.
- Chromium tests hold the IndexedDB open callback to measure pending writes. The cases cover all four ordinary modes, Science Tournament and All Categories across mobile and desktop layouts and both themes. They also cover short and long prompts, repeat suggestions, duplicate answers, keyboard focus and aborted transactions.
- Before the correction, ten saved answers moved the panel from 237.9 px to 308 px during each pending write, a 70.1 CSS-pixel displacement. After the correction, ten of ten answer trials kept the panel at 237.9 px through pending and feedback states. Ten of ten scrolled Next trials kept the viewport stable while saving, then focused the new prompt and exposed its heading after commit. The owner confirmed the updated flow by touchscreen.
- Three five-game runs on the Poco X6 covered 450 questions. Median frame intervals remained 16.7 ms. No Choice advancement rose from 18.3 to 32.8 ms by median of run medians. Timer startup and timeout-feedback latency were deferred to M10.1.
- One full local Chromium run passed 96/96 in 18.4 minutes with two workers, zero retries, and no skipped tests. Lint, typecheck, 265 unit tests, production build (20 pages), docs validation, and whitespace checks passed. The development server still logged a missing static parameter for the literal `/categories/[mainSlug]` placeholder.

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
- The M6 pilot enabled three ordinary banks, Science and History Subject Tournaments, and every Grand variant with sufficient coverage and valid Custom Mix choices. The seven other subjects remained blocked. All formats shared memory-only sessions, question snapshots, mode-specific ordering, manual feedback, results, resume, replay, and atomic repeat-suggestion presentation. Sessions retain requested and effective modes and Custom Mix IDs for future persistence.
- Domain tests use isolated full-catalog synthetic fixtures, including four-bank selections, group shortfalls, cross-bucket prompt conflicts, deadlines, scoring, random-source failures, and shared encounter history. Browser tests exercise the pilot and preserve earlier gameplay coverage.
- Initial unit validation caught case-folded duplicate genotype choices in a new Biology record; the question was revised. Final lint, typecheck, and Vitest passed (8 files, 62 tests). The first expanded Chromium run passed 21/22, with a Lightning mode locator ambiguity. After scoping the locator, the isolated test passed and three full two-worker, zero-retry runs passed 22/22 each, including the final Custom Mix and mode metadata corrections. All repeat-suggestion tests passed in all four full-suite runs.
- Production build passed (19 static pages, including all ten category routes, `/play` and `/result`). Documentation validation passed (11 required paths/links in 11 Markdown files). The generated `next-env.d.ts` remains excluded from tracking. Eight local tournament screenshots are available under ignored `test-results/m6-previews/`, including a Dark mobile gameplay view. Hosted [run #12](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52034719120) passed every check on `8143b1c9c6ac74da62adc81eb58594a9147247ae`; tournament gameplay and visuals received owner acceptance.

## M7 persistence

- The `mind-olympiad` IndexedDB version 1 database stores `profile`, `sessions`, `question-encounters`, `personal-questions`, and `app-metadata`. Initialization is idempotent. The appearance setting remains in its existing localStorage key. Profile display names are trimmed with a 40-character limit and Champion default.
- Game outcomes commit the session and its changed encounter together with an expected metadata revision. Other transitions persist session and metadata. Duplicate or stale writes cannot increment an encounter again. React publishes committed data, blocks controls during writes, and offers refresh after storage or revision errors without deleting data.
- Static-compatible session ID links restore exact question snapshots, permutations, scores, feedback, repeat state and tournament metadata. The most recent unfinished game or final feedback is resumable. When a saved active deadline has expired, one timeout is committed and gameplay awaits manual advancement. Timers use the browser-local clock.
- History displays up to 50 latest entries while retaining all sessions; abandoned games are read-only and saved results can reopen or replay their previous setup. Local personal storage accepts validated additions without replacing native or existing personal records. Native corpus and game rules are preserved.
- Browser-local storage is tied to the origin and can be lost through deletion, eviction or private-session termination. Backup, restore, reset and personal import interfaces were assigned to M8.
- The first typecheck identified an implicit TypeScript index type in the saved-session validator; it was corrected. Early focused Chromium smoke checks passed (2/2 gameplay/menu and 6/6 home tests). The initial persistence-specific run passed 7/10; two elapsed-time tests navigated before the saved state was ready, and the unavailable-storage test restored its injected failure before the error surfaced. The tests were synchronized to the committed state and visible error.
- The first expanded full Chromium run passed 29/33; four tests read the former question while transaction-backed advancement was pending. Those checks now wait for the next active question before inspecting its prompt and choices. A duplicate-start regression brought the total to 34. The subsequent 33/34 run exposed a running-clock assertion that missed the initial 10 seconds during navigation. The timed checks now pause the simulated clock before beginning and wait for navigation before advancing elapsed time. The next two full two-worker, zero-retry runs passed 34/34 each, with additional mobile Light and Dark layout checks in the final run.
- Final lint, typecheck and Vitest passed (8 files, 62 tests). The production build generated all 19 static pages, including `/play`, `/result`, `/history`, `/settings`, and all ten category routes. Documentation validation passed (11 required paths and links in 11 Markdown files). `next-env.d.ts` remains ignored and absent from the Git index. The whitespace scan covered all 31 changed and new files, including terminating newlines. Both `git diff --check` and `git diff --cached --check` passed.
- Nine representative synthetic-state previews were captured under ignored `test-results/m7-previews/`, including the three history statuses, restored timeout, saved results, personalized greeting, resume card, and desktop/mobile Settings and History. Captured layouts were visually reviewed, and automated mobile overflow checks passed in Light and Dark. Physical devices, native Firefox/Safari, and manual screen-reader acceptance remain unverified. The blocked-open handler has been inspected; the browser tests exercised unavailable storage, transaction interruption, inconsistent data and concurrent writes. Hosted verification and owner acceptance were established after M7.1.

## M7.1 persistent gameplay CI reliability

- Hosted [run 52041392642](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52041392642) on `d491f3a2c6a741aa4d936c349821656394466897` passed lint, typecheck and Vitest (62/62) but failed Chromium (33/34). The ordinary-mode loop timed out waiting for the replacement dialog or question prompt. Production build, documentation validation and whitespace checks were skipped after that failure.
- Local baseline reproduction with two workers, `CI=true` and zero retries passed 11/12. The failed trace reached the No Choice route, which remained on the loading fallback after Time Crunch had paused browser timers. A separate instrumented baseline run passed 15/20. In each of its five failures, IndexedDB held the new One Piece session in the question phase and the two preceding sessions were abandoned with one recorded answer each. There was no visible storage error. Resuming Playwright's paused clock released the question on the same URL in all five cases. The diagnostic continued to report the original failures; its temporary instrumentation was removed.
- Split the ordinary modes into four isolated browser tests. Each checks its committed initial session and independently verifies durable abandonment, exactly one recorded answer and exactly one encounter after Quit. Timed interaction and reload tests use `page.clock.setFixedTime` to control `Date` while browser navigation timers continue running. The shared start helper reports visible setup/storage errors and waits for the question after replacement. Application code and persistence schema remain unchanged.
- Corrected focused Chromium verification passed 40/40 (eight tests repeated five times each). Three consecutive full runs passed 37/37 each (111/111 executions), using two workers, `CI=true` and zero retries. All repeat-suggestion and visual-preview tests passed on every full run. Lint, typecheck, Vitest (8 files, 62 tests), production static export (19 pages), and documentation validation (11 paths and links in 11 Markdown files) passed locally. `next-env.d.ts` remains ignored and untracked. The original hosted trace was unavailable, although the matching failure and clock-dependent recovery were reproduced locally. Hosted run #14 subsequently passed.

## M8 question-bank management and recovery

- M7 and M7.1 received owner acceptance. Hosted [run #14](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52075685917) passed all checks at `9e2250e48912a8ef2eedeac6bc5e78c513b02e89` (62 Vitest tests, 37 Chromium tests and 19 static pages).
- Question Bank settings shows native, personal and combined counts and coverage of all 36 ordinary banks. Guided generation supports quantity 1–100 (suggested 12), one ordinary bank and difficulty, and a copyable version-1 contract prompt with unreviewed AI provenance. There is no direct AI connection. The fifth-repeat suggestion and Results link to the workflow, preserving saved gameplay.
- Personal pack review verifies envelope, record fields and collisions and displays accepted, duplicate, invalid and cross-category match counts. Only confirmed accepted records are atomically appended. Reimporting a pack does not increase counts, and searches for new games use the updated combined pool. Personal export contains no native records or player data.
- Full backup `mind-olympiad-backup` version 1 uses all saved sessions, profile, appearance, independent encounters, personal questions and current/last setup metadata. Restore validates before confirmation and atomically replaces the five stores under a fresh local revision. Unavailable or stale writes preserve existing records. Restore processes an expired current deadline through the existing timeout recovery operation.
- Reset Progress clears encounters, in-progress games, active reference and last setup. Completed final feedback is preserved as results. Personal reset preserves all game snapshots, and full reset returns player identity and appearance to default without deleting the native corpus, database or unrelated storage. Appearance is saved separately after database commit and has explicit partial-failure feedback and retry.
- Both file directions enforce 16 MiB personal-pack and 128 MiB backup limits. Files exceeding those limits are rejected without truncation. Exports contain readable questions and answers. Structural validation does not establish factual accuracy, and external assistants may display answers despite the file-only instructions.
- Initial M8 focused Chromium verification passed 6/7. Windows clipboard text used CRLF, while the textarea used LF. Normalizing only line endings corrected the comparison. The next focused run passed 9/9, including the existing five-repeat suggestion and responsive gameplay tests.
- The first full expanded Chromium suite passed 42/44. Two appearance tests missed a click when the added gameplay-pending guard changed the appearance controls during initialization. The guard was removed from ordinary appearance selection because restore/full-reset modal dialogs already prevent conflicting interaction. Both appearance tests then passed five times each (10/10). The next full run passed 44/44. Enhanced preview and keyboard checks then exposed expanded mobile coverage overflow (43/44); the grid and scroll container were constrained, and the mobile test passed three times (3/3).
- Two consecutive full Chromium runs on the final implementation passed 44/44 each (88/88), with two workers, `CI=true` and zero retries. The new browser tests restored 54 sessions across independent browser contexts, imported personal-only Physics gameplay, preserved exact active snapshots, rejected stale and interrupted restoration/reset transactions, and exercised separate appearance failures and retries for both restore and full reset. Lint, typecheck and Vitest passed (10 files, 70 tests). The production build generated 20 static pages, including `/expand`. Documentation validation passed (11 required paths and links in 11 Markdown files).
- Fourteen synthetic-state screenshots were captured in ignored `test-results/m8-previews/`, including expansion configuration/prompt, ordinary and mixed suggestions, bank coverage and successful import, backup management and confirmation, all three reset confirmations, and mobile Light and Dark Settings. Visual review found readable content and no clipping in the captured layouts. Expanded mobile coverage and Escape cancellation passed automated checks. Physical devices, native Firefox/Safari, manual screen-reader use, and restoration on another physical device remain unverified. M8 received visual and functional owner acceptance. Hosted [run #15](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52120564550) passed all checks on `9bcff95839d3d15fa699664dfc5a1b5a25b3f7b3` (70 Vitest tests, 44 Chromium tests and 20 static pages).
- All 31 changed and new files passed the terminating-newline and trailing-whitespace scan. Both `git diff --check` and `git diff --cached --check` passed. The generated `next-env.d.ts` remains ignored and untracked. Native question files, game engine, dependency pins, CI workflow and IndexedDB schema version are preserved.

## M9.0 native-corpus expansion compatibility

- An isolated Chromium database reproduced the M8 upgrade failure: a previously valid personal record with a new native same-bank prompt caused storage loading to report inconsistent data and disabled export, although the IndexedDB records were intact. Replaying the baseline backup validator with synthetic earlier and expanded corpora confirmed that the same valid backup was accepted before expansion and rejected afterward.
- Saved personal questions and full backups are validated independently of the native corpus. Valid stored records that overlap native prompts remain saved with their IDs, content and provenance. Native questions take precedence for new selection; the exclusion is recomputed from the current corpus. Session snapshots and encounters retain their original IDs and content.
- New personal imports still reject native same-bank prompts and conflicts with all stored personal IDs and prompts, including excluded records. Review and revision-checked writes validate the complete relevant collections. Excluded records are included in both personal exports and full backups; full backups support exact recovery across corpus releases.
- Settings distinguishes stored personal and playable combined counts, shows a count-only exclusion notice, and calculates per-bank and per-difficulty coverage from eligible records. IndexedDB, question-pack and backup versions remain 1; all 108 native pilot questions are unchanged.
- Local lint, typecheck and Vitest passed (10 files, 74 tests). The new focused upgrade tests passed 2/2 after the safeguard; both consecutive full Chromium runs passed 46/46 with two workers, `CI=true` and zero retries. The static build generated all 20 pages. Browser tests exercised prior-corpus import and backup recovery, new-corpus storage loading, exact exported records, strict partial import, session and encounter preservation, revision conflicts, aborted writes, invalid stored data and all three reset scopes. Ordinary and tournament selection regression tests passed.
- Before-and-after synthetic Settings previews were captured in `test-results/m9.0-previews/`. Light and Dark screenshots were reviewed at desktop and 390 CSS pixels; 320, 390 and 1440 CSS-pixel layouts passed page-overflow checks, and the mobile coverage tables remained horizontally scrollable within their containers. Documentation validation and whitespace checks passed. Hosted [run #16](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52129596574) passed all checks on `889471d320c8186b303a0dfb82fdb902c27b7d81`. Native Firefox/Safari, physical-device, manual screen-reader and physical cross-device restoration remain unverified.

## M9.1 Science native corpus

- Added `chemistry.v1.json` and `physics.v1.json` through the existing static loader. Each bank contributes 36 original questions with 12 at each difficulty; all three original native packs and their 108 records are preserved. The corpus now has 180 native records, 60 per difficulty, in five ordinary banks. All four Science banks are independently playable with native records.
- All 72 new prompts, canonical answers, distractors, accepted aliases, explanations, source links, and difficulty assignments received editorial review. The review consulted 44 unique OpenStax textbook URLs and independently recomputed 39 numeric and quantitative relationships. The new question files identify AI authorship and editorial/source review. Independent subject-matter fact-checking and empirical player difficulty calibration remain outstanding.
- Updated the native corpus and Science tournament tests to verify all five packs and allocation across the four Science banks. Browser regressions use an unpopulated History bank for personal-only play and reset shortfalls, exercise a real M9.0-to-M9.1 native/personal collision, and enable the two new banks in all four modes. Expert Mix replay now exhausts the initial 60 hard records across two games before testing the fifth repeat. Custom Mix retains insufficient-coverage and maximum-selection checks.
- The initial CI-equivalent Chromium launch was blocked by an existing development server on port 3000. Reusing it at `127.0.0.1` produced loading timeouts and the run was interrupted. A temporary test configuration using `localhost` passed 54/54; its repeat run passed 26/54 before the server stopped, producing 28 failures including connection refusals. Once the port was free, the unmodified project configuration passed two consecutive complete Chromium runs (54/54 each, two workers, `CI=true`, zero retries). The temporary local configuration was removed.
- Final lint, typecheck and Vitest passed (10 files, 75 tests). The production build generated 20 static pages. Documentation validation passed (11 required paths and links across 11 Markdown files), and whitespace checks passed. Four representative desktop setup and gameplay screenshots are in ignored `test-results/m9.1-previews/`. Visual review confirmed both new banks have 12 available native questions per difficulty, while the Science Tournament has 48 per difficulty. Hosted [M9.1 run #17](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52193808137) passed on `93cfc13`. Native Firefox/Safari, physical devices and manual screen-reader acceptance remain unverified.

## M9.1A.1 General Science

- [M9.P1 hosted run #19](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52291779543) passed at `5422c87`. The [benchmark report](docs/M9P.md) records the startup results and release checks.
- Added 38 questions per difficulty in [General Science](src/data/question-packs/native/README.md). All 180 original records retained their IDs and content. The separate audit checked 114 new records against 20 source URLs and recalculated 12 numerical answers. The 294 native IDs and normalized prompts are unique.
- Each ordinary mode completed five games with 150 distinct native questions in the domain tests. The sixth game repeated questions and enabled the suggestion at the fifth repeat. The Standard browser sequence also verified the suggestion and dismissal.
- Local lint and type checking passed. Vitest passed 82/82 and Chromium passed 56/56 twice with two workers and zero retries. The build generated 20 static pages. The exported questions matched all 294 source records. A local production check loaded no packs on cold or warm homepages or saved-game reload, restored the exact sixth prompt, and verified setup and Settings. [Hosted M9.1A.1 run #20](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52297999214) passed at `17ac3c7` with a Node.js 20 action deprecation warning.

## M9.1A.2 Biology

- Added 38 [Biology questions](src/data/question-packs/native/README.md) per difficulty. The audit compared all 294 earlier records with `17ac3c7`, including IDs and provenance. All 408 IDs and normalized prompts are unique.
- In every ordinary mode, both full banks supplied 150 distinct questions across five completed games. Game six triggered the suggestion on the fifth repeat. Chromium covered the Biology timeout and General Science dismissal paths.
- Local lint and type checking passed. Vitest passed 87/87 and Chromium passed 56/56 twice with two workers and zero retries. The 20-page production build contained exactly the 408 source records. Two Biology starts shared one pack download. Cold and warm homepages and the restored sixth question required none. [Hosted M9.1A.2 run #21](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52351009683) passed at `a1837b4` with a Node.js 20 action deprecation warning.

## M9.1A.3 Chemistry

- Added 38 [Chemistry questions](src/data/question-packs/native/README.md) per difficulty. The audit compared all 408 earlier records with `a1837b4`, reviewed 34 source pages and recalculated 27 numerical answers. All 522 IDs and normalized prompts are unique. The typed-answer evaluator accepted 114 canonical answers and 289 aliases and rejected all 342 distractors from this batch.
- General Science, Biology and Chemistry each supplied 150 distinct questions across five games in every ordinary mode. Each sixth game triggered the suggestion on the fifth repeat. Expert Mix drew from 174 hard questions.
- Local lint and type checking passed. Vitest passed 92/92. Chromium passed 56/56 before the final editorial changes and 56/56 twice afterward with two workers and zero retries. The 20-page production build matched all 522 records. All ten category routes loaded. The homepages and restored sixth Chemistry question needed no native download. [Hosted M9.1A.3 run #22](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52364123671) passed at `d6a65cc` with a Node.js 20 action deprecation warning.

## M9.1A.4 Physics

- Added 38 [Physics questions](src/data/question-packs/native/README.md) per difficulty. All 522 records from `d6a65cc` remain unchanged. All 636 IDs and normalized prompts are unique. The typed-answer evaluator accepted 114 canonical answers and 304 aliases and rejected all 342 distractors in the new batch.
- Each Science bank supplied 150 distinct questions over five games in each ordinary mode, with ten questions per difficulty per game. The fifth repeat in game six triggered the suggestion. Expert Mix used 210 distinct hard questions in seven games before repeats in game eight.
- Local lint and type checking passed. Vitest passed 97/97. Chromium passed 57/57 before the final editorial changes and 57/57 twice afterward with two workers and zero retries. The 20-page static export matched all 636 source records. All ten category routes returned HTTP 200 with the expected labels. Two Physics starts shared two pack files. Cold and warm homepages and the restored sixth Physics question loaded none.
- [Hosted M9.1A.4 run #23](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52374624022) passed at `88f6ef2` with a Node.js 20 action deprecation warning. Independent specialist review and timed difficulty calibration with players remain pending.

## M9.2.1 Ancient & Prehistory

- Added 38 [Ancient & Prehistory questions](src/data/question-packs/native/README.md) per difficulty. All 636 records from `88f6ef2` remain unchanged. All 750 IDs and normalized prompts are unique. The typed-answer evaluator accepted 114 canonical answers and 292 aliases and rejected all 342 distractors in the new batch.
- Each of the five banks supplied 150 distinct questions over five games in every ordinary mode, with ten per difficulty per game. Game six triggered the suggestion on the fifth repeat. History and Science Subject Tournament allocation passed. Expert Mix used 240 distinct hard questions across eight games before repeats in game nine.
- Local lint and type checking passed. Vitest passed 103/103 and Chromium passed 58/58 twice with two workers and zero retries. All 750 exported records matched the source packs in the 20-page build. All ten category routes returned HTTP 200 with the expected labels. Two Ancient & Prehistory starts shared two pack files. Cold and warm homepages and the restored sixth question loaded none.
- [Hosted M9.2.1 run #24](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52401386526) passed at `0cb66a7` with a Node.js 20 action deprecation warning. Independent historical review and timed difficulty calibration with players remain pending.

## M9.2.2–M9.2.4 History completion

- Added 150 questions per [History bank](src/data/question-packs/native/README.md), 50 per difficulty. Medieval & Early Modern brought the total to 900 (47/47 focused tests), Modern World to 1,050 (52/52) and Philippine & Asian History to 1,200 (57/57). The initial Modern World run passed 52/53. A redundant test still expected the two-bank History pool. The allocation test now checks each populated sibling and the full pool.
- All 750 records from `0cb66a7` remain unchanged. All 1,200 IDs and normalized prompts are unique. The typed-answer evaluator accepted 450 canonical answers and 906 aliases and rejected 1,350 distractors. Science and History each supply 600 questions, with 200 per difficulty for each Subject Tournament.
- In all four ordinary modes, each of the eight banks supplied 150 distinct questions over five games with ten per difficulty per game. Game six raised the suggestion on repeat five. Expert Mix used 390 distinct hard questions over thirteen games and reached repeats in game fourteen.
- Local lint and type checking passed. Vitest passed 118/118. Chromium passed 61/61 twice with two workers and zero retries. The development server logged a missing static parameter. All ten exported category routes returned HTTP 200 with the expected 50 labels.
- The 20-page static build contained exactly the 1,200 source records and no synthetic benchmark records. All eight ordinary banks and both Subject Tournaments started with the expected coverage. Two Philippine & Asian History starts shared four pack files. Cold and warm homepages and saved-session recovery requested none. Recovery restored the exact sixth question.
- [M9.2 hosted CI run #25](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52408110386) passed at `1386457` with a Node.js 20 action deprecation warning. Independent specialist review and timed calibration with players remain pending.

## M9.3 Philosophy & Society

- Added 150 questions per [ordinary bank](src/data/question-packs/native/README.md), 50 per difficulty. Logic & Critical Thinking brought the total to 1,350 (62/62 focused tests), Ethics & Political Philosophy to 1,500 (67/67), Sociology & Anthropology to 1,650 (72/72) and Psychology & Culture to 1,800 (78/78). Each bank passed its focused Chromium replay.
- Editorial checks replaced sampling questions overlapping General Science and two author identifications overlapping History. The first Logic run passed 61/62 because the History-only test list included Logic. Correcting that list restored the four-sibling check. Ethics passed both before and after revision, including both browser replays.
- All 1,200 records from `1386457` are unchanged. All 1,800 IDs and normalized prompts are unique. The typed-answer evaluator accepted 600 canonical answers and 785 aliases and rejected 1,800 distractors across the four additions.
- All 12 banks supplied 150 distinct records across five games per ordinary mode with ten per difficulty per game. The fifth repeat in game six raised the expansion suggestion. Each of the three populated Subject Tournaments has 200 questions per difficulty. Expert Mix used all 600 hard questions before repeats in game 21.
- Local lint and type checking passed. Vitest passed 139/139. Two consecutive CI-mode Chromium runs passed 65/65 each with two workers and zero retries. The development server logged a missing static parameter. All ten valid exported category routes returned HTTP 200 with all 50 expected labels.
- The 20-page static export matched all 1,800 source records exactly and contained no synthetic benchmark records. All 12 ordinary banks and three populated Subject Tournaments started. Two Psychology & Culture starts shared five pack files. Cold and warm homepages and restoration of the exact sixth question requested none. Settings and Philosophy & Society setup became ready after loading.
- [M9.3 hosted CI run #26](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52415563469) passed at `2a0b75b`. Independent specialist review and player-based difficulty calibration remain pending.

## M9.4 General Knowledge

- Added 150 genuine native records per bank, 50 per difficulty: World Trivia (1,950 cumulative), Geography & Places (2,100), Arts & Literature (2,250), and Pop Culture & Media (2,400). All 1,800 accepted baseline records are unchanged.
- World Trivia, Geography & Places and Arts & Literature passed their focused checkpoints (83, 88 and 93 unit tests respectively, and a Chromium replay each). Pop Culture & Media passed 99 focused unit tests and its Chromium replay. All 2,400 IDs and normalized prompts are unique; the evaluator accepted 600 canonical answers and 961 aliases and rejected 1,800 distractors.
- The General Knowledge Subject Tournament has 200 native questions per difficulty. Expert Mix now has 800 hard questions; 26 full fresh-history games use 780, and game 27 includes the remaining 20 and ten repeats.
- Local lint and type checking passed. Vitest passed 160/160. Two consecutive CI-mode Chromium runs passed 69/69 each with two workers and zero retries. The second took 8.4 minutes. A preliminary full-suite invocation hung before the server started and was canceled; both direct runs completed successfully.
- The static export generated 20 pages and contained all 2,400 source records exactly, with no synthetic benchmark markers. All ten category routes returned HTTP 200 and the expected 50 labels; all 16 ordinary banks and four populated Subject Tournaments started. Two Pop Culture & Media starts shared eight native pack resources. Cold and warm homepages and exact question-six recovery requested no pack files; Settings and General Knowledge setup were ready after loading.
- See the [native corpus documentation](src/data/question-packs/native/README.md) for primary-topic groups, reference methodology and boundaries. Independent specialist review and player-based difficulty calibration remain pending. The following section records the M9.4P hosted result.

## M9.5 Mathematics

The accepted baseline was `20a9a5c7eb9dfa526d699c8d26ff871d646cc5d9` on main, version `0.1.0-dev.1`. [Run #27](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52428868561) at `6ba1dd2` failed only the committed-diff whitespace check after 160 Vitest tests, 69 Chromium tests and the 20-page export passed. M9.4P removed the extra blank line at EOF from `pop-culture-media.v1.json` without changing any records. [Run #28](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52478837203) passed after that correction.

Each bank adds 50 Easy, 50 Medium and 50 Hard questions. At every checkpoint the complete corpus validated with unique IDs and normalized prompts. All 2,400 baseline records matched Git, including provenance. Each focused Chromium run passed one five-game replay and checked the fifth repeat in game six.

| Checkpoint | Corpus | Numerical answers checked | Aliases | Focused Vitest | Chromium suite |
|---|---:|---:|---:|---:|---:|
| M9.5.1 Arithmetic & Algebra | 2,550 | 150 | 212 | 104/104 in 1.97 s | 43.3 s |
| M9.5.2 Geometry | 2,700 | 145 | 234 | 109/109 in 1.74 s | 38.2 s |
| M9.5.3 Statistics & Probability | 2,850 | 125 | 301 | 114/114 in 1.86 s | 35.2 s |
| M9.5.4 Problem Solving | 3,000 | 147 | 211 | 120/120 in 2.02 s | 36.6 s |

- The typed evaluator accepted 600 canonical answers and 958 aliases and rejected 1,800 distractors. See the [pack guide](src/data/question-packs/native/README.md) for topics, numerical checks, references and notation.
- Draft review replaced a calculator-dependent approximation and fixed incompatible triangle measurements. Earlier Statistics and Problem Solving checks passed (114 tests in 1.66 s and one replay in 35.9 s, then 120 tests in 2.31 s and one replay in 41.7 s). The checkpoints above followed changes to reduce conceptual overlap and clarify conditions.
- A preliminary full Chromium run (71 passed, two failed in 10.0 minutes) exposed two upload tests that could submit before the deferred Question Bank input was enabled. The test helper now waits for that input. Both regressions passed together in 24.2 s without changing the import or backup implementation.
- Lint and type checking passed. Vitest passed 181/181 across ten files in 4.09 s. Unit regressions cover all four ordinary modes in all 20 banks with ten questions per difficulty per game, and all five populated Subject Tournaments.
- Both final CI-mode Chromium runs passed 73/73 with two workers and zero retries (13.4 and 10.2 minutes). No tests were skipped. Expert Mix selected 990 distinct hard questions across 33 games and ten unseen plus twenty repeats in game 34. Coverage includes the existing Science vs Humanities split, personal-only play, shortfalls, duplicate compatibility, exports, restores, encounter history, transactional protections and reset scopes.
- The 20-page production build took 9.79 s. Local export checks took 36.57 s. All 3,000 exported records matched the sources exactly and no synthetic benchmark markers were found. Both development runs logged a missing parameter diagnostic for the literal `/categories/[mainSlug]` route. All ten real category routes returned 200 in production output and matched 50 labels. All 20 ordinary banks and five populated Subject Tournaments started.
- Two Problem Solving starts shared nine pack resources. Cold and warm home and exact question-six recovery requested none. Mathematics setup and Settings became usable after loading. The pending request reuse test passed. Replay durations varied across runs, so these observations do not establish device performance.
- Documentation checks validated 11 required paths and links across 12 Markdown files after the final runs. The Git whitespace check and separate UTF-8, LF, trailing whitespace and single-newline checks covered 14 modified files and four untracked packs together.
- Independent specialist review and player-based timing and difficulty calibration remain pending. Hosted M9.5 CI passed as recorded below. M9.10 still requires the complete authored corpus audit and benchmark, M10 physical Poco X6 performance and animation testing, and M11 compressed delivery verification on the production host.

## M9.6 Technology

The accepted starting point was `c65c83e9772cb78b0b47c00cbda150c673998a9f` on main with version `0.1.0-dev.1`, 3,000 questions in 20 ordinary banks and successful [hosted CI #29](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52489585743). M9.5 reported 181 unit tests, 73 Chromium tests and 20 static pages.

Each checkpoint validated the entire corpus, checked unique IDs and normalized prompts, and compared all 3,000 accepted records including provenance to Git. Each new bank has 50 Easy, 50 Medium and 50 Hard questions. Each focused Chromium run passed one six-game replay regression.

| Checkpoint | Corpus | Numerical checks | Aliases | Focused Vitest | Chromium suite |
|---|---:|---:|---:|---:|---:|
| M9.6.1 Computing | 3,150 | 28 | 284 | 125/125 in 2.23 s | 39.3 s |
| M9.6.2 Internet & Cybersecurity | 3,300 | 13 | 306 | 130/130 in 1.98 s | 35.6 s |
| M9.6.3 Engineering | 3,450 | 62 | 317 | 135/135 in 2.01 s | 37.0 s |
| M9.6.4 Space & Emerging Tech | 3,600 | 19 | 323 | 141/141 in 2.22 s | 37.6 s |

- The typed evaluator accepted 600 canonical answers and 1,230 aliases and rejected 1,800 distractors. The [pack guide](src/data/question-packs/native/README.md) records topics, technical references, time-sensitive safeguards and editorial boundaries.
- Local checks covered all 25 Python-specific items using Python 3.14.6. Eight in-memory SQLite checks covered shared SQL behavior. PostgreSQL-specific semantics were reviewed against documentation without running a PostgreSQL server. No runtime code execution was added.
- The preliminary Engineering pass had 135/135 unit tests in 3.25 s and one Chromium pass in 36.4 s. An overlap review then replaced four examples, including a resistor network already in Physics. All 62 calculations and the focused tests were checked again. Other draft revisions avoided repeating general algorithm, electricity, space history and geometry questions.
- At M9.6, English Usage supplied personal-only and shortfall scenarios. The empty Custom Mix pair used English Usage and Mythology. Uploads still wait for the exact file input to be enabled. Science vs Humanities includes Technology on the science side.
- Lint and type checking passed. Vitest passed 202/202 tests across ten files in 2.64 s, including all four ordinary modes across 24 banks, all six populated Subject Tournaments and shared pending corpus requests.
- Both final CI-mode Chromium runs passed 77/77 in 11.6 minutes each with two workers, zero retries and no skips. Expert Mix took 4.1 and 4.0 minutes versus 3.6 and 3.4 in M9.5 with seven fewer games. It used 1,200 distinct hard questions over 40 games and 30 repeats in game 41. Ordinary games retained ten per difficulty and the fifth-repeat prompt in game six. Mixed allocation, imports, exports, duplicate compatibility, backups, encounter history, transactions and all reset scopes passed.
- The 20-page build took 8.05 s. Local static checks took 41.30 s. All 3,600 exported questions matched source records exactly and no synthetic benchmark markers were present. Both development runs logged the previous missing-parameter diagnostic for the literal `/categories/[mainSlug]` path. All ten valid exported routes returned 200 and matched the 50 expected labels. All 24 ordinary banks and six Subject Tournaments started.
- Two Space & Emerging Tech starts shared ten pack resources, up from nine in M9.5. No packs were requested for cold or warm home or exact question-six recovery. In one local Chromium sample, cold and warm home were ready in 128 and 51 ms, Technology in 189 ms, Settings in 166 ms and resume in 42 ms. These observations cannot establish a loading-time trend or physical-device performance.
- Documentation checks covered 11 required paths and links across 12 Markdown files. Git whitespace checks and a separate non-staging scan covered 14 modified files and four new packs for UTF-8, consistent LF, trailing whitespace and exactly one final newline.
- Independent specialist review and player calibration remain pending. M9.10 covers the full authored corpus audit and benchmark, M10 physical Poco X6 performance and animations, and M11 compressed delivery on the selected host.

## M9.7 Language & Literature

[Hosted run #30](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52548797905) passed at `d8c1513` for M9.6. All 3,600 records from that baseline, including provenance, matched at every checkpoint. The [pack guide](src/data/question-packs/native/README.md) describes the five topic groups per bank, source choices and editorial boundaries.

| Bank | Corpus | Source URLs | Typed aliases | Focused Vitest | Chromium replay |
|---|---:|---:|---:|---|---:|
| M9.7.1 English Usage | 3,750 | 67 | 194 | 146/146 in 2.15 s | 37.5 s |
| M9.7.2 World Literature | 3,900 | 97 | 272 | 151/151 in 2.58 s | 37.3 s |
| M9.7.3 Mythology | 4,050 | 105 | 312 | 156/156 in 2.42 s | 37.6 s |
| M9.7.4 Rhetoric & Writing | 4,200 | 82 | 266 | 162/162 in 3.04 s | 36.2 s |

- Each new bank passed one six-game Chromium replay. Each added 50 questions per difficulty. The evaluator accepted 600 canonical answers and 1,044 aliases and rejected 1,800 distractors.
- The first Usage check found two prompts differing only by capitalization. The duplicate invalidated the collection and 109 of 146 focused tests failed in 1.09 s. Changing one example restored uniqueness. Draft review also replaced a Surrealism question and a Minotaur question already covered elsewhere.
- The full corpus has 4,200 unique IDs and normalized prompts, 1,400 per difficulty across 28 banks. The personal-only and shortage tests now use Global Sports. The empty Custom Mix adds Olympics. The upload helper still waits for the input to become enabled.
- Preliminary lint and type checking passed in 8.98 s and 6.64 s. Vitest passed 223/223 in 3.53 s. Chromium passed 80/81 in 14.3 minutes. An uppercase letter in the new cross-bank fixture ID caused one extra rejection. Changing it to `cross-global` restored the expected import counts without changing validation or assertions.
- On rerun, lint passed in 6.61 s, type checking in 4.07 s and Vitest 223/223 in 3.50 s. Chromium passed 81/81 in 14.4 minutes with CI mode, two workers and no retries or skips. Expert Mix took 4.8 minutes on both attempts. It drew 1,380 distinct questions over 46 games and 20 fresh questions plus ten repeats in game 47.
- The build exported 20 pages in 10.70 s. Static checks in 51.35 s matched all 4,200 records to source, found no benchmark markers and verified ten routes, 50 labels, 28 banks and seven Subject Tournaments. Two Rhetoric & Writing starts shared 11 pack resources. Cold home, warm home, Language setup, Settings and exact question-six resume took 159, 48, 215, 219 and 40 ms respectively in one local sample. Neither home load nor resume fetched a pack.
- Documentation and whitespace checks passed, including a separate UTF-8 and LF scan of 14 modified files and four untracked packs. A supplementary direct URL check encountered access restrictions, rate limits, DNS failures and a timeout. Editorial review used indexed source material as well as accessible pages. No claim of universal live link availability or specialist review is implied.

## M9.8 Arts & Culture

The second part of the combined local batch added 600 text-only questions. Each [ordinary pack](src/data/question-packs/native/README.md) has 50 Easy, 50 Medium and 50 Hard questions. Each checkpoint verified all IDs and normalized prompts and preserved the 3,600 M9.6 records.

| Bank | Corpus | Source URLs | Final typed aliases | Focused Vitest | Chromium replay |
|---|---:|---:|---:|---|---:|
| M9.8.1 Visual Arts | 4,350 | 94 | 259 | 167/167 in 2.74 s | 38.0 s |
| M9.8.2 Music | 4,500 | 80 | 265 | 172/172 in 2.95 s | 38.0 s |
| M9.8.3 Film & Theater | 4,650 | 75 | 317 | 177/177 in 3.26 s | 37.1 s |
| M9.8.4 Food & Traditions | 4,800 | 108 | 294 | 183/183 in 2.84 s | 36.4 s |

- Each replay passed one Chromium test. Food & Traditions initially passed 183/183 in 4.35 s and its replay in 37.5 s. A cross-language overlap with World Trivia prompted a replacement about Valencia's Fallas before the listed rerun.
- Editorial comparisons included shared answer forms and prompt vocabulary. Earlier drafts on casting, welding, Turkish coffee grounds, maize processing and food traditions overlapped Engineering or World Trivia. A final alias comparison found the same Great Zimbabwe masonry fact in History. The revised Visual Arts question asks about spatial layout. After that change the focused suite passed 183/183 in 3.04 s and both Visual Arts and Food & Traditions replays passed together in 39.9 s.
- Final answer checks across both milestones accepted 1,200 canonical answers and 2,179 aliases and rejected all 3,600 distractors. The collection contains 4,800 unique IDs and normalized prompts, 1,600 per difficulty. All 32 ordinary banks have 150 records. The eight populated Subject Tournaments draw from 600 records each.
- Final lint passed in 7.58 s, type checking in 6.66 s and Vitest 244/244 across ten files in 4.28 s.
- Two consecutive CI-mode Chromium runs passed 85/85 in 16.1 and 15.8 minutes with two workers, zero retries, no failures and no skips. Expert Mix took 5.5 minutes in each, up from 4.8 minutes at M9.7 with seven more games. The first 53 games used 1,590 distinct Hard questions. Game 54 drew ten unseen questions and twenty repeats and displayed the suggestion at repeat five.
- All four ordinary modes retained ten questions per difficulty and exhausted each bank in five games before game-six repeats. Tests covered all eight subject pools, Grand Tournament allocation, Science vs Humanities, empty Custom Mix, shortfalls, personal-only play, duplicate handling, imports, exports, full backups, saved sessions, encounters, transaction guards and all reset scopes. Concurrent native load requests shared a single pending result.
- The 20-page build took 9.17 s. Local export checks took 58.77 s. All 4,800 records matched source exactly and the benchmark marker scan was clear. The development server still logged a static-parameter diagnostic for the literal `/categories/[mainSlug]` path. All ten valid static routes returned 200 with all 50 expected labels. All 32 banks and eight Subject Tournaments started.
- Two Food & Traditions starts shared 14 pack resources. The first and second start took 360 and 19 ms in one local Chromium sample. Cold and warm home took 284 and 63 ms, Arts setup 327 ms, Language setup 220 ms, Settings 217 ms and exact question-six restore 54 ms. Neither home load nor restore requested a pack. These individual measurements cannot establish a performance trend.
- The 24 accepted JSON files matched Git in content and provenance. A raw byte comparison initially failed on checkout line endings. Existing CRLF in Chemistry and Physics and mixed endings in Pop Culture & Media account for the differences. Those files were untouched. Documentation validation covered 11 required paths and links in 12 Markdown files. In addition to `git diff --check`, a non-staging scan covered all 14 modified files and eight new packs for strict UTF-8, Unicode preservation, no BOM, LF only, no trailing whitespace and exactly one final newline.
- The owner accepted M9.7 and M9.8 after hosted run #31 passed. Independent specialist fact-checking, player difficulty calibration, M9.10 full authored corpus audit and benchmarking, M10 physical Poco X6 performance and animation testing, and M11 compressed production delivery are outstanding.

## M9.9 Sports & Games

[Hosted run #31](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52616236155) passed on the accepted M9.7–M9.8 commit `9f9cf9e23e72f216dfdb2040cae0496de06a7f16`. M9.9 adds 600 original questions in four sequential checkpoints. Each bank has 50 Easy, 50 Medium and 50 Hard records. See the [native pack inventory](src/data/question-packs/native/README.md) for the five topic groups per bank.

| Bank | Corpus | Final source URLs | Final typed aliases | Focused Vitest | Chromium replay |
|---|---:|---:|---:|---|---:|
| M9.9.1 Global Sports | 4,950 | 63 | 253 | 188/188 in 3.14 s | 38.0 s |
| M9.9.2 Olympics | 5,100 | 55 | 236 | 193/193 in 3.35 s | 36.6 s |
| M9.9.3 Board & Card Games | 5,250 | 40 | 248 | 198/198 in 3.07 s | 37.1 s |
| M9.9.4 Esports & Video Games | 5,400 | 41 | 263 | 204/204 in 4.38 s | 37.5 s |

- Each checkpoint checked cumulative IDs and normalized prompts, compared the 4,800 accepted records with Git, validated difficulty counts and exercised the actual answer evaluator. Each Chromium replay started with fresh history and reached the fifth-repeat suggestion in game six.
- Review distinguished indoor and beach volleyball block contacts, Olympic and Paralympic results, different draughts capture rules and edition-specific tournament formats. Arithmetic checks included rugby scores, relay distances, domino combinations, bridge scoring, cribbage subsets, decision trees and elimination brackets.
- Draft checks caught a case-equivalent alias in the tabletop bank. A second question on the first Philippine Olympic medal and an existing Computing fact about software defects were replaced. A final alias pass corrected the bridge call “no bid” to belong to Pass. Across the additions the evaluator accepted 600 canonical answers and 1,000 aliases, rejected all 1,800 distractors and checked all 2,400 displayed choices in reverse order.
- Browser tests that need missing coverage now use a page-scoped fixture. The production corpus has no empty banks. A preliminary five-test run passed in 35.7 s. After all four banks were present, eight focused checks passed in 46.6 s, including a partially populated subject and personal-only gameplay. The upload helper still waits for an enabled input.
- Preliminary lint, typecheck and 265 Vitest tests passed in 6.73 s, 6.40 s and 3.86 s respectively. The initial Chromium attempt was stopped after about 3 min 13 s with 32 tests passed and no observed failures when a link probe identified 11 missing pages, two certificate errors, a DNS error and a timeout. The remaining tests were uncompleted. References were updated, a nine-ball question was narrowed to the cited reporting and final checks restarted.
- The final 199 reference URLs returned 176 HTTP 200 responses and 23 HTTP 403 responses to a local automated request. Editorial review used accessible source pages and indexed material. Reachability alone does not verify a claim. The restricted references still need external verification.
- Final lint and typecheck passed in 15.53 s and 5.77 s. Vitest passed 265/265 in ten files in 6.13 s. Two consecutive CI-mode Chromium runs passed 89/89 in 18.8 and 17.9 minutes with two workers, no retries, failures or skips. Expert Mix took 6.3 and 6.4 minutes, exhausting all 1,800 hard records across 60 games and repeating 30 in game 61. The fifth repeat triggered the suggestion. Monitor the hosted 30-minute job limit, which also covers setup and build. CI configuration and gameplay timers are unchanged.
- The 20-page static build took 10.65 s. Local export checks took 76.06 s. All 5,400 exported questions matched source records exactly. No benchmark markers were found. All ten valid category routes returned HTTP 200 with the expected 50 labels. All 36 ordinary banks, nine Subject Tournaments and five Grand Tournament variants started. The development server still logged the missing parameter warning for the literal `/categories/[mainSlug]` path.
- Local Chromium readiness on the uncompressed export measured 127/50 ms on cold/warm home, 238 ms for Sports & Games and 241 ms for Settings. The two game starts took 344.3 and 12.5 ms and shared 18 pack resources. Neither home load nor the 43 ms restoration of the exact sixth Esports & Video Games question requested packs. Unit checks confirmed concurrent requests share a promise.
- Documentation validation checked 11 paths and links in 12 Markdown files. The non-staging whitespace scan covered 14 modified files and five new files. An initial PowerShell pipe altered accented check strings. Explicit UTF-8 input confirmed the stored diacritics were intact. The export check was rerun with the output filter waiting for Node to exit after an early pipe closure.
- The owner accepted M9.9. [Hosted run #33](https://github.com/hectordoesgorug/Mind-Olympiad/actions/runs/52658576642) passed on `3df873d` in 15:07, within the 30-minute job limit.

## Still not implemented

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

## M9.10 Final native corpus audit

All 36 banks and 5,400 exported records matched the accepted source. Local lint, typecheck, 265 Vitest tests, two 89-test Chromium runs, the 20-page export and documentation checks passed. See the [measurements and source findings](docs/M9.10.md).

The [physical follow-up](docs/M9.10.md#physical-gameplay-follow-up) records first-use pauses and timer observations. Independent specialist review, remaining reference checks, player difficulty calibration and M11 compressed production delivery checks remain open.
