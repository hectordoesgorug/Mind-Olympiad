import type { NativeQuestionBank } from "./native-bank";

let pending: Promise<NativeQuestionBank> | undefined;

/** Share one import and validation across setup, Settings and admission. */
export function requestNativeBank(): Promise<NativeQuestionBank> {
  pending ??= import("./native-bank").then(({ loadNativeQuestionBank }) => {
    const bank = loadNativeQuestionBank();
    if (!bank.questions.length || bank.issues.some(({ code }) => code !== "CROSS_CATEGORY_PROMPT")) {
      throw new Error("Native questions are unavailable.");
    }
    return bank;
  }).catch((error) => {
    pending = undefined;
    throw error;
  });
  return pending;
}
