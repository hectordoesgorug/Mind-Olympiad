# Native question packs

Version-controlled native question-pack JSON lives here. Native records are read-only at runtime and use stable `native:` question IDs.

| Pack | Bank | Easy | Medium | Hard |
|---|---|---:|---:|---:|
| `general-science-pilot.v1.json` | `sci-general` | 50 | 50 | 50 |
| `biology-pilot.v1.json` | `sci-biology` | 50 | 50 | 50 |
| `chemistry.v1.json` | `sci-chemistry` | 50 | 50 | 50 |
| `physics.v1.json` | `sci-physics` | 50 | 50 | 50 |
| `ancient-prehistory-pilot.v1.json` | `hist-ancient` | 50 | 50 | 50 |
| `medieval-early-modern.v1.json` | `hist-medieval` | 50 | 50 | 50 |
| `modern-world.v1.json` | `hist-modern` | 50 | 50 | 50 |
| `philippine-asian-history.v1.json` | `hist-ph-asian` | 50 | 50 | 50 |
| `logic-critical-thinking.v1.json` | `phi-logic` | 50 | 50 | 50 |
| `ethics-political-philosophy.v1.json` | `phi-ethics` | 50 | 50 | 50 |
| `sociology-anthropology.v1.json` | `phi-socio` | 50 | 50 | 50 |
| `psychology-culture.v1.json` | `phi-psych` | 50 | 50 | 50 |
| `world-trivia.v1.json` | `gk-trivia` | 50 | 50 | 50 |
| `geography-places.v1.json` | `gk-geo` | 50 | 50 | 50 |
| `arts-literature.v1.json` | `gk-arts-lit` | 50 | 50 | 50 |
| `pop-culture-media.v1.json` | `gk-pop` | 50 | 50 | 50 |
| `arithmetic-algebra.v1.json` | `math-arith` | 50 | 50 | 50 |
| `geometry.v1.json` | `math-geo` | 50 | 50 | 50 |
| `statistics-probability.v1.json` | `math-stats` | 50 | 50 | 50 |
| `problem-solving.v1.json` | `math-problem` | 50 | 50 | 50 |
| `computing.v1.json` | `tech-computing` | 50 | 50 | 50 |
| `internet-cybersecurity.v1.json` | `tech-internet` | 50 | 50 | 50 |
| `engineering.v1.json` | `tech-engineering` | 50 | 50 | 50 |
| `space-emerging-tech.v1.json` | `tech-space` | 50 | 50 | 50 |
| `english-usage.v1.json` | `lang-english` | 50 | 50 | 50 |
| `world-literature.v1.json` | `lang-worldlit` | 50 | 50 | 50 |
| `mythology.v1.json` | `lang-myth` | 50 | 50 | 50 |
| `rhetoric-writing.v1.json` | `lang-rhetoric` | 50 | 50 | 50 |
| `visual-arts.v1.json` | `art-visual` | 50 | 50 | 50 |
| `music.v1.json` | `art-music` | 50 | 50 | 50 |
| `film-theater.v1.json` | `art-film` | 50 | 50 | 50 |
| `food-traditions.v1.json` | `art-food` | 50 | 50 | 50 |
| `global-sports.v1.json` | `sport-global` | 50 | 50 | 50 |
| `olympics.v1.json` | `sport-olympics` | 50 | 50 | 50 |
| `board-card-games.v1.json` | `sport-board` | 50 | 50 | 50 |
| `esports-video-games.v1.json` | `sport-esports` | 50 | 50 | 50 |

The 36 banks contain 5,400 questions, with 1,800 per difficulty. Each of the nine subjects contributes 600 questions. All ordinary banks meet the native target.

The [M9.10 audit](../../../../docs/M9.10.md) found 5,400 unique IDs and normalized prompts. It lists suspected conceptual overlap, cueing and broken references for review. Source accessibility and evaluator consistency cannot establish factual accuracy. Independent specialist review, remaining reference verification and player calibration are outstanding.

## Sports & Games expansion (M9.9)

Each topic group contains 30 records, ten per difficulty. Within each bank the groups occupy successive blocks of ten in the Easy (001–050), Medium (051–100) and Hard (101–150) ranges.

| Bank and ID prefix | First group | Second group | Third group | Fourth group | Fifth group |
|---|---|---|---|---|---|
| Global Sports (`gsp`) | Football, court sports and scoring | Bat-and-ball games, rugby and regional team sports | Athletics and combined events | Racket and aquatic sports | Combat, precision, cycling, motorsport, endurance and sporting achievements |
| Olympics (`oly`) | Ancient history, revival and symbols | Summer editions, hosts and milestones | Winter editions and formats | Paralympic and Youth Olympic history and disciplines | Athlete achievements, including Philippine and Southeast Asian results |
| Board & Card Games (`brd`) | Chess and draughts | Go, backgammon, morris and xiangqi | Philippine and regional games, dominoes | Bridge, card terminology and scoring | Modern tabletop mechanics and strategic decisions |
| Esports & Video Games (`esp`) | History, platforms and controllers | Genres and game mechanics | Team strategy, terminology and tournament formats | Competition history and regional achievements | Accessibility, development and interactive storytelling |

OpenAI Codex authored and editorially reviewed the 600 records. Explanations link to 199 distinct source URLs across the four packs, including governing bodies, Olympic and Paralympic archives, museums, publishers, tournament reports and technical documentation. Ruleset and edition qualifiers distinguish variants such as English and international draughts. All content is text-only. Independent specialist review, outstanding external reference checks and timed difficulty calibration with players remain open.

## Arts & Culture expansion (M9.8)

Each group below contains 30 questions, with ten at each difficulty. Within the Easy (001–050), Medium (051–100) and Hard (101–150) ranges, consecutive blocks of ten follow the column order.

| Bank and ID prefix | First group | Second group | Third group | Fourth group | Fifth group |
|---|---|---|---|---|---|
| Visual Arts (`vis`) | Color, composition and spatial illusion | Drawing, paint, sculpture, installation and conservation | Printmaking and photography | Architecture, design and analysis | Philippine and international traditions and movements |
| Music (`mus`) | Notation, rhythm and meter | Pitch, scales, intervals, chords and harmony | Instruments, tuning and acoustics | Expression, texture, form and history | Philippine and international traditions and genres |
| Film & Theater (`flm`) | Framing, optics, movement and lighting | Editing, continuity and sound | Production, screenwriting, genre and film history | Staging, rehearsal and technical work | Philippine cinema and theater, performance traditions and acting |
| Food & Traditions (`foo`) | Cooking techniques and sauces | Baking, ingredients, fermentation and preservation | Regional dishes and shared meals | Festivals, hospitality and ceremonies | Clothing, weaving and crafts |

- Visual Arts asks how objects are made, composed and interpreted. Museum collections and Smarthistory support examples from the Philippine National Museum, Borobudur, Great Zimbabwe, Benin, China, India, Japan and the Andes. General artwork identification stays in General Knowledge.
- Music uses written terminology, intervals and isolated theoretical examples. Open Music Theory, orchestra resources and acoustics references support the theory questions. British and American note values, local instrument names and tuning assumptions are explicit. Examples include kulintang, gangsa, kundiman, gamelan, Lao khaen and Korean pansori. The focus is musical practice and structure, distinct from entertainment trivia.
- Film & Theater asks about performance and production, including how scenes are shot, edited or staged. Examples range from bodabil and Philippine film restoration to wayang, Kabuki, Kutiyattam, Cinema Novo and Senegalese cinema. Film archives, industry role guides, technical theater glossaries and UNESCO support the questions. Literary text analysis and general persuasion remain in their respective Language banks.
- Food & Traditions uses culinary teaching resources, Philippine institutions and UNESCO descriptions. Questions identify documented versions of dishes, festivals and craft processes, including Boholano salt making, Subanen thanksgiving, Ghanaian kente, Samoan mats and Mexican and Spanish ceramics. Regional practices do not define every member of a society. Social theory and myth narratives remain in separate banks. No recipe or medical advice is required.
- All four banks work through text alone. Examples contain no film dialogue, song lyrics, reproduced melodies or media dependencies. The source link and AI review fields on each record support further fact-checking.

## Language & Literature expansion (M9.7)

Each column represents 30 questions, ten per difficulty. Within each bank the suffixes 001–050, 051–100 and 101–150 mark Easy, Medium and Hard. Each range follows the column order in blocks of ten.

| Bank and ID prefix | First group | Second group | Third group | Fourth group | Fifth group |
|---|---|---|---|---|---|
| English Usage (`enu`) | Word classes, modifiers and syntax | Agreement, voice, tense and modality | Punctuation, articles and inversion | Spelling, morphology and word senses | Idioms, multi-word verbs, register and reference |
| World Literature (`lit`) | Verse forms, meter and movements | Philippine and other Asian writing | Epics, drama, essays and narrative frames | Modern and contemporary fiction and literary achievements | Narrative technique and criticism |
| Mythology (`myt`) | Greek and Roman sources | Norse and other European traditions and comparative concepts | Egyptian, Mesopotamian and sub-Saharan African accounts | South and East Asian traditions | Philippine, Khmer, Oceanian, Indigenous American and African narratives |
| Rhetoric & Writing (`rhe`) | Appeals, audiences and classical rhetoric | Figures in original examples | Modes, organization and cohesion | Revision, style and argument structure | Attribution, synthesis and citation |

- Usage checks grammatical function in context. Cambridge English Grammar Today and Purdue OWL inform examples. Regional spellings such as colour/color and travelling/traveling share an answer. Register depends on the situation.
- Literature examines form, narration and identifiable events in works. The NCCA and UNESCO document Tagalog verse, Cebuano short fiction, Ilocano epic, Ifugao chants and Maranao narrative. Other examples range from Japanese court writing and Indonesian fiction to Nigerian, Egyptian, Caribbean and Latin American writing. The Poetry Foundation, primary texts, publishers and prize archives support questions on form and context. Questions avoid ranking works or requiring agreement with a personal interpretation.
- Mythology identifies traditions and versions where accounts differ. The first group accounts for 30 of 150 records. Eddic texts, classical translations, museum accounts, Te Ara and Philippine folk narratives collected by Mabel Cook Cole inform the questions. Historical collections describe particular tellings. They cannot establish uniform beliefs or historical events.
- Writing tests a stated communicative goal, choice of structure or use of evidence. Grammar stays in Usage, formal validity in Logic and literary analysis in World Literature. Examples use original wording. Style-specific questions identify APA 7, MLA 9 or Chicago 17.
- The existing typed evaluator uses explicit alternatives for names, translated titles and diacritics, including Crisóstomo/Crisostomo Ibarra, El Filibusterismo/The Reign of Greed and Māui/Maui. Each explanation cites a source. AI editorial review does not replace independent review or player calibration.

## Technology expansion (M9.6)

Each bank contains five groups of 30 questions. Within each difficulty, consecutive blocks of ten follow the column order below. The stable IDs run from 001–050 for Easy, 051–100 for Medium and 101–150 for Hard.

| Bank and ID prefix | First group | Second group | Third group | Fourth group | Fifth group |
|---|---|---|---|---|---|
| Computing (`cmp`) | Hardware, architecture and representation | Systems, files, virtualization and cloud | Programming and language semantics | Structures, algorithms and computability | Databases, software engineering and computing history |
| Internet & Cybersecurity (`net`) | Networks, addressing and routing | DNS, web standards and mail | Identity and access control | Cryptography, privacy and browser protections | Threat recognition, defense and recovery |
| Engineering (`eng`) | Electronics, power and machines | Mechanical and civil systems | Materials and manufacturing | Fluids, thermal and process systems | Control, instrumentation, quality, reliability and sustainable design |
| Space & Emerging Tech (`spc`) | Vehicles, propulsion and orbits | Mission milestones, sensing and navigation | Machine learning and evaluation | Robotics and quantum computing | Advanced materials, energy, biotechnology and communications |

OpenAI Codex authored and editorially reviewed the questions. Each explanation links to a technical reference for the concept, standard, mission or calculation. Review used official documentation, educational material and indexed source excerpts. Examples include OpenStax, Python and PostgreSQL documentation, RFCs, NIST, CISA, MDN, university engineering resources, NASA, ESA and the US Department of Energy. Numerical examples use original inputs. External references have not undergone a separate exhaustive link or specialist audit.

Computing emphasizes mechanisms and program behavior. Logic and argument evaluation remain in Philosophy & Society. Network protocols and defensive practices belong in Internet & Cybersecurity. That bank distinguishes encoding, hashing, signatures and encryption, and limits claims to what each control provides. Engineering applies mathematics and physical science to design decisions, equipment and operating assumptions. Space questions emphasize vehicles, missions and instruments. Biotechnology examples focus on tools and applications. Historical claims use dated events, protocol questions specify versions when relevant, and experimental demonstrations do not establish commercial readiness. AI questions avoid product rankings.

The numerical review checked 28 Computing, 13 Internet & Cybersecurity, 62 Engineering and 19 Space & Emerging Tech answers. This includes structured addressing and counting checks. HTTP status identifiers were checked as protocol definitions. Review covered binary and decimal units, signed values, operation counts, time and address ranges, circuit and process balances, tolerances, reliability, orbital geometry, communications and model metrics. Checks used independent arithmetic, unit conversions and language examples. Python 3 expressions appear as plain text. The existing typed evaluator uses normalized canonical answers and explicit aliases, including expansions and unit variants. The game executes no question code. Difficulty remains an editorial estimate pending player calibration.

## Mathematics expansion (M9.5)

Each bank has five groups of 30 questions. Each group contributes ten questions per difficulty, in the order below within each tier. IDs 001–050 are Easy, 051–100 Medium and 101–150 Hard.

| Bank and ID prefix | First group | Second group | Third group | Fourth group | Fifth group |
|---|---|---|---|---|---|
| Arithmetic & Algebra (`ari`) | Signed operations, fractions and percent | Ratios and number properties | Powers, radicals and logarithms | Expressions, equations, inequalities and systems | Functions, polynomials, rational expressions, sequences and limits |
| Geometry (`gem`) | Lines, angles and polygons | Triangles, quadrilaterals, congruence and similarity | Circles and trigonometry | Coordinates and transformations | Solids, area and volume |
| Statistics & Probability (`sta`) | Center, spread and frequency | Sampling, association and regression | Event and conditional probabilities | Counting and discrete distributions | Normal models and inference |
| Problem Solving (`prb`) | Motion, rates and work | Mixtures, scale and proportions | Patterns and number puzzles | Constraints and arrangements | Modeling and optimization |

OpenAI Codex authored and editorially reviewed the problems. The source link in each explanation supports the concept or strategy. References include indexed sections of OpenStax Prealgebra, Elementary Algebra, College Algebra, Precalculus, Calculus, Contemporary Mathematics and Introductory Statistics, plus geometry references such as MathWorld and Math Open Reference. These links do not attribute the original scenarios or their answers to the textbooks.

The numeric audit recalculated or checked 567 numerical responses (150, 145, 125 and 147 respectively), including direct counts and definitions. Separate calculations used substitutions, inverse operations, equivalent fractions, small enumerations and formula checks. The remaining 33 responses use names or classifications. Review included excluded inputs, extraneous roots, signs, units, exact values, rounding, boundary cases and answer choice equivalence. Geometry uses text alone. Probability items distinguish conditioning, independence and replacement where relevant. Problem Solving emphasizes choosing a model for a task. Algebra focuses on the operations themselves, statistics on outcomes and inference, and Logic & Critical Thinking on arguments.

Use the requested quantity and unit. For example, `3/8` and `0.375` are both listed for the half-of-three-quarters question. The existing evaluator compares normalized text against the canonical answer and explicit aliases. It does not evaluate arbitrary expressions. Plain text uses `^` or superscripts for powers, `√` for the principal square root and `abs` for absolute value. Difficulty reflects editorial estimates for timed play. Independent specialist review and player calibration remain outstanding.

## General Knowledge expansion (M9.4)

Each topic group represents 30 questions, ten per difficulty. IDs are stable with prefixes `wtr`, `geo`, `art`, and `pop`; records 001-050 are easy, 051-100 medium and 101-150 hard.

| World Trivia | Geography & Places | Arts & Literature | Pop Culture & Media |
|---|---|---|---|
| Institutions and global observances | Countries, capitals and cities | Authors and literary works | Cinema, television and awards |
| Flags and national symbols | Oceans, seas, rivers and lakes | Artists and major works | Popular music and recording history |
| Currency, measurement and conventions | Mountains, landforms and physical geography | Genres and movements | Comics and animation |
| Everyday inventions and discoveries | Islands, straits and geographical relationships | Architecture, sculpture and museums | Journalism and broadcasting |
| Landmarks, achievements and customs | Cartography, borders and landmarks | Literary and cultural awards and figures | Internet culture and digital media |

Each record contains original wording, four choices, accepted aliases, an explanation, a reference URL and AI authorship/editorial provenance. The four banks cite 57, 107, 149 and 88 distinct source URLs respectively. The first three used government and institutional geographic references, library/museum catalogs, and dated cultural prize archives; Pop Culture & Media uses dated award records from the Academy, Television Academy and Recording Academy, the Library of Congress, VIZ and DC, NCCA, and media organizations’ own historical or editorial resources. Indexed excerpts were used where direct access was unavailable. No copyrighted lyrics, dialogue, or passages are reproduced.

Numerical geographic and convention questions use explicit units; dated awards and historical milestones avoid changing rankings. World Trivia stays at general-knowledge level rather than rehearsing subject-specialist definitions. Arts & Literature covers introductory works, movements and figures; deeper literary analysis, mythology and rhetoric are reserved for Language & Literature. Film analysis, advanced music theory and visual-art techniques belong in Arts & Culture; gaming mechanics belong in Sports & Games. Pop Culture & Media covers recognizable works, credits, dated milestones and media literacy rather than those specialist topics. Independent factual specialist review and timed difficulty calibration with players remain pending.

## Philosophy & Society expansion (M9.3)

Each cell below accounts for 30 questions, ten per difficulty. Questions are counted once under the primary topic. For each ID prefix (`log`, `eth`, `soc`, `psy`), records 001–050 are easy, 051–100 medium and 101–150 hard. Each difficulty follows the five rows in order.

| Logic & Critical Thinking | Ethics & Political Philosophy | Sociology & Anthropology | Psychology & Culture |
|---|---|---|---|
| Arguments, deductive validity, induction and abduction | Moral language, knowledge, luck and dilemmas | Social theory, institutions and socialization | Schools of psychology and research design |
| Propositions, truth functions and inference rules | Consequences, utility and duties | Norms, roles, groups and organizations | Learning, conditioning and motivation |
| Predicates, quantifiers and categorical reasoning | Virtue, care and philosophical traditions | Stratification, mobility, social change and collective action | Perception, cognition and memory |
| Fallacies and practical argument analysis | Rights, justice and liberty | Research, ethnography and material culture | Development, identity and personality |
| Evidence, causal reasoning and epistemology | Social contracts, legitimacy and governance | Kinship, households, language and culture | Social influence, emotion and cross-cultural psychology |

OpenAI Codex authored and editorially reviewed the questions in topic batches. Each explanation gives a source URL. The four banks cite 17, 35, 37 and 34 distinct references respectively. Review used relevant sections of OpenStax, the Stanford Encyclopedia of Philosophy, the Internet Encyclopedia of Philosophy and a LibreTexts excerpt on cogency.

Logic examples were checked for counterexamples and competing fallacy labels. Ethics questions attribute contested views to particular theories or authors. Sociology and anthropology examples distinguish local practices from general definitions. Psychology questions separate historical models from empirical findings and address the limits of replication and comparisons across cultures. Difficulty estimates reflect recall, application and reasoning demands. Independent specialist review and timed calibration with players remain pending.

## History expansion (M9.2.2–M9.2.4)

Each topic cell represents 30 questions (10 easy, 10 medium and 10 hard). Count each question once under its primary topic. Within each pack, IDs 001–050 are easy, 051–100 medium and 101–150 hard. Each block follows the five rows in order, ten questions per row.

| Medieval & Early Modern (med) | Modern World (mod) | Philippine & Asian History (pha) |
|---|---|---|
| Medieval Europe, Byzantium and Islamic societies | Revolutions and nation-building in Europe and the Americas | Early Philippine societies and trade, Spanish rule and reform |
| African states and trade (16), Indigenous American civilizations (14) | Industrialization, labor and imperialism | Philippine Revolution, First Republic, US rule and Commonwealth |
| Asian states, Mongol expansion and Eurasian exchange | World wars, interwar economies and diplomacy | Occupation, independence, postwar politics and Philippine cultural institutions |
| Renaissance, Reformation, maritime expansion and Atlantic trade | Cold War, decolonization and civil rights | East Asian dynasties, state formation and modernization |
| Early modern empires, scientific thought and Enlightenment | Social and cultural change, science, technology, global economy and environment | South, Central and Southeast Asia, including ASEAN |

Philippine history accounts for 90 questions and wider Asia for 60. The three packs cite 35, 34 and 53 distinct URLs respectively, with 113 distinct URLs overall.

OpenAI Codex authored and editorially reviewed the additions in batches. Review compared prompts, choices, aliases and explanations with historical accounts and checked for overlap with existing questions. Sources include OpenStax World History, Library of Congress country studies, the National Historical Commission of the Philippines, the National Museum of the Philippines, UNESCO and ASEAN. Some evidence came from indexed excerpts. Each explanation links to its source. The review distinguished traditional accounts from documented events and the Philippine declaration in 1898 from US recognition in 1946. A Mexican government account resolved conflicting dates for Hidalgo's call to revolt in favor of 1810.

Difficulty reflects the specificity of the knowledge and reasoning required within the game timers. Independent specialist review and timed calibration with players remain pending.

## Ancient & Prehistory expansion (M9.2.1)

Ancient & Prehistory retains its original 36 questions and adds `native:anc-037` through `native:anc-150`. Each record counts once by primary topic. The prehistory group includes early farming and migrations. Mehrgarh is grouped with South Asia, and the Punic Wars with Rome.

| Topic | Original | Added easy | Added medium | Added hard | Total |
|---|---:|---:|---:|---:|---:|
| Human origins, prehistoric societies, archaeology and historical methods | 3 | 7 | 6 | 6 | 22 |
| Mesopotamia, Anatolia, Persia and the Levant | 5 | 7 | 6 | 6 | 24 |
| Egypt, Nubia and other African societies | 6 | 6 | 7 | 6 | 25 |
| South Asia, China and the Eurasian steppe | 8 | 6 | 7 | 6 | 27 |
| North, Central and South American societies | 2 | 6 | 6 | 7 | 21 |
| Aegean, Greek, Hellenistic and Roman history and Mediterranean exchange | 12 | 6 | 6 | 7 | 31 |
| Total | 36 | 38 | 38 | 38 | 150 |

OpenAI Codex authored and reviewed six batches of 19 questions using 27 sections of OpenStax *World History, Volume 1*, two Smithsonian Human Origins Program pages and a University of York report on Mesolithic finds. Each explanation cites its source. The editorial audit checked chronology, locations, terminology, transliterations, distractors and overlap with earlier records. Questions distinguish myths and royal accounts from archaeological evidence and flag uncertain interpretations, including the purpose of Jericho's tower. Independent historian or archaeologist review and timed difficulty calibration with players remain pending.

## Physics expansion (M9.1A.4)

Physics retains its original 36 records and adds `native:phys-037` through `native:phys-150`. Each question appears once under its primary topic. The rotation group includes centripetal acceleration. The historical M9.1 table below uses the original grouping.

| Topic | Original | Added easy | Added medium | Added hard | Total |
|---|---:|---:|---:|---:|---:|
| Linear motion, forces, work, energy and momentum | 8 | 7 | 6 | 6 | 27 |
| Rotation, gravitation and fluids | 2 | 7 | 6 | 6 | 21 |
| Oscillations, waves, sound, thermodynamics and kinetic theory | 11 | 6 | 7 | 6 | 30 |
| Electrostatics and circuits | 4 | 6 | 7 | 6 | 23 |
| Magnetism, induction and optics | 7 | 6 | 6 | 7 | 26 |
| Relativity, quantum, atomic and nuclear physics | 4 | 6 | 6 | 7 | 23 |
| Total | 36 | 38 | 38 | 38 | 150 |

OpenAI Codex authored and reviewed six batches of 19 questions against 58 pages of OpenStax *University Physics*, volumes 1–3. Each explanation links to the relevant definitions or equations. The editorial audit checked assumptions, units, signs, rounding, answer choices, typed aliases and conceptual overlap across banks. Separate calculations checked 48 numerical answers and 16 additional ratios, scaling rules and trends. Independent specialist review and timed difficulty calibration with players remain pending.

## Chemistry expansion (M9.1A.3)

Chemistry keeps its original 36 records and adds `native:chem-037` through `native:chem-150`. This table groups the full bank by primary topic. The historical M9.1 table below describes the original batch.

| Topic | Original | Added easy | Added medium | Added hard | Total |
|---|---:|---:|---:|---:|---:|
| Atomic structure, periodic properties and spectra | 4 | 7 | 6 | 6 | 23 |
| Bonding, geometry and solid structure | 4 | 7 | 6 | 6 | 23 |
| Reactions, stoichiometry, solutions and analysis | 9 | 6 | 7 | 6 | 28 |
| Gases, phase changes and thermodynamics | 4 | 6 | 7 | 6 | 23 |
| Acids, bases, equilibrium and kinetics | 10 | 6 | 6 | 7 | 29 |
| Organic chemistry, redox and electrochemistry | 5 | 6 | 6 | 7 | 24 |
| Total | 36 | 38 | 38 | 38 | 150 |

OpenAI Codex authored and reviewed six batches of 19 against 34 pages of OpenStax *Chemistry 2e*. Each explanation cites its source. The audit checked scientific notation, units, assumptions, distractors, typed aliases and overlap with earlier questions. It recalculated 27 numerical answers and checked qualitative relationships including ionic size, gas solubility, effusion and equilibrium shifts. The provenance records AI authorship and editorial review. Independent specialist review and timed difficulty calibration with players remain pending.

## Biology expansion (M9.1A.2)

Biology retains the original 36 questions and adds `native:bio-037` through `native:bio-150`. Each record counts once under its primary topic. The plant group includes flowering plant reproduction. The genetics group includes meiosis and chromosome inheritance.

| Topic | Original | Added easy | Added medium | Added hard | Total |
|---|---:|---:|---:|---:|---:|
| Cell biology and biochemistry | 6 | 7 | 6 | 6 | 25 |
| Molecular genetics and heredity | 14 | 7 | 6 | 6 | 33 |
| Evolution, ecology, behavior and classification | 7 | 6 | 7 | 6 | 26 |
| Botany and plant physiology | 9 | 6 | 7 | 6 | 28 |
| Animal structure, physiology and immunity | 0 | 8 | 6 | 8 | 22 |
| Microbiology, virology and fungi | 0 | 2 | 4 | 2 | 8 |
| Reproduction and development | 0 | 2 | 2 | 4 | 8 |
| Total | 36 | 38 | 38 | 38 | 150 |

OpenAI Codex authored and reviewed six batches of 19 against 38 pages of OpenStax *Biology 2e*. Each explanation cites its source. Review covered terminology, species and conditions, distractors, typed aliases, difficulty and overlap with earlier prompts. Separate calculations checked glycolysis products, gamete combinations, endosperm chromosome sets, cardiac output and vital capacity. The records identify AI authorship and editorial review. Independent specialist review and timed play calibration with players remain pending.

## General Science expansion (M9.1A.1)

General Science retains the original 36 records and adds `native:gs-037` through `native:gs-150`. The editorial groupings below count each question once and do not change the catalog. Geology includes solid Earth and rock processes. Water includes changes of state and salinity. Astronomy includes seasons and planetary atmospheres.

| Topic | Original | Added easy | Added medium | Added hard | Total |
|---|---:|---:|---:|---:|---:|
| Measurement, methods and data | 0 | 7 | 6 | 6 | 19 |
| Astronomy and space | 8 | 7 | 6 | 6 | 27 |
| Water and hydrology | 5 | 6 | 7 | 6 | 24 |
| Weather and climate | 3 | 6 | 7 | 6 | 22 |
| Life science and ecology | 5 | 6 | 6 | 7 | 24 |
| Geology, matter and energy | 15 | 6 | 6 | 7 | 34 |
| Total | 36 | 38 | 38 | 38 | 150 |

OpenAI Codex authored and reviewed six batches of 19. Each explanation links to one of 20 references from NASA, NIST, USGS, the National Weather Service or OpenStax. Review covered source support, answer choices, typed aliases, calculations, difficulty and overlap with earlier questions. Each record identifies AI authorship and editorial review. Independent specialist review and player timing calibration remain pending.

The native loader checks for ID collisions across all 36 packs.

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
