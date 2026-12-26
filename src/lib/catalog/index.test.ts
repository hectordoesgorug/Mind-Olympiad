import { describe, expect, it } from "vitest";
import {
  categoryRegistry,
  getCategoryById,
  getCategoryType,
  getChildrenOfMainCategory,
  getOrderedMainCategories,
  getOrdinaryQuestionBanks,
  getSubjectTournamentBanks,
} from "./index";

describe("category catalog", () => {
  it("contains the exact ordered inventory with stable unique IDs and slugs", () => {
    expect(getOrderedMainCategories().map(({ id }) => id)).toEqual([
      "science",
      "history",
      "philosophy-society",
      "general-knowledge",
      "mathematics",
      "technology",
      "language-literature",
      "arts-culture",
      "sports-games",
      "grand-tournament",
    ]);
    expect(categoryRegistry).toHaveLength(60);
    expect(getOrderedMainCategories()).toHaveLength(10);
    expect(getOrdinaryQuestionBanks()).toHaveLength(36);
    expect(categoryRegistry.filter(({ type }) => type === "subject-tournament")).toHaveLength(9);
    expect(categoryRegistry.filter(({ type }) => type === "grand-variant")).toHaveLength(5);
    expect(new Set(categoryRegistry.map(({ id }) => id)).size).toBe(categoryRegistry.length);
    expect(new Set(categoryRegistry.map(({ slug }) => slug)).size).toBe(categoryRegistry.length);
  });

  it("keeps children attached to valid parents and distinguishes synthetic categories", () => {
    for (const category of categoryRegistry) {
      if (category.type === "main") {
        expect(category.parentId).toBeNull();
      } else {
        expect(getCategoryById(category.parentId ?? "")?.type).toBe("main");
      }
    }
    expect(getChildrenOfMainCategory("science").map(({ id }) => id)).toEqual([
      "sci-general",
      "sci-biology",
      "sci-chemistry",
      "sci-physics",
      "sci-tournament",
    ]);
    expect(getCategoryType("sci-general")).toBe("ordinary-bank");
    expect(getCategoryType("sci-tournament")).toBe("subject-tournament");
    expect(getCategoryType("grand-all")).toBe("grand-variant");
    expect(getCategoryType("missing")).toBeUndefined();
  });

  it("preserves every approved child label, identifier, type, and sibling order", () => {
    const expected = {
      science: [["sci-general", "General Science", "ordinary-bank"], ["sci-biology", "Biology", "ordinary-bank"], ["sci-chemistry", "Chemistry", "ordinary-bank"], ["sci-physics", "Physics", "ordinary-bank"], ["sci-tournament", "Tournament", "subject-tournament"]],
      history: [["hist-ancient", "Ancient & Prehistory", "ordinary-bank"], ["hist-medieval", "Medieval & Early Modern", "ordinary-bank"], ["hist-modern", "Modern World", "ordinary-bank"], ["hist-ph-asian", "Philippine & Asian History", "ordinary-bank"], ["hist-tournament", "Tournament", "subject-tournament"]],
      "philosophy-society": [["phi-logic", "Logic & Critical Thinking", "ordinary-bank"], ["phi-ethics", "Ethics & Political Philosophy", "ordinary-bank"], ["phi-socio", "Sociology & Anthropology", "ordinary-bank"], ["phi-psych", "Psychology & Culture", "ordinary-bank"], ["phi-tournament", "Tournament", "subject-tournament"]],
      "general-knowledge": [["gk-trivia", "World Trivia", "ordinary-bank"], ["gk-geo", "Geography & Places", "ordinary-bank"], ["gk-arts-lit", "Arts & Literature", "ordinary-bank"], ["gk-pop", "Pop Culture & Media", "ordinary-bank"], ["gk-tournament", "Tournament", "subject-tournament"]],
      mathematics: [["math-arith", "Arithmetic & Algebra", "ordinary-bank"], ["math-geo", "Geometry", "ordinary-bank"], ["math-stats", "Statistics & Probability", "ordinary-bank"], ["math-problem", "Problem Solving", "ordinary-bank"], ["math-tournament", "Tournament", "subject-tournament"]],
      technology: [["tech-computing", "Computing", "ordinary-bank"], ["tech-internet", "Internet & Cybersecurity", "ordinary-bank"], ["tech-engineering", "Engineering", "ordinary-bank"], ["tech-space", "Space & Emerging Tech", "ordinary-bank"], ["tech-tournament", "Tournament", "subject-tournament"]],
      "language-literature": [["lang-english", "English Usage", "ordinary-bank"], ["lang-worldlit", "World Literature", "ordinary-bank"], ["lang-myth", "Mythology", "ordinary-bank"], ["lang-rhetoric", "Rhetoric & Writing", "ordinary-bank"], ["lang-tournament", "Tournament", "subject-tournament"]],
      "arts-culture": [["art-visual", "Visual Arts", "ordinary-bank"], ["art-music", "Music", "ordinary-bank"], ["art-film", "Film & Theater", "ordinary-bank"], ["art-food", "Food & Traditions", "ordinary-bank"], ["art-tournament", "Tournament", "subject-tournament"]],
      "sports-games": [["sport-global", "Global Sports", "ordinary-bank"], ["sport-olympics", "Olympics", "ordinary-bank"], ["sport-board", "Board & Card Games", "ordinary-bank"], ["sport-esports", "Esports & Video Games", "ordinary-bank"], ["sport-tournament", "Tournament", "subject-tournament"]],
      "grand-tournament": [["grand-all", "All Categories", "grand-variant"], ["grand-svsh", "Science vs Humanities", "grand-variant"], ["grand-lightning", "Lightning Mix", "grand-variant"], ["grand-expert", "Expert Mix", "grand-variant"], ["grand-custom", "Custom Mix", "grand-variant"]],
    } as const;

    for (const [mainId, children] of Object.entries(expected)) {
      expect(getChildrenOfMainCategory(mainId).map(({ id, name, type }) => [id, name, type])).toEqual(children);
    }
  });

  it("returns ordered sibling banks only for subject tournaments", () => {
    expect(getSubjectTournamentBanks("sci-tournament").map(({ id }) => id)).toEqual([
      "sci-general",
      "sci-biology",
      "sci-chemistry",
      "sci-physics",
    ]);
    expect(getSubjectTournamentBanks("grand-all")).toEqual([]);
    expect(getSubjectTournamentBanks("missing")).toEqual([]);
    expect(getChildrenOfMainCategory("sci-general")).toEqual([]);
    expect(getChildrenOfMainCategory("missing")).toEqual([]);
  });
});
