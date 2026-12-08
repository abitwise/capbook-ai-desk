// CAP-010 T3: the policy check, stages S1 to S4 (ADR-0026 gf-arch25 item 7), the
// 200 cap with the total (ADR-0007 gf-arch18), hostile YAML (NFR-14) and the
// gf-arch25 case table. Every escape is written visibly (CAP-058).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkPolicyFile } from "../../../src/core/policy/check.js";
import { tempDir } from "../../helpers/book.js";
import { basePolicy, fixture, policyText } from "../../helpers/policy.js";

type P = Record<string, unknown>;

/** A book dir holding instruments.yaml, and a policy file `p.yaml` beside it. */
function setup(policy: string, instruments: unknown = []) {
  const root = tempDir();
  writeFileSync(
    path.join(root, "instruments.yaml"),
    typeof instruments === "string" ? instruments : JSON.stringify(instruments),
  );
  const file = path.join(root, "p.yaml");
  writeFileSync(file, policy);
  return checkPolicyFile(root, "p.yaml", file);
}

const codes = (r: ReturnType<typeof setup>) =>
  r.ok ? [] : r.errors.map((e) => [e.code, e.field ?? null]);

const inst = (id: string, sleeve?: string) => ({
  id,
  name: "synthetic",
  type: "etf",
  currency: "EUR",
  ...(sleeve === undefined ? {} : { sleeve }),
});

const MASTER = [
  inst("ETF-WORLD", "core-etf"),
  inst("ETF-EM", "core-etf"),
  inst("ETF-BOND", "bonds"),
];

describe("the gf-arch25 case table (ADR-0026)", () => {
  it("an empty file is VALUE_INVALID with file p.yaml and no field", () => {
    const r = setup("");
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toEqual([
      {
        code: "VALUE_INVALID",
        message: "the policy file is not a YAML map",
        file: "p.yaml",
        hint: "correct the value",
      },
    ]);
    expect(r.total).toBe(1);
  });

  it("drift_band: null is VALUE_MISSING at drift_band", () => {
    expect(
      codes(setup(policyText({ ...basePolicy(), drift_band: null }))),
    ).toEqual([["VALUE_MISSING", "drift_band"]]);
  });

  it("monitoring: with nothing after it passes and lists the 2 monitoring defaults", () => {
    const text = `${fixture("defaults-omitted.yaml")}monitoring:\n`.replace(
      "cash: { floor: 0.05 }",
      "cash: { floor: 0.05, excess_must_be_labelled: false }",
    );
    const r = setup(text);
    expect(r.ok && r.defaultsApplied).toEqual([
      "monitoring.stale_positions_days",
      "monitoring.stale_price_days",
    ]);
  });

  it('sleeves[0].target: "0.5" is VALUE_INVALID and no range error', () => {
    const p = basePolicy();
    (p.sleeves as P[])[0] = { id: "growth", target: "0.5" };
    expect(codes(setup(policyText(p)))).toEqual([
      ["VALUE_INVALID", "sleeves[0].target"],
    ]);
  });

  it("a schema fault and a targets sum fault in one file give the schema fault only", () => {
    const p = {
      ...basePolicy(),
      sleeves: [{ id: "a", target: 0.5 }],
      extra: 1,
    };
    expect(codes(setup(policyText(p)))).toEqual([["VALUE_INVALID", "extra"]]);
  });

  it("C5: a hand-edited instruments.yaml failing its schema plus a duplicate sleeve id gives only FILE_MODIFIED, total 1", () => {
    const p = {
      ...basePolicy(),
      sleeves: [
        { id: "a", target: 0.5 },
        { id: "a", target: 0.5 },
      ],
    };
    const r = setup(policyText(p), [{ id: "lower" }]);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the instrument master does not fit the instruments schema",
        file: "instruments.yaml",
        hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
      },
    ]);
    expect(r.total).toBe(1);
  });

  it("C5: a missing instruments.yaml is FILE_MISSING, total 1", () => {
    const root = tempDir();
    const file = path.join(root, "p.yaml");
    writeFileSync(file, policyText());
    const r = checkPolicyFile(root, "p.yaml", file);
    expect(codes(r)).toEqual([["FILE_MISSING", null]]);
    expect(!r.ok && r.total).toBe(1);
  });

  it("C4 setup: an instrument whose sleeve the policy lacks is SLEEVE_IN_USE at [i].sleeve, with the pair in sleevesInUse", () => {
    const r = setup(policyText(), [
      inst("A", "growth"),
      inst("B"),
      inst("C", "equity-wrold"),
    ]);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toEqual([
      {
        code: "SLEEVE_IN_USE",
        message: "an instrument names a sleeve this policy does not have",
        file: "instruments.yaml",
        field: "[2].sleeve",
        hint: "add the sleeve to the policy, or give the instrument a sleeve of this policy",
      },
    ]);
    expect(r.sleevesInUse).toEqual([
      { instrument: "C", sleeve: "equity-wrold" },
    ]);
  });
});

describe("S1 and S2", () => {
  it("S1: a missing file is exactly one INPUT_FILE_UNREADABLE, total 1", () => {
    const root = tempDir();
    const r = checkPolicyFile(root, "nope.yaml", path.join(root, "nope.yaml"));
    expect(codes(r)).toEqual([["INPUT_FILE_UNREADABLE", null]]);
    expect(!r.ok && r.errors[0].file).toBe("nope.yaml");
    expect(!r.ok && r.total).toBe(1);
  });

  it("S1: a directory is INPUT_FILE_NOT_REGULAR", () => {
    const root = tempDir();
    mkdirSync(path.join(root, "d"));
    expect(codes(checkPolicyFile(root, "d", path.join(root, "d")))).toEqual([
      ["INPUT_FILE_NOT_REGULAR", null],
    ]);
  });

  it.each<[string, string, number | undefined, string]>([
    [
      "invalid UTF-8",
      "a: \u00ff",
      undefined,
      "the policy file is not valid UTF-8",
    ],
    [
      "a custom tag",
      "schema: 1\nbase_currency: !foo EUR\n",
      2,
      "the policy file is not valid YAML: explicit YAML tags are not allowed",
    ],
    [
      "!!binary",
      "schema: 1\nx: !!binary aGk=\n",
      2,
      "the policy file is not valid YAML: explicit YAML tags are not allowed",
    ],
    [
      "a merge key",
      "a: &x {b: 1}\nc:\n  <<: *x\n",
      3,
      "the policy file is not valid YAML: merge keys (<<) are not allowed",
    ],
    [
      "a duplicate key",
      "schema: 1\nschema: 1\n",
      2,
      "the policy file is not valid YAML: a key appears twice in one map",
    ],
    [
      "two documents",
      "schema: 1\n---\nschema: 1\n",
      2,
      "the policy file is not valid YAML: the file holds more than one YAML document",
    ],
    [
      "one alias (gf-arch42)",
      "a: &v [1]\nb: *v\n",
      2,
      "the policy file is not valid YAML: YAML aliases (*name) are not allowed",
    ],
    [
      "an unpaired surrogate escape (CAP-072)",
      'schema: 1\nbase_currency: "\\uD800"\n',
      2,
      "the policy file is not valid YAML: a string holds an unpaired surrogate escape",
    ],
  ])(
    "S2: %s is exactly one YAML_MALFORMED with its line and no field",
    (_, text, line, message) => {
      const bytes =
        text === "a: \u00ff" ? Buffer.from([0x61, 0x3a, 0x20, 0xff]) : text;
      const root = tempDir();
      const file = path.join(root, "p.yaml");
      writeFileSync(file, bytes);
      const r = checkPolicyFile(root, "p.yaml", file);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.errors).toEqual([
        {
          code: "YAML_MALFORMED",
          message,
          file: "p.yaml",
          ...(line === undefined ? {} : { line }),
          hint: "write one YAML 1.2 document with unique keys and no tags, merge keys or aliases",
        },
      ]);
      expect(r.total).toBe(1);
    },
  );
});

describe("S4 rules, in rule order and document order", () => {
  it("D1 to D5 together, in rule order", () => {
    const p = {
      ...basePolicy(),
      sleeves: [
        {
          id: "a",
          target: 0.5,
          vehicles: [{ instrument: "ETF-WORLD", weight: 0.5 }],
        },
        { id: "a", target: 0.4, vehicles: [{ instrument: "NOPE", weight: 1 }] },
        { id: "b", target: 0.2 },
        { id: "a", target: 0 },
      ],
    };
    const r = setup(policyText(p), [
      inst("ETF-WORLD", "a"),
      inst("X", "zz"),
      inst("Y", "b"),
    ]);
    expect(codes(r)).toEqual([
      ["VALUE_INVALID", "sleeves[1].id"],
      ["VALUE_INVALID", "sleeves[3].id"],
      ["VALUE_INVALID", "sleeves[].target"],
      ["VALUE_INVALID", "sleeves[0].vehicles[].weight"],
      ["INSTRUMENT_UNKNOWN", "sleeves[1].vehicles[0].instrument"],
      ["SLEEVE_IN_USE", "[1].sleeve"],
    ]);
    expect(!r.ok && r.errors[0].message).toBe(
      "the sleeve id repeats sleeves[0].id",
    );
    expect(!r.ok && r.total).toBe(6);
  });

  it("criterion 1: targets summing to 0.95 name sleeves[].target", () => {
    const p = {
      ...basePolicy(),
      sleeves: [
        { id: "a", target: 0.6 },
        { id: "b", target: 0.35 },
      ],
    };
    expect(codes(setup(policyText(p)))).toEqual([
      ["VALUE_INVALID", "sleeves[].target"],
    ]);
  });

  it("an empty sleeves list fails the targets sum; an empty vehicles list fails its weights sum", () => {
    expect(codes(setup(policyText({ ...basePolicy(), sleeves: [] })))).toEqual([
      ["VALUE_INVALID", "sleeves[].target"],
    ]);
    const p = {
      ...basePolicy(),
      sleeves: [{ id: "a", target: 1, vehicles: [] }],
    };
    expect(codes(setup(policyText(p)))).toEqual([
      ["VALUE_INVALID", "sleeves[0].vehicles[].weight"],
    ]);
  });

  it.each([
    [1 - 0.5e-9, true],
    [1 + 0.5e-9, true],
    [1 - 2e-9, false],
    [1 + 2e-9, false],
  ])(
    "boundaries: a single target %d passes is %s; the same for a single weight",
    (x, pass) => {
      const t = setup(
        policyText({
          ...basePolicy(),
          sleeves: [
            { id: "a", target: Math.min(x, 1) },
            { id: "b", target: Math.max(x - 1, 0) },
          ],
        }),
      );
      expect(t.ok).toBe(pass);
      const w = setup(
        policyText({
          ...basePolicy(),
          sleeves: [
            {
              id: "a",
              target: 1,
              vehicles: [
                { instrument: "ETF-WORLD", weight: Math.min(x, 1) },
                { instrument: "ETF-EM", weight: Math.max(x - 1, 0) },
              ],
            },
          ],
        }),
        [inst("ETF-WORLD", "a"), inst("ETF-EM", "a")],
      );
      expect(w.ok).toBe(pass);
    },
  );

  it("the valid fixture passes against its master", () => {
    const r = setup(fixture("valid.yaml"), MASTER);
    expect(r.ok).toBe(true);
    expect(r.ok && r.warnings).toEqual([]);
  });
});

describe("the cap (ADR-0007 gf-arch18, criterion 13)", () => {
  it("250 sleeves with target 2 keep sleeves[0].target..sleeves[199].target, total 250", () => {
    const sleeves = Array.from({ length: 250 }, (_, i) => ({
      id: `s${i}`,
      target: 2,
    }));
    const r = setup(policyText({ ...basePolicy(), sleeves }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.map((e) => e.field)).toEqual(
      Array.from({ length: 200 }, (_, i) => `sleeves[${i}].target`),
    );
    expect(r.total).toBe(250);
  });

  it("sleevesInUse follows the kept errors: entries after the cut are dropped", () => {
    const sleeves = Array.from({ length: 199 }, (_, i) => ({
      id: `s${i}`,
      target: i === 0 ? 1 : 0,
    }));
    const dup = [...sleeves, { id: "s0", target: 0 }];
    const master = [inst("A", "x1"), inst("B", "x2"), inst("C", "x3")];
    const r = setup(
      policyText({
        ...basePolicy(),
        sleeves: [
          ...dup,
          ...Array.from({ length: 198 }, () => ({ id: "s1", target: 0 })),
        ],
      }),
      master,
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toHaveLength(200);
    expect(r.errors.filter((e) => e.code === "SLEEVE_IN_USE")).toHaveLength(1);
    expect(r.sleevesInUse).toEqual([{ instrument: "A", sleeve: "x1" }]);
    expect(r.total).toBe(199 + 3);
  });

  it("one fault gives total 1", () => {
    const r = setup(policyText({ ...basePolicy(), x: 1 }));
    expect(!r.ok && r.total).toBe(1);
  });
});

describe("EXCESS_LABELS_UNAVAILABLE (ADR-0017)", () => {
  it("cash.excess_must_be_labelled: true passes with the warning", () => {
    const p = {
      ...basePolicy(),
      cash: { floor: 0.05, excess_must_be_labelled: true },
    };
    const r = setup(policyText(p));
    expect(r.ok).toBe(true);
    expect(r.ok && r.warnings).toEqual([
      {
        code: "EXCESS_LABELS_UNAVAILABLE",
        message:
          "cash excess labels arrive in M1; until then any excess cash is reported as a breach",
        file: "p.yaml",
        field: "cash.excess_must_be_labelled",
      },
    ]);
  });
});
