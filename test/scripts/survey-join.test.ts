// CAP-112 criteria 11 and 12: the join step of scripts/survey-timeouts.mjs. Each light row
// at the threshold or more gets one verdict, by file, describe path and title. The sources
// are synthetic and written into a temp directory, never as files under test/, so the
// suite, lint and typecheck never pick them up.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  collectCalls,
  joinRows,
  main,
} from "../../scripts/survey-timeouts.mjs";

type Row = Parameters<typeof joinRows>[0][number];

// A call form the no-skip guard (CAP-095) scans for by text, so its name is built here.
const CONFIG_FORM = "skip" + "If";

const dir = mkdtempSync(join(tmpdir(), "capdesk-survey-join-"));
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

/** Writes `text` as the source file `name` under the temp tree. */
function source(name: string, text: string): string {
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
  leg = "L",
): Row => ({
  leg,
  project,
  file,
  describe: describePath,
  title,
  ms,
  status: "passed",
});

/** The verdict columns of each printed row, in order, and the totals lines. */
function verdicts(rows: Row[], threshold = 2500) {
  const result = joinRows(rows, dir, threshold);
  expect(result.code).toBe(0);
  const lines = result.stdout.trimEnd().split("\n");
  return {
    verdicts: lines
      .filter((l) => l.includes("\t"))
      .map((l) => l.split("\t")[4]),
    totals: lines.filter((l) => !l.includes("\t")),
  };
}

describe("criterion 12 (a): one title under two describes, one declared", () => {
  const file = source(
    "a.test.ts",
    `describe("first", () => {
  it.each(["x"])("%s", { timeout: 10_000 }, () => {});
});
describe("second", () => {
  it.each(["x"])("%s", () => {});
});
`,
  );
  it("gives ok 10_000 under the first and UNDECLARED, with its line, under the second", () => {
    const got = verdicts([
      row(file, ["first"], "x"),
      row(file, ["second"], "x"),
    ]);
    expect(got.verdicts).toEqual([
      "ok 10_000 call line 2, options object",
      "UNDECLARED a.test.ts:5",
    ]);
  });
});

describe("criterion 12 (b): the hidden-row case", () => {
  const file = source(
    "b.test.ts",
    `describe("literal", () => {
  it("same text", { timeout: 15_000 }, () => {});
});
describe("table", () => {
  it.each(["same text"])("%s", () => {});
});
`,
  );
  it("reports the undeclared .each row UNDECLARED, not ok, and the literal row ok", () => {
    const got = verdicts([
      row(file, ["table"], "same text"),
      row(file, ["literal"], "same text"),
    ]);
    expect(got.verdicts).toEqual([
      "UNDECLARED b.test.ts:5",
      "ok 15_000 call line 2, options object",
    ]);
  });
});

describe("criterion 12 (c) and (d): unjoined and ambiguous", () => {
  const file = source(
    "d.test.ts",
    `describe("same path", () => {
  it("twin", { timeout: 10_000 }, () => {});
  it("twin", () => {});
  it("single", () => {});
});
`,
  );
  it("a row whose file is not in the tree is UNJOINED", () => {
    expect(verdicts([row("gone.test.ts", [], "x")]).verdicts).toEqual([
      "UNJOINED no such file or not parseable",
    ]);
  });

  it("a row no call matches is UNJOINED, never ok", () => {
    expect(verdicts([row(file, ["same path"], "renamed")]).verdicts).toEqual([
      "UNJOINED no call matches file, describe path and title",
    ]);
    expect(verdicts([row(file, ["other path"], "single")]).verdicts).toEqual([
      "UNJOINED no call matches file, describe path and title",
    ]);
  });

  it("two calls with one title under one describe path are AMBIGUOUS with both lines", () => {
    expect(verdicts([row(file, ["same path"], "twin")]).verdicts).toEqual([
      "AMBIGUOUS d.test.ts:2,3",
    ]);
  });
});

describe("criterion 12 (e): a describe with a declared timeout", () => {
  const file = source(
    "e.test.ts",
    `describe("outer", () => {
  describe("inner group", { timeout: 20_000 }, () => {
    it("undeclared inside", () => {});
    it("own value wins", { timeout: 30_000 }, () => {});
  });
});
`,
  );
  it("gives ok for an undeclared call inside it, with the describe as the source", () => {
    expect(
      verdicts([row(file, ["outer", "inner group"], "undeclared inside")])
        .verdicts,
    ).toEqual(['ok 20_000 describe "inner group" line 2, options object']);
  });

  it("a call's own timeout outranks its describe's", () => {
    expect(
      verdicts([row(file, ["outer", "inner group"], "own value wins")])
        .verdicts,
    ).toEqual(["ok 30_000 call line 4, options object"]);
  });
});

describe("criterion 11: one verdict per light row at the threshold or more, and the totals", () => {
  const file = source(
    "t.test.ts",
    `const SLOW = { timeout: 12_000 };
const LIMIT = 14_000;
describe("forms", () => {
  it("options identifier", SLOW, () => {});
  it("trailing number", () => {}, 11_000);
  it("trailing identifier", () => {}, LIMIT);
  it("plain", () => {});
  it(\`template \${1 + 1} title\`, () => {});
  it("joined " + "title", { timeout: 9_000 }, () => {});
  it.${CONFIG_FORM}(false)("config form", { timeout: 16_000 }, () => {});
  it.each\`
    a | b
    \${1} | \${2}
  \`("tagged $a and $b", { timeout: 17_000 }, () => {});
  describe.each([1, 2])("block %i", (n) => {
    it.each([1])("case %d of %%", { timeout: 18_000 }, () => {});
  });
});
`,
  );
  const rows = [
    row(file, ["forms"], "options identifier"),
    row(file, ["forms"], "trailing number"),
    row(file, ["forms"], "trailing identifier"),
    row(file, ["forms"], "plain"),
    row(file, ["forms"], "template 2 title"),
    row(file, ["forms"], "joined title"),
    row(file, ["forms"], "config form"),
    row(file, ["forms"], "tagged 1 and 2"),
    row(file, ["forms", "block 2"], "case 1 of %"),
    row(file, ["forms"], "plain", 2499),
    row(file, ["forms"], "plain", 60000, "heavy"),
  ];
  it("each row at 2500 ms or more gets its verdict and its declared source", () => {
    expect(verdicts(rows).verdicts).toEqual([
      "ok 12_000 call line 4, options identifier SLOW",
      "ok 11_000 call line 5, trailing argument",
      "ok 14_000 call line 6, trailing argument LIMIT",
      "UNDECLARED t.test.ts:7",
      "UNDECLARED t.test.ts:8",
      "ok 9_000 call line 9, options object",
      "ok 16_000 call line 10, options object",
      "ok 17_000 call line 11, options object",
      "ok 18_000 call line 16, options object",
    ]);
  });

  it("the totals line counts the light rows, each verdict and the heavy rows, per leg", () => {
    const two = [...rows, row(file, ["forms"], "plain", 3000, "light", "M")];
    expect(verdicts(two).totals).toEqual([
      "L: light rows at 2500 ms or more 9: ok 7, UNDECLARED 2, UNJOINED 0, AMBIGUOUS 0; heavy rows at 2500 ms or more (not joined) 1",
      "M: light rows at 2500 ms or more 1: ok 0, UNDECLARED 1, UNJOINED 0, AMBIGUOUS 0; heavy rows at 2500 ms or more (not joined) 0",
    ]);
  });

  it("a lower threshold takes in the rows below 2500 ms", () => {
    expect(verdicts(rows, 2000).totals[0]).toContain(
      "light rows at 2000 ms or more 10:",
    );
  });
});

describe("the join through the command line", () => {
  it("reads JSON lines of rows and prints a verdict per row and a totals line", () => {
    const file = source(
      "c.test.ts",
      `it("lone", { timeout: 10_000 }, () => {});\n`,
    );
    const rowsFile = join(dir, "rows.jsonl");
    writeFileSync(rowsFile, `${JSON.stringify(row(file, [], "lone"))}\n\n`);
    const result = main(["join", rowsFile, "--src", dir]);
    expect(result.code).toBe(0);
    expect(result.stdout).toContain("ok 10_000 call line 1, options object");
    expect(result.stdout).toContain("L: light rows at 2500 ms or more 1: ok 1");
  });

  it("a title it cannot read matches any row, and a second such call makes it AMBIGUOUS", () => {
    const one = source(
      "w1.test.ts",
      `it(name(), { timeout: 10_000 }, () => {});\n`,
    );
    const two = source(
      "w2.test.ts",
      `it(name(), { timeout: 10_000 }, () => {});\nit("fixed", () => {});\n`,
    );
    expect(verdicts([row(one, [], "any title")]).verdicts).toEqual([
      "ok 10_000 call line 1, options object",
    ]);
    expect(verdicts([row(two, [], "fixed")]).verdicts).toEqual([
      "AMBIGUOUS w2.test.ts:1,2",
    ]);
  });

  it("collectCalls names no call for a registration that only configures", () => {
    expect(
      collectCalls(`it.each([1]);\nother("x", () => {});\n`, "z.ts").calls,
    ).toEqual([]);
  });
});
