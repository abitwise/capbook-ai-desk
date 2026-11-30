// CAP-093 QE (cap-093-qe), ADR-0001 "YAML duplicate keys (R2)": two gaps in the
// engineer's guards.
// Q1, Q2: yaml 2.9.1 checks a flow-map key for a duplicate only AFTER it has
// composed that key's value (resolve-flow-collection.js), so when the value
// holds a duplicate of its own on a later line, yaml reported that inner key
// first. The R2 rule reports the clashing key with the smallest offset (the
// outer key), so the line is earlier than yaml's. Refused either way, same
// reason; the H3 property cannot see it, because its flow maps sit on one line.
// Q2 is the differential over multi-line block and flow maps: parseBook's line
// is the smallest line of all of yaml's DUPLICATE_KEY errors, which is the R2
// rule exactly. Q1 and Q2 are red at the branch base (yaml's own line).
// Q3: the counting getter of criterion 4 (i) is met by a quadratic pass that
// reads each key value once into an array and then compares the array pairwise
// (measured: L1, L2, L4, L5 and H3 all green, L5 12 s, 1 MiB 50 s, 2 MiB over
// 60 s). A child with a kill timer on a 2 MiB flat map of scalar keys fails
// such a pass without asserting wall time (measured here: 1.3 s). Red at the
// branch base (yaml's own check is quadratic too).
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseDocument, visit } from "yaml";
import { parseBook } from "../../../src/core/model/yaml.js";

const DUP = "a key appears twice in one map";
const OPTIONS = { schema: "core", version: "1.2", merge: false } as const;

describe("Q1: a flow-map duplicate whose value holds a later duplicate (R2 smallest offset)", () => {
  it.each([
    // [text, parseBook's line (R2), yaml 2.9.1's line for the record]
    ["{a: 1, a: {b: 1,\n b: 2}}\n", 1, 2],
    ["{a: 1,\n a: [{b: 1,\n b: 2}]}\n", 2, 3],
    ["[{a: 1, a: {b: 1,\n b: 2}}]\n", 1, 2],
    ["x: {a: 1, a: {b: 1,\n b: 2}}\n", 1, 2],
  ] as [string, number, number][])(
    "%j gives the duplicate reason at line %i (yaml gave %i)",
    (text, line) => {
      expect(parseBook(text)).toEqual({ ok: false, reason: DUP, line });
    },
  );

  it("a block map checks the key before its value, so yaml's line and R2's agree", () => {
    expect(parseBook("a: 1\na: {b: 1,\n  b: 2}\n")).toEqual({
      ok: false,
      reason: DUP,
      line: 2,
    });
  });
});

const POOL = [
  "a",
  '"a"',
  "'a'",
  "1",
  '"1"',
  "1.0",
  "0x1",
  "-0",
  "0",
  '"0"',
  "true",
  "True",
  '"true"',
  "~",
  "null",
  '""',
  '"null"',
  ".nan",
  '"NaN"',
  "1e3",
  '"1000"',
];

const key = fc
  .tuple(fc.boolean(), fc.constantFrom(...POOL))
  .map(([anchored, k]) => (anchored ? `&x ${k}` : k));

/** A flow map; a pair may start on a new line, indented by `ind`. */
function flowMap(depth: number, ind: string): fc.Arbitrary<string> {
  return fc
    .array(fc.tuple(key, flowValue(depth, ind), fc.boolean()), {
      minLength: 1,
      maxLength: 4,
    })
    .map(
      (pairs) =>
        "{" +
        pairs
          .map(
            ([k, v, newline], i) =>
              (i === 0 ? "" : newline ? `,\n${ind}` : ", ") + `${k}: ${v}`,
          )
          .join("") +
        "}",
    );
}

function flowValue(depth: number, ind: string): fc.Arbitrary<string> {
  return depth <= 0
    ? fc.constant("v")
    : fc.oneof(fc.constant("v"), flowMap(depth - 1, ind));
}

/** A block map at `indent` spaces; values are scalars, flow maps or block maps. */
function blockMap(indent: number, depth: number): fc.Arbitrary<string> {
  const pad = " ".repeat(indent);
  const inner = " ".repeat(indent + 2);
  const value: fc.Arbitrary<string> =
    depth <= 0
      ? fc.oneof(
          fc.constant(" v"),
          flowMap(2, inner).map((m) => ` ${m}`),
        )
      : fc.oneof(
          fc.constant(" v"),
          flowMap(2, inner).map((m) => ` ${m}`),
          blockMap(indent + 2, depth - 1).map((m) => `\n${m}`),
        );
  return fc
    .array(fc.tuple(key, value, fc.boolean()), { minLength: 1, maxLength: 4 })
    .map((pairs) =>
      pairs
        .map(([k, v, explicit]) =>
          explicit ? `${pad}? ${k}\n${pad}:${v}` : `${pad}${k}:${v}`,
        )
        .join("\n"),
    );
}

const file = fc.oneof(
  blockMap(0, 2).map((m) => `${m}\n`),
  flowMap(2, "  ").map((m) => `${m}\n`),
);

/** The number of own keys of every plain object in a toJS value. */
function jsKeys(v: unknown): number {
  if (v === null || typeof v !== "object") return 0;
  const values = Object.values(v as Record<string, unknown>);
  const own = Array.isArray(v) ? 0 : values.length;
  return values.reduce<number>((n, x) => n + jsKeys(x), own);
}

describe("Q2: the duplicate pass over multi-line block and flow maps (R2 rule against yaml's errors)", () => {
  it("parseBook's line is the smallest line of yaml's DUPLICATE_KEY errors; 0 counterexamples", () => {
    const seen = { duplicate: 0, composeOrder: 0, accepted: 0 };
    fc.assert(
      fc.property(file, (text) => {
        const strict = parseDocument(text, { ...OPTIONS, uniqueKeys: true });
        const loose = parseDocument(text, { ...OPTIONS, uniqueKeys: false });
        if (loose.errors.length > 0 || loose.warnings.length > 0) return;
        const result = parseBook(text);
        const lines = strict.errors
          .filter((e) => e.code === "DUPLICATE_KEY")
          .map((e) => e.linePos?.[0].line ?? 0);
        if (lines.length > 0) {
          seen.duplicate++;
          const line = Math.min(...lines);
          if (strict.errors[0]?.linePos?.[0].line !== line) {
            seen.composeOrder++;
          }
          expect(result).toEqual({ ok: false, reason: DUP, line });
          return;
        }
        if (!result.ok) {
          expect(result.reason).not.toBe(DUP);
          return;
        }
        seen.accepted++;
        let pairs = 0;
        visit(loose, {
          Pair() {
            pairs++;
          },
        });
        expect(jsKeys(result.value)).toBe(pairs);
      }),
      { seed: 9393, numRuns: 2000 },
    );
    console.info(
      `Q2: ${String(seen.duplicate)} duplicate files (${String(seen.composeOrder)} where yaml's first error was not the smallest line), ${String(seen.accepted)} accepted`,
    );
    expect(seen.duplicate).toBeGreaterThan(300);
    expect(seen.accepted).toBeGreaterThan(100);
    // The class of Q1 is reached, so the smallest-line oracle is not vacuous.
    expect(seen.composeOrder).toBeGreaterThan(0);
  }, 60_000);
});

describe("Q3: no quadratic pass on scalar keys, by a kill timer (criterion 4, R2)", () => {
  const dist = fileURLToPath(
    new URL("../../../dist/core/model/yaml.js", import.meta.url),
  );

  /** About 2 MiB of distinct scalar keys `k0: 0` ... (200752 keys). */
  function flat2MiB(): string {
    const parts: string[] = [];
    let length = 0;
    for (let i = 0; length < 2 * 1024 * 1024; i++) {
      const line = `k${String(i)}: 0\n`;
      parts.push(line);
      length += line.length;
    }
    return parts.join("");
  }

  function inChild(text: string) {
    const script = `
      const { readFileSync } = await import("node:fs");
      const { parseBook } = await import(${JSON.stringify(dist)});
      const text = readFileSync(0, "utf8");
      const t0 = Date.now();
      const r = parseBook(text);
      console.log(JSON.stringify({ r: r.ok ? { ok: true } : r, ms: Date.now() - t0 }));
    `;
    const child = spawnSync(
      process.execPath,
      ["--max-old-space-size=1024", "--input-type=module", "-e", script],
      { encoding: "utf8", input: text, timeout: 30_000 },
    );
    expect(child.signal, child.stderr).toBeNull();
    expect(child.status, child.stderr).toBe(0);
    return JSON.parse(child.stdout) as { r: unknown; ms: number };
  }

  it("200752 distinct keys parse ok in a child killed after 30 s", () => {
    const out = inChild(flat2MiB());
    console.info(`Q3 distinct: ${String(out.ms)} ms`);
    expect(out.r).toEqual({ ok: true });
  }, 60_000);

  it("the same keys with k0 repeated last give the duplicate at the last line, in a child killed after 30 s", () => {
    const text = flat2MiB() + "k0: 1\n";
    const out = inChild(text);
    console.info(`Q3 duplicate: ${String(out.ms)} ms`);
    expect(out.r).toEqual({
      ok: false,
      reason: DUP,
      line: text.split("\n").length - 1,
    });
  }, 60_000);
});
