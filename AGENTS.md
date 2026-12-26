# AGENTS.md

## Engineering priorities

Prioritize correctness, reliability, maintainability, simplicity, performance, and usability, in that order. Prefer straightforward implementations and preserve existing user changes.

## Repository workflow

- Inspect the current branch, working tree, and relevant source before changing files.
- Follow the existing architecture and make focused changes.
- Do not commit, push, merge, rebase, reset, or discard changes without explicit authorization.
- Never silently overwrite or discard user data. Get explicit authorization for destructive data operations.
- Keep documentation aligned with implemented behavior and verified commands. Label plans and unimplemented requirements clearly.

## Quality checks

Use the project commands in [Development](docs/DEVELOPMENT.md). Report actual results, including failed, skipped, or unavailable checks. Distinguish local checks from hosted CI and manual platform acceptance.

## Completion report

Summarize implementation, changed files, verification, limitations, current Git status, and a practical next step.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
