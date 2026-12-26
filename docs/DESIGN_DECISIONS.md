# Design Decisions

This document records approved product requirements. Items described as future behavior are not implemented in the current foundation.

## Product identity and presentation

- Product name: Mind Olympiad.
- Visible wordmark: OLYMPIAD. Subtitle: Trivia Championship.
- Classical visual identity using indigo, gold, parchment, and ivory.
- Cinzel display and Inter body typography; use local/system fallbacks so the app does not require a remote font service.
- Light, Dark, and System appearance options are required in a later interface milestone.
- Interfaces should be responsive and accessible.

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

## Question and session requirements

- The future initial corpus target is 1,296 independently authored English questions: 12 per difficulty in each of 36 ordinary banks.
- Validate accuracy, difficulty, accepted answer aliases, choices, and duplication. Do not generate questions at runtime.
- Select unseen questions first, then least frequently seen, then least recently seen. Do not repeat a question in a game. Refuse to start when the required quota cannot be met.
- Persist profile/preferences, sessions/history, and question encounters in IndexedDB when persistence is implemented. No cloud synchronization.
- Resume the latest unfinished game and persist after each answer. Timed deadlines continue across reloads/background tabs; abandoned and completed games are distinguishable.
- Prevent duplicate submissions. Show immediate feedback and require manual progression. Typed answers use exact normalized matching and accepted aliases while preserving meaningful mathematical symbols.
- Future Settings must provide manual JSON backup/restore, scoped progress reset, and confirmed full-data reset.

