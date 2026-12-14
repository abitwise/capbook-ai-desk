// CAP-112 criterion 10: the parse step of scripts/survey-timeouts.mjs on synthetic hosted
// job logs (timestamp prefix, ANSI escapes, a light and a heavy file, describes nested 3
// deep, a passed and a failed case, node warnings inside a file's tree). Fixture files and
// no child process.
import { readFileSync } from "node:fs";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { main, parseLog } from "../../scripts/survey-timeouts.mjs";

const fixture = (name: string) =>
  fileURLToPath(new URL(`../fixtures/survey/${name}`, import.meta.url));
const HOSTED = fixture("hosted.log");
const MISMATCH = fixture("hosted-mismatch.log");

const PATH3 = ["outer", "middle", "inner"];
const FILE_ONE = "test/a/one.test.ts";
const row = (
  title: string,
  describePath: string[],
  ms: number,
  status: string,
  project = "light",
  file = FILE_ONE,
) => ({
  leg: "macos",
  project,
  file,
  describe: describePath,
  title,
  ms,
  status,
});

describe("criterion 10: the parser reads the hosted default-reporter form", () => {
  it("emits one row per timed case with the 7 fields and the describe path of the fixture", () => {
    const result = main(["parse", HOSTED, "--leg", "macos"]);
    const rows = result.stdout
      .trimEnd()
      .split("\n")
      .map((line) => JSON.parse(line) as unknown);
    expect(rows).toEqual([
      row("a slow passing case", PATH3, 2600, "passed"),
      row("a slow failing case", PATH3, 3100, "failed"),
      row("a group case", ["top-level group"], 350, "passed"),
      row(
        "a heavy case",
        ["heavy group"],
        40900,
        "passed",
        "heavy",
        "test/a/two-heap.test.ts",
      ),
    ]);
    expect(Object.keys(rows[0] as object)).toHaveLength(7);
  });

  it("makes no row for a warning line, and the count check adds up", () => {
    const result = main(["parse", HOSTED, "--leg", "macos"]);
    expect(result.stdout).not.toContain("Warning");
    expect(result.stdout).not.toContain("node --trace");
    expect(result.code).toBe(0);
    expect(result.stderr).toBe(
      "count check: 4 case rows + 2 file lines = 6 raw lines ending in a duration\n",
    );
    const parsed = parseLog(readFileSync(HOSTED, "utf8"), "macos");
    expect(parsed.rows.length + parsed.files).toBe(parsed.durationLines);
    expect(parsed.unplaced).toEqual([]);
  });

  it("prints the mismatch and exits non-zero for a timed line it cannot place", () => {
    const result = main(["parse", MISMATCH, "--leg", "macos"]);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      "count check: 4 case rows + 2 file lines != 7 raw lines ending in a duration: MISMATCH",
    );
    expect(result.stderr).toContain(
      "unplaced line 18: ✓ a timed line no depth can place 900ms",
    );
  });

  it("places a case with no timestamp, no escapes and CRLF line ends", () => {
    const text =
      " ✓  light  test/b.test.ts (1 test) 400ms\r\n   ✓ top (1)\r\n     ✓ one case 400ms\r\n";
    const parsed = parseLog(text, "leg-x");
    expect(parsed.rows).toEqual([
      {
        leg: "leg-x",
        project: "light",
        file: "test/b.test.ts",
        describe: ["top"],
        title: "one case",
        ms: 400,
        status: "passed",
      },
    ]);
    expect(parsed.rows.length + parsed.files).toBe(parsed.durationLines);
  });
});

describe("the command line: a bad call is refused with the usage", () => {
  it.each([
    ["no step", []],
    ["an unknown step", ["frobnicate", HOSTED]],
    ["no input", ["parse"]],
    ["no --leg", ["parse", HOSTED]],
    ["a missing log", ["parse", "/no/such/file.log", "--leg", "x"]],
    ["no --src", ["join", HOSTED]],
    [
      "a threshold that is not a number",
      ["join", HOSTED, "--src", ".", "--threshold", "soon"],
    ],
    ["rows that are not JSON lines", ["join", HOSTED, "--src", "."]],
  ])("%s: exit 2 and a usage line", (_what, args) => {
    const result = main(args);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("usage: survey-timeouts parse");
  });
});

// CAP-159: a case whose title spans log lines (an `.each` title that holds a line break) is one
// row. The head line has a glyph and no duration, the middle lines are raw text, and the last
// line ends in the duration.
const MULTILINE = fixture("hosted-multiline.log");
const MULTI_FILE = "test/a/multiline.test.ts";
const MULTI_DESCRIBE = ["QE: the reader accepts every file adopt accepts"];
const TAIL = " to that date, doctor is clean";
const multiRow = (title: string, ms: number) =>
  row(title, MULTI_DESCRIBE, ms, "passed", "light", MULTI_FILE);
const asTempLog = (text: string) => {
  const path = join(mkdtempSync(join(tmpdir(), "survey-parse-")), "job.log");
  writeFileSync(path, text);
  return path;
};

describe("CAP-159: a case whose title spans log lines is one row", () => {
  const multiline = main(["parse", MULTILINE, "--leg", "macos"]);

  it("emits 4 rows in log order, with each title joined by line breaks and ms from the last line", () => {
    const lines = multiline.stdout.trimEnd().split("\n");
    expect(lines).toHaveLength(4);
    expect(lines.map((line) => JSON.parse(line) as unknown)).toEqual([
      multiRow(
        `a short one: adopt exits 0, readPricesFile reads it, prices set adds closes: [] to that date, doctor is clean`,
        400,
      ),
      multiRow(
        `a long list: adopt exits 0, readPricesFile reads it, prices set adds "closes":\n  []\n"fx":\n  - source: manual\n    close: '3.5'\n${TAIL}`,
        1200,
      ),
      multiRow(
        `a flow map: adopt exits 0, readPricesFile reads it, prices set adds {fx: [{base: USD, quote: EUR}]}\n${TAIL}`,
        900,
      ),
      multiRow(
        `another short one: adopt exits 0, readPricesFile reads it, prices set adds fx: [] to that date, doctor is clean`,
        350,
      ),
    ]);
  });

  it("passes the count check with nothing unplaced", () => {
    expect(multiline.stderr).toBe(
      "count check: 4 case rows + 1 file lines = 5 raw lines ending in a duration\n",
    );
    expect(multiline.code).toBe(0);
    expect(
      parseLog(readFileSync(MULTILINE, "utf8"), "macos").unplaced,
    ).toEqual([]);
  });

  it("fails closed when the head's depth cannot be placed: no row, the tail is unplaced, exit 1", () => {
    const text =
      " ✓  light  f.test.ts (1 test) 400ms\n   ✓ top (1)\n       ✓ deep head adds a:\n  - b\n to that date 400ms\n";
    const parsed = parseLog(text, "macos");
    expect(parsed.rows).toEqual([]);
    expect(parsed.files).toBe(1);
    expect(parsed.durationLines).toBe(2);
    expect(parsed.unplaced).toEqual(["line 5: to that date 400ms"]);
    const result = main(["parse", asTempLog(text), "--leg", "macos"]);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      "count check: 0 case rows + 1 file lines != 2 raw lines ending in a duration: MISMATCH",
    );
  });

  it("drops a head when a suite line follows it: the later timed line is unplaced", () => {
    const text =
      " ✓  light  f.test.ts (2 tests) 400ms\n   ✓ top (2)\n     ✓ head adds a:\n   ✓ other (1)\n to that date 400ms\n";
    const parsed = parseLog(text, "macos");
    expect(parsed.rows).toEqual([]);
    expect(parsed.unplaced).toEqual(["line 5: to that date 400ms"]);
    expect(main(["parse", asTempLog(text), "--leg", "macos"]).code).toBe(1);
  });

  it("drops a head when a timed file line follows it: the file line counts as a file", () => {
    const text =
      " ✓  light  f.test.ts (1 test) 400ms\n   ✓ top (1)\n     ✓ head adds a:\n ✓  light  g.test.ts (1 test) 500ms\n";
    const parsed = parseLog(text, "macos");
    expect(parsed.rows).toEqual([]);
    expect(parsed.files).toBe(2);
    expect(parsed.unplaced).toEqual([]);
    expect(parsed.rows.length + parsed.files).toBe(parsed.durationLines);
  });

  it("makes one row from a single-line case that directly follows a head, as before", () => {
    const text =
      " ✓  light  f.test.ts (1 test) 400ms\n   ✓ top (1)\n     ✓ head adds a:\n     ✓ next 400ms\n";
    expect(parseLog(text, "macos").rows).toEqual([
      row("next", ["top"], 400, "passed", "light", "f.test.ts"),
    ]);
  });
});
