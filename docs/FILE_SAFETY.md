# File Safety and Recovery

## Current behavior

The browser stores player profiles, sessions, question encounters, personal questions and app metadata in `mind-olympiad` IndexedDB schema version 1. The appearance preference uses `mind-olympiad-appearance` in localStorage. Build output is `out/`; local dependencies and generated build/test outputs are ignored by Git.

## Local data recovery

Initialization creates the schema for a new database without overwriting records. Unrecognized records, blocked opening, unavailable storage and transaction failures are surfaced in the interface. The app preserves the last committed state and offers refresh without silently clearing the database or using a volatile gameplay fallback. Answer/timeout changes to sessions and encounters are atomic, and the metadata revision prevents stale tabs from overwriting newer data.

Sessions retain snapshots independently of question-bank changes. Browser-local timestamps govern timed recovery: one expired active question receives a timeout, and gameplay waits for manual advancement. History remains stored even when only the most recent 50 entries are displayed. Browser storage is tied to the origin and can be removed by browser-data deletion, eviction, or the end of private browsing. There are no backend calls carrying player data.

Manual JSON backup, restore and scoped reset are available in Settings. A version-1 backup is validated completely before confirmation, including duplicate keys, snapshots, answer mappings, current-session references, last setup, profile, appearance and personal records. Valid personal records that overlap bundled native prompts are retained during restore and excluded dynamically from new gameplay. Restore replaces all five IndexedDB stores atomically and checks the local revision before writing. The backed-up file has no authoritative revision. Export reads a consistent snapshot and retains all history, including entries beyond 50, and every valid stored personal question.

Before confirming restore, the player can export their current backup. Backups and personal exports contain readable questions and answers; keep them private. File reading is local UTF-8 JSON. Pack files are limited to 16 MiB and backups to 128 MiB, including exports. Oversized or invalid files are rejected without truncation. Very large accumulated histories may exceed the backup limit and cannot be exported by this version. No cloud synchronization is planned.

Restore and Reset All Data apply the validated appearance preference after the IndexedDB transaction using `mind-olympiad-appearance`. Since localStorage and IndexedDB cannot commit atomically, an appearance failure leaves the database change intact, reports the partial result, and offers retry. Unrelated localStorage keys remain untouched.

Reset Progress removes encounter history, in-progress sessions and current/last setup; completed final feedback becomes a completed result. Completed and abandoned history, profile, personal questions and appearance are preserved. Reset Personal Bank removes personal questions while preserving all saved snapshots, encounters, profile and appearance. Reset All Data clears all player records and returns to Champion and System; the database schema and bundled native corpus remain intact. Every reset requires explicit confirmation and a revision-checked transaction.

## Question-bank boundaries

Bundled native packs are read-only at runtime and use the `native:` ID namespace. Personal imports use `personal:` IDs and never overwrite native or existing personal records. Treat imported JSON as untrusted: check the supported pack version, category references, field limits, choices/answer mapping, provenance/date metadata, IDs, and normalized prompt duplicates before accepting records. Import validation does not establish factual accuracy. Keep question text and answer keys out of count-only import summaries.

Exact prompt duplicates within a collection or in new imports to the same ordinary bank are rejected. Exact matches in different banks are reported for review. If a newer native corpus overlaps previously valid personal questions, their original records and IDs remain saved and native records take precedence in new games. Personal exports include excluded records; ordinary pack reimport still applies current duplicate checks. Full backups support exact recovery of the excluded records. Personal bank reset preserves native content and saved snapshots. Stable namespaced IDs remain usable by saved session history after personal-bank changes. Imported questions may be structurally valid but factually incorrect. A guided prompt requests a downloadable file without displaying answers, but external assistants may ignore that request.
