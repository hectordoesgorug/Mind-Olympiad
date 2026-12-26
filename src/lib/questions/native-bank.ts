import nativeGeneralSciencePack from "@/data/question-packs/native/general-science-pilot.v1.json";
import { calculateQuestionCoverage } from "./coverage";
import type { QuestionRecord, ValidationIssue } from "./model";
import { validateNativeQuestionPack } from "./native";

export interface NativeQuestionBank {
  readonly questions: readonly QuestionRecord[];
  readonly issues: readonly ValidationIssue[];
  readonly playableBankIds: readonly string[];
  readonly coverage: ReturnType<typeof calculateQuestionCoverage>;
}

/** Static-compatible, read-only native corpus boundary. Invalid data safely yields no playable questions. */
export function loadNativeQuestionBank(): NativeQuestionBank {
  const validation = validateNativeQuestionPack(nativeGeneralSciencePack);
  const questions = validation.validPackEnvelope && validation.issues.length === 0 ? validation.questions : [];
  const coverage = calculateQuestionCoverage(questions, []);
  const playableBankIds = Object.entries(coverage.native.countsBySubcategory)
    .filter(([, counts]) => counts.easy >= 10 && counts.medium >= 10 && counts.hard >= 10)
    .map(([subcategoryId]) => subcategoryId);
  return { questions, issues: validation.issues, playableBankIds, coverage };
}
