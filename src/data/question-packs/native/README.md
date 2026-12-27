# Native question packs

Version-controlled native question-pack JSON lives here. Native records are read-only at runtime and use stable `native:` question IDs.

| Pack | Bank | Easy | Medium | Hard |
|---|---|---:|---:|---:|
| `general-science-pilot.v1.json` | `sci-general` | 12 | 12 | 12 |
| `biology-pilot.v1.json` | `sci-biology` | 12 | 12 | 12 |
| `ancient-prehistory-pilot.v1.json` | `hist-ancient` | 12 | 12 | 12 |

The 108-record pilot leaves 1,188 records for the complete 1,296-question target. Per-record explanations cite reviewed sources, including OpenStax, Biology LibreTexts and NHGRI's Talking Glossary of Genetic Terms. The native loader validates the full collection for ID collisions across packs.

The pilot's provenance identifies its authoring and source review as editorially reviewed. Independent subject-matter fact-checking remains outstanding. No other ordinary bank has production records.

Synthetic test fixtures live under `src/lib/questions/fixtures/` and must not be copied into this production-data directory.
