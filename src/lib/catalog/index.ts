export type CategoryType = "main" | "ordinary-bank" | "subject-tournament" | "grand-variant";

export interface CategoryRecord {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly type: CategoryType;
  readonly parentId: string | null;
  readonly sortOrder: number;
}

type MainDefinition = {
  readonly id: string;
  readonly name: string;
  readonly ordinary: readonly (readonly [id: string, name: string])[];
  readonly tournament: readonly [id: string, name: string];
};

const academicCategories = [
  {
    id: "science",
    name: "Science",
    ordinary: [
      ["sci-general", "General Science"],
      ["sci-biology", "Biology"],
      ["sci-chemistry", "Chemistry"],
      ["sci-physics", "Physics"],
    ],
    tournament: ["sci-tournament", "Tournament"],
  },
  {
    id: "history",
    name: "History",
    ordinary: [
      ["hist-ancient", "Ancient & Prehistory"],
      ["hist-medieval", "Medieval & Early Modern"],
      ["hist-modern", "Modern World"],
      ["hist-ph-asian", "Philippine & Asian History"],
    ],
    tournament: ["hist-tournament", "Tournament"],
  },
  {
    id: "philosophy-society",
    name: "Philosophy & Society",
    ordinary: [
      ["phi-logic", "Logic & Critical Thinking"],
      ["phi-ethics", "Ethics & Political Philosophy"],
      ["phi-socio", "Sociology & Anthropology"],
      ["phi-psych", "Psychology & Culture"],
    ],
    tournament: ["phi-tournament", "Tournament"],
  },
  {
    id: "general-knowledge",
    name: "General Knowledge",
    ordinary: [
      ["gk-trivia", "World Trivia"],
      ["gk-geo", "Geography & Places"],
      ["gk-arts-lit", "Arts & Literature"],
      ["gk-pop", "Pop Culture & Media"],
    ],
    tournament: ["gk-tournament", "Tournament"],
  },
  {
    id: "mathematics",
    name: "Mathematics",
    ordinary: [
      ["math-arith", "Arithmetic & Algebra"],
      ["math-geo", "Geometry"],
      ["math-stats", "Statistics & Probability"],
      ["math-problem", "Problem Solving"],
    ],
    tournament: ["math-tournament", "Tournament"],
  },
  {
    id: "technology",
    name: "Technology",
    ordinary: [
      ["tech-computing", "Computing"],
      ["tech-internet", "Internet & Cybersecurity"],
      ["tech-engineering", "Engineering"],
      ["tech-space", "Space & Emerging Tech"],
    ],
    tournament: ["tech-tournament", "Tournament"],
  },
  {
    id: "language-literature",
    name: "Language & Literature",
    ordinary: [
      ["lang-english", "English Usage"],
      ["lang-worldlit", "World Literature"],
      ["lang-myth", "Mythology"],
      ["lang-rhetoric", "Rhetoric & Writing"],
    ],
    tournament: ["lang-tournament", "Tournament"],
  },
  {
    id: "arts-culture",
    name: "Arts & Culture",
    ordinary: [
      ["art-visual", "Visual Arts"],
      ["art-music", "Music"],
      ["art-film", "Film & Theater"],
      ["art-food", "Food & Traditions"],
    ],
    tournament: ["art-tournament", "Tournament"],
  },
  {
    id: "sports-games",
    name: "Sports & Games",
    ordinary: [
      ["sport-global", "Global Sports"],
      ["sport-olympics", "Olympics"],
      ["sport-board", "Board & Card Games"],
      ["sport-esports", "Esports & Video Games"],
    ],
    tournament: ["sport-tournament", "Tournament"],
  },
] as const satisfies readonly MainDefinition[];

const grandTournamentVariants = [
  ["grand-all", "All Categories"],
  ["grand-svsh", "Science vs Humanities"],
  ["grand-lightning", "Lightning Mix"],
  ["grand-expert", "Expert Mix"],
  ["grand-custom", "Custom Mix"],
] as const;

function makeMain(id: string, name: string, sortOrder: number): CategoryRecord {
  return { id, slug: id, name, type: "main", parentId: null, sortOrder };
}

function makeChild(
  id: string,
  name: string,
  parentId: string,
  type: Exclude<CategoryType, "main">,
  sortOrder: number,
): CategoryRecord {
  return { id, slug: id, name, type, parentId, sortOrder };
}

const academicRecords = academicCategories.flatMap((main, index) => [
  makeMain(main.id, main.name, index + 1),
  ...main.ordinary.map(([id, name], childIndex) =>
    makeChild(id, name, main.id, "ordinary-bank", childIndex + 1),
  ),
  makeChild(main.tournament[0], main.tournament[1], main.id, "subject-tournament", 5),
]);

const grandRecords = [
  makeMain("grand-tournament", "Grand Tournament", 10),
  ...grandTournamentVariants.map(([id, name], index) =>
    makeChild(id, name, "grand-tournament", "grand-variant", index + 1),
  ),
];

/** Authoritative ordered registry: each main category is followed by its ordered children. */
export const categoryRegistry: readonly CategoryRecord[] = [...academicRecords, ...grandRecords];

export function getOrderedMainCategories(): readonly CategoryRecord[] {
  return categoryRegistry.filter((category) => category.type === "main");
}

export function getChildrenOfMainCategory(mainCategoryId: string): readonly CategoryRecord[] {
  const main = getCategoryById(mainCategoryId);
  if (!main || main.type !== "main") return [];
  return categoryRegistry.filter((category) => category.parentId === main.id);
}

export function getCategoryById(categoryId: string): CategoryRecord | undefined {
  return categoryRegistry.find((category) => category.id === categoryId);
}

export function getOrdinaryQuestionBanks(): readonly CategoryRecord[] {
  return categoryRegistry.filter((category) => category.type === "ordinary-bank");
}

export function getCategoryType(categoryId: string): CategoryType | undefined {
  return getCategoryById(categoryId)?.type;
}

export function isOrdinaryQuestionBankId(categoryId: unknown): categoryId is string {
  return typeof categoryId === "string" && getCategoryType(categoryId) === "ordinary-bank";
}

/** Returns the four ordered ordinary banks for a subject tournament, or [] for other IDs. */
export function getSubjectTournamentBanks(tournamentId: string): readonly CategoryRecord[] {
  const tournament = getCategoryById(tournamentId);
  if (!tournament || tournament.type !== "subject-tournament" || !tournament.parentId) return [];
  return getChildrenOfMainCategory(tournament.parentId).filter(
    (category) => category.type === "ordinary-bank",
  );
}
