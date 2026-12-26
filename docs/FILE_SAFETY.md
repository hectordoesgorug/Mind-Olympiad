# File Safety and Recovery

## Current behavior

The current foundation does not persist player data or write application files in the browser. Its generated build output is `out/`; local dependencies and generated build/test outputs are ignored by Git.

## Future local data

When IndexedDB is introduced, preserve existing records during schema upgrades and handle interrupted or failed writes visibly. Do not silently clear, overwrite, or partially restore user data. Validate imports before applying them and make reset scope explicit. A confirmed full-data reset must state exactly what will be removed.

Manual JSON backup and restore are approved future requirements. Define a versioned format, validate the complete payload before import, and leave current data intact if validation or restoration fails. No cloud synchronization is planned.

