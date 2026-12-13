// CAP-068: the removal expectations of docs/privacy.md, shared by the
// measurement test (test/cli/cap068-removal.test.ts) and the docs test
// (test/docs/privacy.test.ts), so the page check and the measurement cannot
// drift apart. Registers no tests. Seeded from the code read at fbfede7a; the
// measured values replace any that differ.

export interface Expect {
  exit: number;
  /** `errors[].code`, in the order the envelope gives them. */
  errors: string[];
  /** `warnings[].code`, in the order the envelope gives them. */
  warnings: string[];
}

export type RemovalCase = "a" | "b";
export type RemovalRun = "doctor" | "import" | "adopt" | "diff";

/** Case a: V1 dropped. Case b: V2, the head, dropped. Four runs each. */
export const REMOVAL: Record<RemovalCase, Record<RemovalRun, Expect>> = {
  a: {
    doctor: { exit: 2, errors: ["FILE_MISSING", "UNCOMMITTED"], warnings: [] },
    import: {
      exit: 2,
      errors: ["FILE_MISSING"],
      warnings: ["OUT_OF_BAND_PENDING"],
    },
    adopt: { exit: 2, errors: ["NOT_ADOPTABLE"], warnings: [] },
    diff: {
      exit: 2,
      errors: ["FILE_MISSING"],
      warnings: ["OUT_OF_BAND_PENDING"],
    },
  },
  b: {
    doctor: { exit: 2, errors: ["FILE_MISSING", "UNCOMMITTED"], warnings: [] },
    import: {
      exit: 2,
      errors: ["FILE_MISSING"],
      warnings: ["OUT_OF_BAND_PENDING"],
    },
    adopt: { exit: 2, errors: ["NOT_ADOPTABLE"], warnings: [] },
    diff: {
      exit: 2,
      errors: ["FILE_MISSING"],
      warnings: ["OUT_OF_BAND_PENDING"],
    },
  },
};

/** Per-run details that criterion 4 names. */
export const REMOVAL_DETAIL = {
  adoptMessage: "a deletion cannot be adopted",
  diffWarningMessage: "FILE_MISSING: a ledgered file is missing",
  /** The `field` on diff's FILE_MISSING error. */
  diffField: { a: "parent", b: "positions" } as Record<RemovalCase, string>,
};
