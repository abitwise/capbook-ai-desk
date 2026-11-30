// CAP-103 QE re-check (cap-103-qe2): ADR-0001 "YAML pass order", "Fail closed"
// (gf-arch73, G2-QE), widened past the 16 texts in yaml-fail-closed.test.ts.
// Under the same simulation (a yaml whose Composer keeps only the constructor's
// `onError`), parseBook must accept exactly the texts it accepts today: never
// accept a text refused today, never refuse one accepted today. The reason and
// line may differ under the simulation (yaml's own error list is not in offset
// order, and the parse no longer stops at the first error), so only ok-ness is
// compared; the rule is "refuse", not "refuse with today's reason". QE ran
// 83000 texts (seeds 1032 to 1034): 0 accepted under the simulation that are
// refused today, and 0 outcome differences on real yaml 2.9.1 between this
// head and the same build with the check removed. Seeds are recorded. Small
// texts only.
import fc from "fast-check";
import { Composer } from "yaml";
import { afterEach, describe, expect, it } from "vitest";
import { parseBook } from "../../../src/core/model/yaml.js";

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
function restore(): void {
  Reflect.deleteProperty(Composer.prototype, "onError");
}

const ch = fc.constantFrom;
const word = ch(
  "a",
  "k",
  "1",
  "~",
  "a b",
  "a#b",
  "a:b",
  "@",
  "\ufeff",
  "\u2028",
  "\t",
  "\x00",
);
const indic = ch(
  "[",
  "]",
  "{",
  "}",
  ",",
  ":",
  ": ",
  "- ",
  "? ",
  " #c",
  "&a ",
  "*a",
  "!a ",
  "|",
  "|2",
  "|-",
  ">1-",
  '"',
  "'",
  '"q"',
  "'s'",
  '"\\q"',
  '"a\nb"',
);
const ws = ch(" ", "  ", "\t", "\n", "\n", "\r\n", "\r", "\n  ", "\n\t");
const docm = ch(
  "---\n",
  "...\n",
  "--- ",
  "%YAML 1.2\n",
  "%YAML 2.0\n",
  "%TAG ! !x\n",
  "%FOO\n",
  "--- [\n",
);
const tokens = fc
  .array(
    fc.oneof(
      { arbitrary: word, weight: 3 },
      { arbitrary: indic, weight: 4 },
      { arbitrary: ws, weight: 4 },
      { arbitrary: docm, weight: 1 },
    ),
    { minLength: 1, maxLength: 24 },
  )
  .map((a) => a.join(""));
const lineAtom = ch(
  "a: 1",
  "- x",
  "k:",
  "  v",
  " odd",
  "\tt: 1",
  "? k",
  ": v",
  "- - z",
  "a: b: c",
  "x",
  "*a",
  "&a x",
  "!t v",
  "# c",
  "",
  "---",
  "...",
  "%YAML 1.2",
  "[a,",
  "  b]",
  "{a: [",
  "]}",
  "k: |2",
  "k: |0",
  "- |",
  "   text",
  '"multi',
  ' line"',
  "a: 1",
  "a: 2",
  "? - a",
);
const lines = fc
  .tuple(
    fc.array(lineAtom, { minLength: 1, maxLength: 12 }),
    ch("\n", "\r\n", "\r"),
  )
  .map(([ls, nl]) => ls.join(nl) + nl);

function okness(t: string): boolean {
  return parseBook(t).ok;
}

describe("fail closed, QE: under the simulated yaml parseBook accepts exactly what it accepts today (gf-arch73)", () => {
  afterEach(restore);

  for (const [name, gen, seed] of [
    ["tokens", tokens, 10341],
    ["lines", lines, 10342],
  ] as const) {
    it(`${name} (seed ${String(seed)}, 3000 texts)`, () => {
      fc.assert(
        fc.property(gen, (t) => {
          restore();
          const today = okness(t);
          ignoreLaterOnError();
          try {
            expect(okness(t), JSON.stringify(t)).toBe(today);
          } finally {
            restore();
          }
        }),
        { seed, numRuns: 3000 },
      );
    }, 120_000);
  }
});
