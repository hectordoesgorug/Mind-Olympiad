import nativeGeneralSciencePack from "@/data/question-packs/native/general-science-pilot.v1.json";
import nativeBiologyPack from "@/data/question-packs/native/biology-pilot.v1.json";
import nativeAncientPack from "@/data/question-packs/native/ancient-prehistory-pilot.v1.json";
import nativeChemistryPack from "@/data/question-packs/native/chemistry.v1.json";
import nativePhysicsPack from "@/data/question-packs/native/physics.v1.json";
import { calculateQuestionCoverage } from "./coverage";
import type { QuestionRecord, ValidationIssue } from "./model";
import { validateNativeQuestionPack } from "./native";
import { validateQuestionCollection } from "./validation";

export interface NativeQuestionBank {
  readonly questions: readonly QuestionRecord[];
  readonly issues: readonly ValidationIssue[];
  readonly playableBankIds: readonly string[];
  readonly coverage: ReturnType<typeof calculateQuestionCoverage>;
}

/** Static-compatible, read-only native corpus boundary. Invalid data safely yields no playable questions. */
const defaultPacks = [nativeGeneralSciencePack, nativeBiologyPack, nativeAncientPack, nativeChemistryPack, nativePhysicsPack] as const;
let cachedDefaultBank: NativeQuestionBank | undefined;

export function loadNativeQuestionBank(packs?: readonly unknown[]): NativeQuestionBank {
  if (packs === undefined) {
    cachedDefaultBank ??= buildNativeQuestionBank(defaultPacks);
    return cachedDefaultBank;
  }
  return buildNativeQuestionBank(packs);
}

function buildNativeQuestionBank(packs: readonly unknown[]): NativeQuestionBank {
  const validations = packs.map(validateNativeQuestionPack);
  const collection = validateQuestionCollection(validations.flatMap((pack) => pack.questions), "native");
  const issues = [...validations.flatMap((pack) => pack.issues), ...collection.issues];
  const questions = validations.every((pack) => pack.validPackEnvelope) && issues.every((issue) => issue.code === "CROSS_CATEGORY_PROMPT") ? collection.validQuestions : [];
  const coverage = calculateQuestionCoverage(questions, []);
  const playableBankIds = Object.entries(coverage.native.countsBySubcategory)
    .filter(([, counts]) => counts.easy >= 10 && counts.medium >= 10 && counts.hard >= 10)
    .map(([subcategoryId]) => subcategoryId);
  return { questions, issues, playableBankIds, coverage };
}
