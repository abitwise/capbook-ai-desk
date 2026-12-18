// The error and warning code registry (ADR-0007). Every code a command emits is
// listed here and in docs/commands.md; test/core/codes.test.ts keeps the two equal.
// Leaf module: imports nothing from src/core (ADR-0007 gf-arch8).

type Entry = { kind: "error"; exit: 1 | 2 } | { kind: "warning"; exit: null };

const usage = { kind: "error", exit: 2 } as const;

export const CODES = {
  // CLI usage and internal codes, ADR-0007 (gf-arch8, FLAG_MISSING gf-arch10).
  COMMAND_UNKNOWN: usage,
  FLAG_UNKNOWN: usage,
  FLAG_VALUE_INVALID: usage,
  FLAG_MISSING: usage,
  ARGUMENT_UNEXPECTED: usage,
  ARGUMENT_MISSING: usage,
  AS_OF_INVALID: usage,
  PROFILE_INVALID: usage,
  INTERNAL_ERROR: { kind: "error", exit: 1 },
  // ADR-0020.
  CONFIG_INVALID: usage,
  DISPATCH_SETTING_INVALID: usage,
  DISPATCH_REQUIRED: usage,
  DISPATCH_FORCED: { kind: "warning", exit: null },
  // ADR-0021.
  VERDICT_REQUIRED: usage,
  RUN_FLAG_REQUIRED: usage,
  VERDICT_SUBJECT_INVALID: usage,
  FLAG_NOT_APPLICABLE: usage,
  // ADR-0022.
  REF_NOT_FOUND: usage,
  REF_KIND_UNKNOWN: usage,
  REF_MALFORMED: usage,
  // ADR-0026 table.
  ROW_DUPLICATE: usage,
  ROW_ACCOUNT_MISMATCH: usage,
  CURRENCY_MISMATCH: usage,
  BOOK_EXISTS: usage,
  INIT_TARGET_NOT_EMPTY: usage,
  NOT_A_BOOK: usage,
  POSITIONS_HEAD_NONE: usage,
  POLICY_HEAD_NONE: usage,
  ARTIFACT_DUPLICATE: usage,
  SUPERSEDES_REQUIRED: usage,
  NOTHING_TO_ADOPT: usage,
  PACK_UNDEFINED: usage,
  PROPOSAL_NOT_IN_RUN: usage,
  // ADR-0004 guarded writer (CAP-007). PATH_REFUSED, FILE_IMMUTABLE, GIT_FAILED
  // and LOCK_BROKEN are Tech Lead names awaiting the Architect (plan Q3).
  PROFILE_DENIED: usage,
  BOOK_LOCKED: { kind: "error", exit: 1 },
  PATH_REFUSED: usage,
  FILE_IMMUTABLE: usage,
  GIT_FAILED: { kind: "error", exit: 1 },
  LOCK_BROKEN: { kind: "warning", exit: null },
  // ADR-0026 gf-arch15, reading an input file (CAP-057).
  INPUT_FILE_UNREADABLE: usage,
  INPUT_FILE_NOT_REGULAR: usage,
  INPUT_FILE_TOO_LARGE: usage,
  // Stored versions and the position store (CAP-015): ADR-0004 and ADR-0026
  // gf-arch22 item 3 (FILE_*), item 4 (NO_CHANGE), ADR-0014 (AS_OF_BEFORE_HEAD).
  FILE_MODIFIED: usage,
  FILE_MISSING: usage,
  NO_CHANGE: { kind: "warning", exit: null },
  AS_OF_BEFORE_HEAD: usage,
  // ADR-0012 (CAP-012), owner approval records on gated writes.
  APPROVAL_MODE_UNSUPPORTED: usage,
  APPROVAL_NOT_APPLICABLE: usage,
  APPROVAL_REQUIRED: usage,
  // ADR-0004 gf-arch24 item 7, doctor (CAP-008).
  CHAIN_BROKEN: usage,
  FILE_UNTRACKED: usage,
  INSTALL_DRIFT: usage,
  OWNER_EDIT: usage,
  UNCOMMITTED: usage,
  // The version write cap (CAP-074): ADR-0006 "The write cap", ADR-0026 gf-arch39.
  VERSION_TOO_LARGE: usage,
  // ADR-0026 gf-arch22 item 3 (CAP-062).
  REF_AMBIGUOUS: usage,
  // ADR-0011 (gf-arch52 Q1, Q3): out-of-band edits and ledger adopt (CAP-009).
  OUT_OF_BAND_PENDING: { kind: "warning", exit: null },
  NOT_ADOPTABLE: usage,
  // The policy check (CAP-010): ADR-0026 gf-arch25, ADR-0018 (YAML_MALFORMED,
  // VALUE_*), ADR-0014 (INSTRUMENT_UNKNOWN), ADR-0009 (SLEEVE_IN_USE), ADR-0017.
  YAML_MALFORMED: usage,
  VALUE_MISSING: usage,
  VALUE_INVALID: usage,
  INSTRUMENT_UNKNOWN: usage,
  SLEEVE_IN_USE: usage,
  EXCESS_LABELS_UNAVAILABLE: { kind: "warning", exit: null },
  // The instrument master writer (CAP-011): ADR-0009, ADR-0026 gf-arch25 C4.
  SLEEVE_UNKNOWN: usage,
  SLEEVES_UNCHECKED: { kind: "warning", exit: null },
  // prices set (CAP-021): ADR-0026 gf-arch13 and gf-arch81 E3 (DECIMAL_INVALID),
  // ADR-0011 gf-arch53 (PRICE_CONFLICT).
  DECIMAL_INVALID: usage,
  PRICE_CONFLICT: usage,
  // positions import (CAP-017): the six CSV_* and COLUMN_* codes (ADR-0026
  // gf-arch13), HEAD_MOVED (ADR-0014), ROW_UNMAPPED (ADR-0007) and the warning
  // CASH_NEGATIVE (ADR-0018, ADR-0026 "Sign of imported figures").
  CSV_ENCODING_UNSUPPORTED: usage,
  CSV_SEPARATOR_UNSUPPORTED: usage,
  CSV_MALFORMED: usage,
  COLUMN_MISSING: usage,
  COLUMN_UNKNOWN: usage,
  COLUMN_DUPLICATE: usage,
  HEAD_MOVED: usage,
  ROW_UNMAPPED: usage,
  CASH_NEGATIVE: { kind: "warning", exit: null },
  // compute (CAP-022): ADR-0017 decision 9, no weight-based figure.
  WEIGHTS_UNAVAILABLE: { kind: "warning", exit: null },
  // ADR-0030.
  RUN_NOT_FOUND: usage,
  // the shared open-run check (CAP-145): a run that is not open (ADR-0013,
  // ADR-0030 decision 13).
  RUN_NOT_OPEN: usage,
  // context packs (CAP-026): ADR-0008 fill step 2, ADR-0032 decision 3.
  PACK_REQUIRED_OVER_BUDGET: usage,
  // run start while a run is open (CAP-025): ADR-0013, ADR-0030 decision 12.
  RUN_OPEN: usage,
  // context --run at another as-of than its run's (CAP-166): ADR-0010 "One
  // as-of", ADR-0032 decision 7.
  AS_OF_MISMATCH: usage,
  // adapter generate (CAP-041): ADR-0005 rule 2 (the target and its ancestors),
  // ADR-0036 decisions 5 and 6. KIT_INVALID is the kit shipped in the package.
  ADAPTER_TARGET_REFUSED: usage,
  ADAPTER_FILE_CONFLICT: usage,
  HARNESS_UNAVAILABLE: usage,
  KIT_INVALID: { kind: "error", exit: 1 },
  ADAPTER_ANCESTOR_FILE: { kind: "warning", exit: null },
} as const satisfies Record<string, Entry>;

export type Code = keyof typeof CODES;
export type ErrorCode = {
  [K in Code]: (typeof CODES)[K]["kind"] extends "error" ? K : never;
}[Code];
export type WarningCode = Exclude<Code, ErrorCode>;
