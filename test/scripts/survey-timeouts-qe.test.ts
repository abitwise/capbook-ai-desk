// CAP-112 QE: the edges of scripts/survey-timeouts.mjs that the engineer's tests leave
// open. Parse: the count check fails closed on a case line the describe stack cannot
// place (R-112-1), and describe paths stay right across depth changes and files. Join:
// the R-140-2 class inside one describe, the template form of the hidden row, literal
// placeholders outside `.each`, the threshold boundary, and the call forms the suite
// uses. Synthetic text only: logs and sources are written into a temp directory, never
// as files under test/, and no child process starts.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { joinRows, main, parseLog } from "../../scripts/survey-timeouts.mjs";

type Row = Parameters<typeof joinRows>[0][number];

const dir = mkdtempSync(join(tmpdir(), "capdesk-survey-qe-"));
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

/** Writes `text` under the temp tree and returns its name relative to the tree. */
function put(name: string, text: string): string {
  const file = join(dir, name);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, text);
  return name;
}

const row = (
  file: string,
  describePath: string[],
  title: string,
  ms = 3000,
  project = "light",
): Row => ({
  leg: "L",
  project,
  file,
  describe: describePath,
  title,
  ms,
  status: "passed",
});

function verdicts(rows: Row[], threshold = 2500): string[] {
  const result = joinRows(rows, dir, threshold);
  expect(result.code).toBe(0);
  return result.stdout
    .trimEnd()
    .split("\n")
    .filter((l) => l.includes("\t"))
    .map((l) => l.split("\t")[4] ?? "");
}

const parsed = (text: string) => {
  const p = parseLog(text, "x");
  return {
    rows: p.rows.map((r) => [
      r.project,
      r.file,
      r.describe,
      r.title,
      r.ms,
      r.status,
    ]),
    files: p.files,
    durationLines: p.durationLines,
    unplaced: p.unplaced,
  };
};

describe("QE parse: the count check fails closed (R-112-1)", () => {
  it("a case line deeper than the describe stack (its suite line missing) is unplaced, and parse exits 1", () => {
    const text =
      " ✓  light  f.test.ts (1 test) 400ms\n   ✓ top (1)\n       ✓ deep case 400ms\n";
    expect(parsed(text)).toEqual({
      rows: [],
      files: 1,
      durationLines: 2,
      unplaced: ["line 3: ✓ deep case 400ms"],
    });
    const log = join(dir, "deep.log");
    writeFileSync(log, text);
    const result = main(["parse", log, "--leg", "x"]);
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain(
      "count check: 0 case rows + 1 file lines != 2 raw lines ending in a duration: MISMATCH",
    );
    expect(result.stderr).toContain("unplaced line 3: ✓ deep case 400ms");
  });

  it("a case line before any file line is unplaced, never a row", () => {
    expect(parsed("   ✓ orphan 400ms\n").unplaced).toEqual([
      "line 1: ✓ orphan 400ms",
    ]);
    expect(parsed("   ✓ orphan 400ms\n").rows).toEqual([]);
  });

  it("a node warning that ends in a duration fails the check, named by its line", () => {
    const p = parsed(
      " ✓  light  f.test.ts (1 test) 400ms\n(node:7) Warning: slow 300ms\n",
    );
    expect(p.rows).toEqual([]);
    expect(p.unplaced).toEqual(["line 2: (node:7) Warning: slow 300ms"]);
  });
});

describe("QE parse: describe paths across depth changes and files", () => {
  it("a sibling suite replaces its depth, a return to depth 0 empties the path, and a new file starts clean", () => {
    const text = [
      " ✓  light  f.test.ts (3 tests) 900ms",
      "   ✓ a (2)",
      "     ✓ b (1)",
      "       ✓ c1 300ms",
      "     ✓ b2 (1)",
      "       ✓ c2 310ms",
      "   ✓ top case 320ms",
      " ✓  light  g.test.ts (1 test) 330ms",
      "   ✓ g case 330ms",
      "",
    ].join("\n");
    const p = parsed(text);
    expect(p.rows).toEqual([
      ["light", "f.test.ts", ["a", "b"], "c1", 300, "passed"],
      ["light", "f.test.ts", ["a", "b2"], "c2", 310, "passed"],
      ["light", "f.test.ts", [], "top case", 320, "passed"],
      ["light", "g.test.ts", [], "g case", 330, "passed"],
    ]);
    expect(p.rows.length + p.files).toBe(p.durationLines);
  });

  it("a title holding '300ms' and '(2)' is a case; a suite whose name ends in 'ms' is a suite", () => {
    const text = [
      " ✓  light  f.test.ts (2 tests) 900ms",
      "   ✓ waits 300ms then (2) 1200ms",
      "   ✓ budget 5000ms (1)",
      "     ✓ inner 400ms",
      "",
    ].join("\n");
    const p = parsed(text);
    expect(p.rows).toEqual([
      ["light", "f.test.ts", [], "waits 300ms then (2)", 1200, "passed"],
      ["light", "f.test.ts", ["budget 5000ms"], "inner", 400, "passed"],
    ]);
    expect(p.unplaced).toEqual([]);
  });

  it("a byte-order mark before the first timestamp, a heavy label and a failed glyph are read", () => {
    const text =
      "\uFEFF2026-12-12T21:41:30.1000001Z  \u001b[31m×\u001b[39m  heavy  h.test.ts (1 test | 1 failed) 400ms\n" +
      "2026-12-12T21:41:31.1Z    \u001b[31m×\u001b[39m bad 400ms\n";
    const p = parsed(text);
    expect(p.rows).toEqual([["heavy", "h.test.ts", [], "bad", 400, "failed"]]);
    expect(p.rows.length + p.files).toBe(p.durationLines);
  });
});

describe("QE join: R-140-2 inside one describe path, never ok", () => {
  it("a literal call with a timeout and an undeclared .each that expands to its title, in one describe, are AMBIGUOUS", () => {
    const file = put(
      "coll.test.ts",
      `describe("D", () => {
  it("x 1", { timeout: 10_000 }, () => {});
  it.each([1])("x %d", () => {});
});
`,
    );
    expect(verdicts([row(file, ["D"], "x 1")])).toEqual([
      "AMBIGUOUS coll.test.ts:2,3",
    ]);
  });

  it("a bare '%s' .each beside a declared literal call (the manifest.test.ts:134,179 shape) is AMBIGUOUS with both lines", () => {
    const file = put(
      "bare.test.ts",
      `describe("the reader table", () => {
  it.each([["a", 1]])("%s", () => {});
  it("slow literal", () => {}, 60_000);
});
`,
    );
    expect(verdicts([row(file, ["the reader table"], "slow literal")])).toEqual(
      ["AMBIGUOUS bare.test.ts:2,3"],
    );
  });

  it("the hidden row in template form: an undeclared template title under another describe is UNDECLARED", () => {
    const file = put(
      "tpl.test.ts",
      `describe("A", () => {
  it("same 1 text", { timeout: 10_000 }, () => {});
});
describe("B", () => {
  for (const n of [1]) it(\`same \${n} text\`, () => {});
});
`,
    );
    expect(
      verdicts([
        row(file, ["B"], "same 1 text"),
        row(file, ["A"], "same 1 text"),
      ]),
    ).toEqual([
      "UNDECLARED tpl.test.ts:5",
      "ok 10_000 call line 2, options object",
    ]);
  });

  it("a placeholder in a plain title is literal text, not a pattern", () => {
    const file = put(
      "lit.test.ts",
      `it("%s literal", { timeout: 10_000 }, () => {});\n`,
    );
    expect(
      verdicts([row(file, [], "x literal"), row(file, [], "%s literal")]),
    ).toEqual([
      "UNJOINED no call matches file, describe path and title",
      "ok 10_000 call line 1, options object",
    ]);
  });

  it("a call registered from a helper outside the describe is UNJOINED, never ok", () => {
    const file = put(
      "helper.test.ts",
      `function shared() {
  it("h", { timeout: 10_000 }, () => {});
}
describe("X", () => {
  shared();
});
`,
    );
    expect(verdicts([row(file, ["X"], "h")])).toEqual([
      "UNJOINED no call matches file, describe path and title",
    ]);
  });
});

describe("QE join: the threshold boundary and the totals", () => {
  const file = put("edge.test.ts", `it("e", () => {});\n`);

  it("a light row at exactly N is joined and one at N - 1 is not; a heavy row at N is counted", () => {
    const result = joinRows(
      [
        row(file, [], "e", 2500),
        row(file, [], "e", 2499),
        row(file, [], "e", 2500, "heavy"),
      ],
      dir,
      2500,
    );
    expect(result.stdout).toBe(
      "L\tedge.test.ts\t2500ms\te\tUNDECLARED edge.test.ts:1\n" +
        "L: light rows at 2500 ms or more 1: ok 0, UNDECLARED 1, UNJOINED 0, AMBIGUOUS 0; heavy rows at 2500 ms or more (not joined) 1\n",
    );
  });

  it("a leg with no row at N still prints its totals line, all zero", () => {
    expect(joinRows([row(file, [], "e", 100)], dir, 2500).stdout).toBe(
      "L: light rows at 2500 ms or more 0: ok 0, UNDECLARED 0, UNJOINED 0, AMBIGUOUS 0; heavy rows at 2500 ms or more (not joined) 0\n",
    );
  });

  it("rows that are JSON but not row objects are refused with exit 2", () => {
    const rows = join(dir, "not-rows.jsonl");
    writeFileSync(rows, "{}\n[]\n");
    const result = main(["join", rows, "--src", dir]);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("is not JSON lines of rows");
  });
});

describe("QE join: the call and timeout forms the suite uses", () => {
  const conc = "concurrent";
  const file = put(
    "forms.test.ts",
    `const timeout = 10_000;
suite("S", () => {
  test.${conc}("c", { timeout: 11_000 }, () => {});
  test.${conc}.each([1])("ce %i", () => {});
  it.for([1])("f %i", () => {});
  it("short", { timeout }, () => {});
  it("keyed", { "timeout": 9_000 }, () => {});
  it(("paren"), () => {}, 8_000);
  describe.each([{ name: "a" }])("grp $name", () => {
    it("t", () => {});
  });
  describe("D", () => {
    it("in d", () => {});
  }, 7_000);
});
`,
  );

  it("suite, test, concurrent, .for, describe.each $name, shorthand and keyed options, a parenthesised title and a describe's trailing number", () => {
    expect(
      verdicts([
        row(file, ["S"], "c"),
        row(file, ["S"], "ce 1"),
        row(file, ["S"], "f 1"),
        row(file, ["S"], "short"),
        row(file, ["S"], "keyed"),
        row(file, ["S"], "paren"),
        row(file, ["S", "grp a"], "t"),
        row(file, ["S", "D"], "in d"),
      ]),
    ).toEqual([
      "ok 11_000 call line 3, options object",
      "UNDECLARED forms.test.ts:4",
      "UNDECLARED forms.test.ts:5",
      "ok timeout call line 6, options object",
      "ok 9_000 call line 7, options object",
      "ok 8_000 call line 8, trailing argument",
      "UNDECLARED forms.test.ts:10",
      'ok 7_000 describe "D" line 12, trailing argument',
    ]);
  });
});
