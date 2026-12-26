# File Safety and Recovery

## Current behavior

The current foundation does not persist player data or write application files in the browser. Its generated build output is `out/`; local dependencies and generated build/test outputs are ignored by Git.

## Future local data

When IndexedDB is introduced, preserve existing records during schema upgrades and handle interrupted or failed writes visibly. Do not silently clear, overwrite, or partially restore user data. Validate imports before applying them and make reset scope explicit. A confirmed full-data reset must state exactly what will be removed.

Manual JSON backup and restore are approved future requirements. Define a versioned format, validate the complete payload before import, and leave current data intact if validation or restoration fails. No cloud synchronization is planned.

## Question-bank boundaries

Bundled native packs are read-only at runtime and use the `native:` ID namespace. Personal imports use `personal:` IDs and never overwrite native or existing personal records. Treat imported JSON as untrusted: check the supported pack version, category references, field limits, choices/answer mapping, provenance/date metadata, IDs, and normalized prompt duplicates before accepting records. Import validation does not establish factual accuracy. Keep question text and answer keys out of count-only import summaries.

Exact prompt duplicates in the same ordinary bank are rejected. Exact matches in different banks are reported for review rather than silently deleting an existing record. Personal bank reset must preserve native content and completed game history. Stable namespaced IDs must remain usable by future session history after personal-bank changes.
