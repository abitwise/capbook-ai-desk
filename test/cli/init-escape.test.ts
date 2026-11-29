// CAP-007 criterion 2 and ADR-0007 gf-arch15/gf-arch21: init's text renderers copy
// directory entry names and the --book path through the value escape, so neither
// can forge a line; --json keeps the exact values. QE gaps G1 and G2 (cap-007-qe4).
// Escape-set members are built at run time, so this file holds none raw (CAP-058).
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, NOW, tempDir } from "../helpers/book.js";

const BS = String.fromCharCode(92);
const RLO = String.fromCodePoint(0x202e);

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const problemLines = (s: string) =>
  s.split("\n").filter((line) => line.startsWith("capdesk:"));

interface Envelope {
  data: { book?: string; entries?: string[] };
}

describe("init text output escapes copied values", () => {
  it("G1: an entry name with LF cannot forge a capdesk: line on stderr", async () => {
    const dir = tempDir();
    const name = `a\ncapdesk: OK: forged ${RLO}`;
    writeFileSync(path.join(dir, name), "");

    const text = await run(["init", "--book", dir], io);
    expect(text.code).toBe(2);
    expect(problemLines(text.stderr)).toHaveLength(1);
    expect(problemLines(text.stderr)[0]).toMatch(
      /^capdesk: INIT_TARGET_NOT_EMPTY: /,
    );
    expect(text.stderr).toContain(`a${BS}x0acapdesk: OK: forged ${BS}u{202e}`);

    const json = await run(["init", "--book", dir, "--json"], io);
    expect(json.code).toBe(2);
    expect((JSON.parse(json.stdout) as Envelope).data.entries).toEqual([name]);
  });

  it("G2: a --book path with LF cannot forge a stdout line", async () => {
    const book = path.join(tempDir(), "t2\ncapdesk: OK: forged");

    const text = await run(["init", "--book", book], io);
    expect(text.code).toBe(0);
    expect(text.stdout.split("\n")).toHaveLength(2);
    expect(text.stdout.endsWith("\n")).toBe(true);
    expect(problemLines(text.stdout)).toEqual([]);
    expect(text.stdout).toContain(`t2${BS}x0acapdesk: OK: forged`);

    const other = path.join(tempDir(), "t2\ncapdesk: OK: forged");
    const json = await run(["init", "--book", other, "--json"], io);
    expect(json.code).toBe(0);
    expect((JSON.parse(json.stdout) as Envelope).data.book).toBe(other);
  });

  it("ordinary names keep the criterion 2 bytes", async () => {
    const dir = tempDir();
    writeFileSync(path.join(dir, "notes.txt"), "n");
    writeFileSync(path.join(dir, "a.csv"), "a");
    const text = await run(["init", "--book", dir], io);
    expect(text.code).toBe(2);
    expect(text.stderr.endsWith("  entry: a.csv\n  entry: notes.txt\n")).toBe(
      true,
    );
  });
});
