export const questionDifficulties = ["easy", "medium", "hard"] as const;

export type QuestionDifficulty = (typeof questionDifficulties)[number];
export type QuestionBankOrigin = "native" | "personal";

export interface QuestionProvenance {
  readonly authorship: {
    readonly kind: "human" | "ai" | "mixed" | "unknown";
    readonly attribution?: string;
  };
  readonly generation: {
    readonly method: "none" | "external-ai" | "other";
    readonly source?: string;
    readonly generatedAt?: string;
  };
  readonly factualReview: {
    readonly status: "unreviewed" | "editorially-reviewed" | "fact-checked";
    readonly reviewer?: string;
    readonly reviewedAt?: string;
  };
}

export interface QuestionRecord {
  /** Logical native or player-owned bank; independent of authorship and factual review. */
  readonly origin: QuestionBankOrigin;
  /** Stable global namespace: native:<id> or personal:<id>. */
  readonly id: string;
  readonly subcategoryId: string;
  readonly difficulty: QuestionDifficulty;
  readonly prompt: string;
  readonly choices: readonly [string, string, string, string];
  readonly correctChoiceIndex: number;
  readonly canonicalAnswer: string;
  readonly acceptedAliases?: readonly string[];
  readonly explanation?: string;
  readonly provenance: QuestionProvenance;
  /** Canonical UTC ISO timestamp, including milliseconds. */
  readonly createdAt: string;
}

export interface QuestionPackV1 {
  readonly format: "mind-olympiad-question-pack";
  readonly schemaVersion: 1;
  readonly subcategoryIds: readonly string[];
  readonly questions: readonly QuestionRecord[];
}

export type ValidationIssueCode =
  | "RECORD_NOT_OBJECT"
  | "UNKNOWN_FIELD"
  | "REQUIRED_FIELD"
  | "INVALID_ID"
  | "WRONG_BANK_ORIGIN"
  | "INVALID_CATEGORY"
  | "INVALID_DIFFICULTY"
  | "INVALID_TEXT"
  | "INVALID_CHOICES"
  | "DUPLICATE_CHOICE"
  | "INVALID_CORRECT_INDEX"
  | "ANSWER_MISMATCH"
  | "INVALID_ALIASES"
  | "DUPLICATE_ALIAS"
  | "INVALID_PROVENANCE"
  | "INVALID_DATE"
  | "DUPLICATE_ID"
  | "DUPLICATE_PROMPT"
  | "CROSS_CATEGORY_PROMPT"
  | "INVALID_PACK"
  | "UNSUPPORTED_PACK_VERSION"
  | "PACK_CATEGORY_MISMATCH";

/** Safe diagnostic: messages describe the problem without echoing question or answer text. */
export interface ValidationIssue {
  readonly index?: number;
  readonly path: string;
  readonly code: ValidationIssueCode;
  readonly message: string;
}
