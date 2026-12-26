# Mind Olympiad

Mind Olympiad is planned as a free, account-free, single-player educational trivia web application. The current foundation is a minimal static-export-compatible Next.js app that displays the approved application identity; gameplay and persistence are not implemented.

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

The current app has no account system, backend, analytics, ads, or persistence. See [Security](SECURITY.md) and [File Safety](docs/FILE_SAFETY.md) for the project’s reporting and future data-protection rules.

## License

This project is available under the MIT License. See [LICENSE](LICENSE).
