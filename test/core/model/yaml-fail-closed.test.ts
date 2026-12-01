// CAP-103 (gf-arch73, CAP-103 QE G2-QE): ADR-0001 "YAML pass order", "Fail
// closed". Part f replaces yaml's private Composer error callback. This test
// simulates a yaml release whose Composer ignores every later assignment to
// `onError` (a #private field or a closure bound in the constructor): the
// constructor's own callback stays, so yaml records its errors and warnings on
// the document again, and part f never stops. parseBook must then refuse every
// text with today's reason and line (doc.errors before doc.warnings, the line
// from pos[0]), never accept it. QE's 16 texts (note dbaecaa6); 8 of them were
// accepted under the simulation before the check. Small texts only.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Composer } from "yaml";
import { parseBook } from "../../../src/core/model/yaml.js";

const INVALID = "the file is not valid YAML";

// Each text with parseBook's result on yaml 2.9.1 today (the callback live).
const TODAY: [string, unknown][] = [
  ["a: 1\n b: 2\n", { ok: false, reason: INVALID, line: 1 }],
  ["k: 'x\n", { ok: false, reason: INVALID, line: 2 }],
  ['k: "x\n', { ok: false, reason: INVALID, line: 2 }],
  [
    "a: *b\n",
    { ok: false, reason: "YAML aliases (*name) are not allowed", line: 1 },
  ],
  [
    "k: !foo x\n",
    { ok: false, reason: "explicit YAML tags are not allowed", line: 1 },
  ],
  ["%YAML 1.2\na: 1\n", { ok: false, reason: INVALID, line: 2 }],
  ["k: [a\n", { ok: false, reason: INVALID, line: 2 }],
  ["a:\n- b\n c\n", { ok: true, value: { a: ["b c"] } }],
  [
    "? a\n? a\n",
    { ok: false, reason: "a key appears twice in one map", line: 2 },
  ],
  [
    "k: v\n...\nx\n",
    {
      ok: false,
      reason: "the file holds more than one YAML document",
      line: 3,
    },
  ],
  ["a: b: c\n", { ok: false, reason: INVALID, line: 1 }],
  ["- a\nb: 1\n", { ok: false, reason: INVALID, line: 2 }],
  ["k: |0\n x\n", { ok: false, reason: INVALID, line: 1 }],
  ["\ta: 1\n", { ok: false, reason: INVALID, line: 1 }],
  [
    "a: 1\na: 2\n",
    { ok: false, reason: "a key appears twice in one map", line: 2 },
  ],
  ["a: 1\n", { ok: true, value: { a: 1 } }],
];

/** A yaml whose Composer keeps only the constructor's `onError`. */
function ignoreLaterOnError(): void {
  Object.defineProperty(Composer.prototype, "onError", {
    configurable: true,
    get(this: { kept?: unknown }) {
      return this.kept;
    },
    set(this: { kept?: unknown }, f: unknown) {
      if (this.kept === undefined) this.kept = f;
    },
  });
}

describe("fail closed when yaml stops reading part f's callback (gf-arch73)", () => {
  it("today: every text gives its pinned result", () => {
    for (const [text, want] of TODAY)
      expect(parseBook(text), text).toEqual(want);
  });

  describe("under the simulated yaml", () => {
    beforeEach(ignoreLaterOnError);
    afterEach(() => {
      Reflect.deleteProperty(Composer.prototype, "onError");
    });

    it("premise: a later assignment to onError is ignored", () => {
      const composer = new Composer();
      const own = (composer as unknown as { onError: unknown }).onError;
      expect(typeof own).toBe("function");
      (composer as unknown as { onError: unknown }).onError = () => undefined;
      expect((composer as unknown as { onError: unknown }).onError).toBe(own);
    });

    it("every text still gives today's reason and line", () => {
      expect(TODAY.map(([text]) => [text, parseBook(text)])).toEqual(TODAY);
    });
  });
});
