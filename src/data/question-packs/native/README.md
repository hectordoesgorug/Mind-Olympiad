# Native question packs

Version-controlled native question-pack JSON lives here. Native records are read-only at runtime and use stable `native:` question IDs.

| Pack | Bank | Easy | Medium | Hard |
|---|---|---:|---:|---:|
| `general-science-pilot.v1.json` | `sci-general` | 12 | 12 | 12 |
| `biology-pilot.v1.json` | `sci-biology` | 12 | 12 | 12 |
| `chemistry.v1.json` | `sci-chemistry` | 12 | 12 | 12 |
| `physics.v1.json` | `sci-physics` | 12 | 12 | 12 |
| `ancient-prehistory-pilot.v1.json` | `hist-ancient` | 12 | 12 | 12 |

The 180-record corpus leaves 1,116 records for the complete 1,296-question target. Per-record explanations cite reviewed sources, including OpenStax, Biology LibreTexts and NHGRI's Talking Glossary of Genetic Terms. The native loader validates the full collection for ID collisions across packs.

Native provenance identifies AI authorship and editorial/source review. Independent subject-matter fact-checking remains outstanding. The other 31 ordinary banks have no native records.

## Science expansion (M9.1)

The two new packs contain original wording, four-choice questions, typed-answer aliases, explanations and per-record links to OpenStax's [Chemistry 2e](https://openstax.org/books/chemistry-2e/pages/1-introduction), [Organic Chemistry](https://openstax.org/books/organic-chemistry/pages/2-11-acids-and-bases-the-lewis-definition), and [University Physics](https://openstax.org/books/university-physics-volume-1/pages/1-introduction) textbook series. The editorial audit reviewed 44 distinct source URLs, recalculated 39 numerical or quantitative relationships, checked every answer and distractor, and reviewed difficulty, notation, aliases, and overlap with the existing Science records. All 180 IDs and normalized prompts are unique. The original pilot files retain their prior content and IDs.

| Chemistry topic coverage | Questions |
|---|---:|
| Atomic structure and periodic properties | 4 |
| Bonding and molecular structure | 4 |
| Reactions and stoichiometry | 6 |
| Acids, bases and solutions | 8 |
| Thermochemistry and equilibrium | 6 |
| Organic compound classes | 2 |
| Electrochemistry and kinetics | 6 |

Organic and inorganic examples also occur in the bonding, reactions and acid–base questions.

| Physics topic coverage | Questions |
|---|---:|
| Mechanics and motion | 5 |
| Forces, energy and momentum | 5 |
| Waves, oscillations and acoustics | 8 |
| Electricity and magnetism | 7 |
| Thermodynamics | 3 |
| Optics | 4 |
| Modern physics | 4 |

Difficulty labels reflect editorial judgments about the knowledge and calculation demands of each question. Timed difficulty has not been calibrated with a sample of players.

Synthetic test fixtures live under `src/lib/questions/fixtures/` and must not be copied into this production-data directory.
