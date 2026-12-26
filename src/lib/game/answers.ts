import type { AnswerFormat, ChoiceIndex, SessionQuestion, SubmittedAnswer } from "./model";

export function normalizeTypedAnswer(value: string): string {
  return value.normalize("NFC").toLowerCase().trim().replace(/\s+/gu, " ");
}

export type EvaluationResult =
  | { readonly ok: true; readonly correct: boolean; readonly submittedChoiceIndex?: ChoiceIndex; readonly typedAnswer?: string }
  | { readonly ok: false; readonly error: "EMPTY_TYPED_ANSWER" | "ANSWER_FORMAT_MISMATCH" | "INVALID_CHOICE_INDEX" };

export function evaluateAnswer(question: SessionQuestion, answer: SubmittedAnswer, format: AnswerFormat): EvaluationResult {
  if (format === "multiple-choice") {
    if (answer.kind !== "choice") return { ok: false, error: "ANSWER_FORMAT_MISMATCH" };
    if (!Number.isInteger(answer.displayedChoiceIndex) || answer.displayedChoiceIndex < 0 || answer.displayedChoiceIndex > 3 || !question.choiceOrder) {
      return { ok: false, error: "INVALID_CHOICE_INDEX" };
    }
    return {
      ok: true,
      correct: question.choiceOrder[answer.displayedChoiceIndex] === question.question.correctChoiceIndex,
      submittedChoiceIndex: answer.displayedChoiceIndex as ChoiceIndex,
    };
  }
  if (answer.kind !== "typed") return { ok: false, error: "ANSWER_FORMAT_MISMATCH" };
  const guess = normalizeTypedAnswer(answer.text);
  if (!guess) return { ok: false, error: "EMPTY_TYPED_ANSWER" };
  const accepted = [question.question.canonicalAnswer, ...question.question.acceptedAliases].some((item) => normalizeTypedAnswer(item) === guess);
  return { ok: true, correct: accepted, typedAnswer: answer.text };
}
