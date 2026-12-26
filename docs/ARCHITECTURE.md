# Architecture

## Current foundation

Mind Olympiad uses Next.js App Router with React and strict TypeScript. `src/app` contains route and global presentation code; `src/lib` contains small shared application values. Tailwind CSS is available through the PostCSS plugin. The application exports static files to `out/` and has no runtime backend.

The home page only presents the project name, visible wordmark, and subtitle. It does not implement game behavior.

## Approved boundaries

- Processing is browser-local; no runtime backend, remote database, authentication, external AI service, analytics, advertisements, or Lovable dependency.
- Static export is a compatibility requirement.
- Future game logic, question data, presentation, and local persistence should remain separated at a proportionate scale.
- IndexedDB and backup/restore are future requirements, not current behavior.

## Planned application areas

The future implementation may add route components under `src/app`, pure game rules under `src/lib`, authored question data in a dedicated data directory, and IndexedDB access in a persistence area. Add these only when their milestone is authorized and specified. No schema, migration, or repository API exists yet.

