// CAP-093 criterion 3 (ADR-0001 "YAML duplicate keys (R2)"): parseBook's own
// duplicate pass refuses exactly what yaml's uniqueKeys check refused, at the
// same line, over small block and flow maps from look-alike keys. Raw yaml is
// the test-side oracle, not a second production path. The pool has no empty
// key: there the line follows ADR-0001 exception (3), not yaml (gf-arch59).
// (a) and (a') are guards; (b) is red at the branch base (toJS drops a K2 key).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseDocument, visit } from "yaml";
import { parseBook } from "../../../src/core/model/yaml.js";

const DUP = "a key appears twice in one map";
const OPTIONS = { schema: "core", version: "1.2", merge: false } as const;
const POOL = [
  "a",
  '"a"',
  "'a'",
  "1",
  '"1"',
  "1.0",
  "0x1",
  "0o1",
  "+1",
  "-0",
  "0",
  '"0"',
  "true",
  "True",
  '"true"',
  "false",
  '"false"',
  "~",
  "null",
  "Null",
  '""',
  "''",
  '"null"',
  ".nan",
  ".NaN",
  '"NaN"',
  ".inf",
  '"Infinity"',
  "-.inf",
  "1e3",
  '"1000"',
];

const key = fc
  .tuple(fc.boolean(), fc.constantFrom(...POOL))
  .map(([anchored, k]) => (anchored ? `&x ${k}` : k));

function flowMap(depth: number): fc.Arbitrary<string> {
  return fc
    .array(fc.tuple(key, value(depth)), { minLength: 1, maxLength: 4 })
    .map((pairs) => `{${pairs.map(([k, v]) => `${k}: ${v}`).join(", ")}}`);
}

function value(depth: number): fc.Arbitrary<string> {
  return depth <= 0
    ? fc.constant("v")
    : fc.oneof(fc.constant("v"), flowMap(depth - 1));
}

const blockMap = fc
  .array(fc.tuple(key, value(2), fc.boolean()), { minLength: 1, maxLength: 5 })
  .map(
    (pairs) =>
      pairs
        .map(([k, v, explicit]) => (explicit ? `? ${k}\n: ${v}` : `${k}: ${v}`))
        .join("\n") + "\n",
  );

const file = fc.oneof(
  blockMap,
  flowMap(2).map((m) => `${m}\n`),
);

/** The number of own keys of every plain object in a toJS value. */
function jsKeys(v: unknown): number {
  if (v === null || typeof v !== "object") return 0;
  const values = Object.values(v as Record<string, unknown>);
  const own = Array.isArray(v) ? 0 : values.length;
  return values.reduce<number>((n, x) => n + jsKeys(x), own);
}

describe("parseBook's duplicate pass against yaml's uniqueKeys check (criterion 3)", () => {
  it(
    "H3: 0 counterexamples over 3000 seeded files",
    { timeout: 30_000 },
    () => {
      const seen = { duplicate: 0, accepted: 0 };
      fc.assert(
        fc.property(file, (text) => {
          const strict = parseDocument(text, { ...OPTIONS, uniqueKeys: true });
          const loose = parseDocument(text, { ...OPTIONS, uniqueKeys: false });
          const first = strict.errors[0] ?? strict.warnings[0];
          const looseClean =
            loose.errors.length === 0 && loose.warnings.length === 0;
          const result = parseBook(text);
          // (a) yaml's duplicate, alone, gives ours at the same line.
          if (first?.code === "DUPLICATE_KEY" && looseClean) {
            seen.duplicate++;
            expect(result).toEqual({
              ok: false,
              reason: DUP,
              line: first.linePos?.[0].line,
            });
          }
          // (a') a file yaml accepts is never refused as a duplicate.
          if (first === undefined && !result.ok) {
            expect(result.reason).not.toBe(DUP);
          }
          // (b) an accepted file keeps one JS key per pair.
          if (result.ok) {
            seen.accepted++;
            let pairs = 0;
            visit(loose, {
              Pair() {
                pairs++;
              },
            });
            expect(jsKeys(result.value)).toBe(pairs);
          }
        }),
        { seed: 93, numRuns: 3000 },
      );
      console.info(
        `H3: ${String(seen.duplicate)} duplicate files, ${String(seen.accepted)} accepted`,
      );
      // The property is not vacuous: both branches ran many times.
      expect(seen.duplicate).toBeGreaterThan(300);
      expect(seen.accepted).toBeGreaterThan(300);
    },
  );
});
