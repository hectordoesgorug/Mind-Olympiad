# Roadmap

## M1 — Foundation (complete)

Set up the static-export-compatible application, quality checks, and approved product documentation. The application includes a minimal identity page. Hosted CI run `51964429493` passed on the M1 baseline commit.

## M2 — Category catalog and question-bank architecture (implemented for review)

The typed category catalog, native/personal question record and pack contracts, pure validation and combination functions, coverage reports, native corpus directory, and isolated synthetic fixtures are implemented. No production question corpus, persistence, import UI, or gameplay is included.

## M3 — Core game engine

Implement pure game composition, selection, scoring, typed-answer grading, timeouts, and session transitions against validated synthetic data. Preserve the approved unseen-first selection rule and ensure started sessions keep stable question references. Question selection and the five-repeat expansion suggestion are not part of M2.

## Later milestones

- Game rules, question selection, modes, tournaments, scoring, and typed-answer matching.
- Responsive application screens and appearance settings.
- IndexedDB persistence, history, backup/restore, and scoped reset.
- Independently authored and validated question corpus.
- External-AI-assisted question-pack prompt and personal import/export workflow, only through the approved spoiler-reduction requirements.

Each milestone should be scoped and verified before its behavior is described as implemented. No backend, account service, external AI, analytics, ads, or hosting is part of the approved foundation.
