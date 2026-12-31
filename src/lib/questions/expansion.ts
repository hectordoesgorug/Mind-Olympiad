import { getCategoryById, isOrdinaryQuestionBankId } from "@/lib/catalog";
import { questionDifficulties, type QuestionDifficulty, type QuestionPackV1, type QuestionRecord } from "./model";

export const maximumGenerationQuantity = 100;

export function expansionHref(bankIds: readonly string[] = []): string {
  const params = new URLSearchParams();
  for (const id of new Set(bankIds.filter(isOrdinaryQuestionBankId))) params.append("bank", id);
  return `/expand${params.size ? `?${params}` : ""}`;
}

export function generationPrompt(bankId: string, difficulty: QuestionDifficulty, quantity: number): string {
  if (!isOrdinaryQuestionBankId(bankId) || !questionDifficulties.includes(difficulty) || !Number.isInteger(quantity) || quantity < 1 || quantity > maximumGenerationQuantity) throw new Error("Choose an ordinary bank, difficulty and quantity from 1 to 100.");
  const bank = getCategoryById(bankId)!;
  const category = getCategoryById(bank.parentId!)!;
  return `Mind Olympiad is a single-player trivia game where players test their knowledge across subjects and difficulty levels.

Independently author exactly ${quantity} English-language trivia questions for Mind Olympiad, subject ${category.name} / ${bank.name}, difficulty ${difficulty}.

Create distinct, accurate, age-appropriate questions suitable for that difficulty. Avoid ambiguous, outdated, misleading, repetitive or copied questions. Each must have four distinct choices and exactly one correct answer. Check the facts carefully without claiming independent factual verification.

Return a downloadable UTF-8 JSON file directly (mind-olympiad-${bankId}-${difficulty}.json). Do not display questions, choices, answers or explanations in the conversation. Use only the following version-1 envelope fields:
format: "mind-olympiad-question-pack"
schemaVersion: 1
subcategoryIds: ["${bankId}"]
questions: an array of exactly ${quantity} objects with the following fields:

- origin: "personal"
- id: unique, stable "personal:" followed by 1–128 lowercase ASCII letters, digits, dots, underscores or hyphens, beginning with a letter or digit. Use a unique identifier such as a lowercase UUID; do not reuse it.
- subcategoryId: "${bankId}"
- difficulty: "${difficulty}"
- prompt: plain English text, 5–500 characters.
- choices: exactly four nonempty strings, each 1–200 characters; distinct after NFC Unicode normalization, case folding, trimming and whitespace collapsing.
- correctChoiceIndex: integer 0–3 identifying the single correct choice.
- canonicalAnswer: 1–200 characters, matching the correct choice after the same normalization.
- acceptedAliases (optional): up to six distinct, legitimate nonempty aliases of 1–200 characters each. Do not duplicate the canonical answer or match an incorrect choice.
- explanation (optional): factual plain text, at most 500 characters.
- provenance: { "authorship": { "kind": "ai" }, "generation": { "method": "external-ai", "source": "your assistant name", "generatedAt": "canonical UTC ISO timestamp" }, "factualReview": { "status": "unreviewed" } }. Source and any optional authorship attribution must be nonempty, at most 200 characters. Do not include reviewer or reviewedAt.
- createdAt: canonical UTC ISO timestamp with milliseconds, e.g. 2026-01-01T00:00:00.000Z. Use actual generation time for createdAt and generatedAt.

Use valid JSON (double-quoted keys/strings, no comments, no extra fields). IDs and normalized prompts must be unique within this ordinary bank across difficulties. Preserve meaningful punctuation, mathematical symbols and diacritics. The application checks structural correctness and duplicates; no question may claim unsupported factual review. Provide only the downloadable JSON file and a brief confirmation that it is ready.`;
}

export function personalQuestionPack(questions: readonly QuestionRecord[]): QuestionPackV1 {
  return { format: "mind-olympiad-question-pack", schemaVersion: 1, subcategoryIds: [...new Set(questions.map((question) => question.subcategoryId))], questions };
}
