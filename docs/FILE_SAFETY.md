# File Safety and Recovery

## Current behavior

The browser stores player profiles, sessions, question encounters, personal questions and app metadata in `mind-olympiad` IndexedDB schema version 1. The appearance preference uses `mind-olympiad-appearance` in localStorage. Build output is `out/`; local dependencies and generated build/test outputs are ignored by Git.

## Local data recovery

Initialization creates the schema for a new database without overwriting records. Unrecognized records, blocked opening, unavailable storage and transaction failures are surfaced in the interface. The app preserves the last committed state and offers refresh without silently clearing the database or using a volatile gameplay fallback. Answer/timeout changes to sessions and encounters are atomic, and the metadata revision prevents stale tabs from overwriting newer data.

Sessions retain snapshots independently of question-bank changes. Browser-local timestamps govern timed recovery: one expired active question receives a timeout, and gameplay waits for manual advancement. History remains stored even when only the most recent 50 entries are displayed. Browser storage is tied to the origin and can be removed by browser-data deletion, eviction, or the end of private browsing. There are no backend calls carrying player data.

Manual JSON backup and restore and scoped reset are approved future requirements. A versioned format must validate the complete payload before import and leave current data intact if validation or restoration fails. Confirmed reset must state exactly what will be removed. No cloud synchronization is planned.

## Question-bank boundaries

Bundled native packs are read-only at runtime and use the `native:` ID namespace. Personal imports use `personal:` IDs and never overwrite native or existing personal records. Treat imported JSON as untrusted: check the supported pack version, category references, field limits, choices/answer mapping, provenance/date metadata, IDs, and normalized prompt duplicates before accepting records. Import validation does not establish factual accuracy. Keep question text and answer keys out of count-only import summaries.

Exact prompt duplicates in the same ordinary bank are rejected. Exact matches in different banks are reported for review rather than silently deleting an existing record. Personal bank reset must preserve native content and completed game history. Stable namespaced IDs must remain usable by future session history after personal-bank changes.
