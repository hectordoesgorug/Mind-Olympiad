import { describe, expect, it } from "vitest";
import { calculateQuestionCoverage } from "./coverage";
import {
  makeCoverageFixture,
  personalUnicodeExample,
  emptyQuestionFixture,
  partialNativeFixture,
  minimumReadyNativeFixture,
  targetReadyNativeFixture,
} from "./fixtures/synthetic";

describe("question coverage reports", () => {
  it("reports empty and partial coverage with all ordinary difficulty buckets", () => {
    const empty = calculateQuestionCoverage(emptyQuestionFixture, []);
    expect(empty.native.totalValidQuestions).toBe(0);
    expect(empty.native.countsByDifficulty).toEqual({ easy: 0, medium: 0, hard: 0 });
    expect(empty.native.deficientMinimumBuckets).toHaveLength(108);
    expect(empty.combined.readyForTenQuestionMinimum).toBe(false);

    const partial = calculateQuestionCoverage(partialNativeFixture, [personalUnicodeExample]);
    expect(partial.native.totalValidQuestions).toBe(4);
    expect(partial.personal.totalValidQuestions).toBe(1);
    expect(partial.combined.totalValidQuestions).toBe(5);
    expect(partial.combined.countsBySubcategory["sci-physics"].medium).toBe(1);
  });

  it("distinguishes the ten-question minimum from the twelve-question native target", () => {
    const minimum = calculateQuestionCoverage(minimumReadyNativeFixture, []);
    expect(minimum.native.totalValidQuestions).toBe(1080);
    expect(minimum.native.readyForTenQuestionMinimum).toBe(true);
    expect(minimum.native.readyForTwelveQuestionNativeTarget).toBe(false);
    expect(minimum.native.deficientNativeTargetBuckets).toHaveLength(108);

    const target = calculateQuestionCoverage(targetReadyNativeFixture, []);
    expect(target.native.totalValidQuestions).toBe(1296);
    expect(target.native.countsByDifficulty).toEqual({ easy: 432, medium: 432, hard: 432 });
    expect(target.native.readyForTwelveQuestionNativeTarget).toBe(true);
    expect(target.native.deficientNativeTargetBuckets).toHaveLength(0);
  });

  it("counts accepted personal content in combined coverage and excludes protected duplicates", () => {
    const native = [makeCoverageFixture("native", 1)[0]];
    const personal = [
      personalUnicodeExample,
      { ...personalUnicodeExample, id: "personal:duplicate", subcategoryId: native[0].subcategoryId, prompt: native[0].prompt },
    ];
    const result = calculateQuestionCoverage(native, personal);
    expect(result.native.totalValidQuestions).toBe(1);
    expect(result.personal.totalValidQuestions).toBe(2);
    expect(result.playablePersonal.totalValidQuestions).toBe(1);
    expect(result.excludedPersonalCount).toBe(1);
    expect(result.combined.totalValidQuestions).toBe(2);
    expect(result.playablePersonal.countsBySubcategory[native[0].subcategoryId].medium).toBe(0);
    expect(result.combined.countsBySubcategory[native[0].subcategoryId].easy).toBe(1);
    expect(result.issues.some(({ code }) => code === "DUPLICATE_PROMPT")).toBe(true);
  });
});
