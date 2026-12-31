# Mind Olympiad

Mind Olympiad is a free, account-free, single-player educational trivia web application built with Next.js static export. The 5,400 native questions cover all 36 ordinary banks in nine subjects. Each bank has 50 Easy, 50 Medium and 50 Hard questions. Players can choose an ordinary game, one of nine Subject Tournaments or one of five Grand Tournament variants. Profiles, sessions, question encounters, and personal questions are stored locally in IndexedDB, including saved results and resumable games. By default, feedback stays on screen for three seconds. Pause to review an answer or choose Manual advancement in Settings. Consecutive correct answers build a session streak, with brief messages at milestones and no score bonus. Results show a derived award, weighted mastery and game statistics, with a brief celebration after a newly completed game. The lobby and gameplay use original local artwork. Settings also supports local question-pack import/export, guided external prompt generation, full backup and restoration, and scoped resets.

The [M9.10 audit](docs/M9.10.md) covers the complete authored corpus. M9 closed with conditional performance acceptance after owner approval and hosted CI #34 passed. Poco X6 testing identified a layout jump during saves. M10.0F corrected it and passed the touchscreen retest. Specialist corpus review, outstanding reference checks, player calibration, and M11 production-host delivery checks remain open. Local validation status is tracked in [Progress](PROGRESS.md).

## Requirements

- Node.js 22.12 or later (Node.js 26 is used for the initial verification)
- npm

## Development

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. See [Development](docs/DEVELOPMENT.md) for validation commands and [Architecture](docs/ARCHITECTURE.md) for application boundaries.

## Product direction

The approved product requirements and exact category taxonomy are recorded in [Design Decisions](docs/DESIGN_DECISIONS.md). Planned milestones and current status are in [Roadmap](docs/ROADMAP.md) and [Progress](PROGRESS.md).

## Privacy and security

The app has no account system, backend, analytics, or ads. Player data stays in the browser's `mind-olympiad` IndexedDB database (schema version 1). Appearance and advancement use separate localStorage keys. Backups include appearance and leave the local advancement setting unchanged. Data can be lost through browser-data deletion, eviction, private-session termination, or changing origin. Version-1 JSON backups contain readable questions and answers and can restore compatible local data. Question generation is an external, manually copied prompt workflow. See [Security](SECURITY.md) and [File Safety](docs/FILE_SAFETY.md).

## License

This project is available under the MIT License. See [LICENSE](LICENSE).
