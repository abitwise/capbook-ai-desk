// CAP-112 criterion 10: the parse step of scripts/survey-timeouts.mjs on synthetic hosted
// job logs (timestamp prefix, ANSI escapes, a light and a heavy file, describes nested 3
// deep, a passed and a failed case, node warnings inside a file's tree). Fixture files and
// no child process.
import { readFileSync } from "node:fs";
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
