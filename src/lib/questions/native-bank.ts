import nativeEsportsPack from "@/data/question-packs/native/esports-video-games.v1.json";
import nativeBoardCardPack from "@/data/question-packs/native/board-card-games.v1.json";
import nativeOlympicsPack from "@/data/question-packs/native/olympics.v1.json";
import nativeGlobalSportsPack from "@/data/question-packs/native/global-sports.v1.json";
import nativeFoodPack from "@/data/question-packs/native/food-traditions.v1.json";
import nativeFilmPack from "@/data/question-packs/native/film-theater.v1.json";
import nativeMusicPack from "@/data/question-packs/native/music.v1.json";
import nativeVisualPack from "@/data/question-packs/native/visual-arts.v1.json";
import nativeRhetoricPack from "@/data/question-packs/native/rhetoric-writing.v1.json";
import nativeMythologyPack from "@/data/question-packs/native/mythology.v1.json";
import nativeLiteraturePack from "@/data/question-packs/native/world-literature.v1.json";
import nativeEnglishPack from "@/data/question-packs/native/english-usage.v1.json";
import nativeSpacePack from "@/data/question-packs/native/space-emerging-tech.v1.json";
import nativeEngineeringPack from "@/data/question-packs/native/engineering.v1.json";
import nativeInternetPack from "@/data/question-packs/native/internet-cybersecurity.v1.json";
import nativeComputingPack from "@/data/question-packs/native/computing.v1.json";
import nativeProblemPack from "@/data/question-packs/native/problem-solving.v1.json";
import nativeStatisticsPack from "@/data/question-packs/native/statistics-probability.v1.json";
import nativeGeometryMathPack from "@/data/question-packs/native/geometry.v1.json";
import nativeArithmeticPack from "@/data/question-packs/native/arithmetic-algebra.v1.json";
import nativePopPack from "@/data/question-packs/native/pop-culture-media.v1.json";
import nativeArtsLitPack from "@/data/question-packs/native/arts-literature.v1.json";
import nativeGeographyPack from "@/data/question-packs/native/geography-places.v1.json";
import nativeTriviaPack from "@/data/question-packs/native/world-trivia.v1.json";
import nativePsychologyPack from "@/data/question-packs/native/psychology-culture.v1.json";
import nativeSociologyPack from "@/data/question-packs/native/sociology-anthropology.v1.json";
import nativeEthicsPack from "@/data/question-packs/native/ethics-political-philosophy.v1.json";
import nativeLogicPack from "@/data/question-packs/native/logic-critical-thinking.v1.json";
import nativeGeneralSciencePack from "@/data/question-packs/native/general-science-pilot.v1.json";
import nativeBiologyPack from "@/data/question-packs/native/biology-pilot.v1.json";
import nativeAncientPack from "@/data/question-packs/native/ancient-prehistory-pilot.v1.json";
import nativeChemistryPack from "@/data/question-packs/native/chemistry.v1.json";
import nativePhysicsPack from "@/data/question-packs/native/physics.v1.json";
import nativeMedievalPack from "@/data/question-packs/native/medieval-early-modern.v1.json";
import nativeModernPack from "@/data/question-packs/native/modern-world.v1.json";
import nativePhilippineAsianPack from "@/data/question-packs/native/philippine-asian-history.v1.json";
import { coverageForValidatedNative } from "./coverage";
import type { QuestionRecord, ValidationIssue } from "./model";
import { validateNativeQuestionPack } from "./native";
import { checkCollectionDuplicates } from "./validation";

export interface NativeQuestionBank {
  readonly questions: readonly QuestionRecord[];
  readonly issues: readonly ValidationIssue[];
  readonly playableBankIds: readonly string[];
  readonly coverage: ReturnType<typeof coverageForValidatedNative>;
}

/** Static-compatible, read-only native corpus boundary. Invalid data safely yields no playable questions. */
const defaultPacks = [nativeGeneralSciencePack, nativeBiologyPack, nativeAncientPack, nativeChemistryPack, nativePhysicsPack, nativeMedievalPack, nativeModernPack, nativePhilippineAsianPack, nativeLogicPack, nativeEthicsPack, nativeSociologyPack, nativePsychologyPack, nativeTriviaPack, nativeGeographyPack, nativeArtsLitPack, nativePopPack, nativeArithmeticPack, nativeGeometryMathPack, nativeStatisticsPack, nativeProblemPack, nativeComputingPack, nativeInternetPack, nativeEngineeringPack, nativeSpacePack, nativeEnglishPack, nativeLiteraturePack, nativeMythologyPack, nativeRhetoricPack, nativeVisualPack, nativeMusicPack, nativeFilmPack, nativeFoodPack, nativeGlobalSportsPack, nativeOlympicsPack, nativeBoardCardPack, nativeEsportsPack] as const;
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
  const collection = checkCollectionDuplicates(validations.flatMap((pack) => pack.questions.map((question) => ({ valid: true as const, question }))));
  const issues = [...validations.flatMap((pack) => pack.issues), ...collection.issues];
  const usable = validations.every((pack) => pack.validPackEnvelope) && issues.every((issue) => issue.code === "CROSS_CATEGORY_PROMPT") ? collection : checkCollectionDuplicates([]);
  const questions = usable.validQuestions;
  const coverage = coverageForValidatedNative(usable, []);
  const playableBankIds = Object.entries(coverage.native.countsBySubcategory)
    .filter(([, counts]) => counts.easy >= 10 && counts.medium >= 10 && counts.hard >= 10)
    .map(([subcategoryId]) => subcategoryId);
  return { questions, issues, playableBankIds, coverage };
}
