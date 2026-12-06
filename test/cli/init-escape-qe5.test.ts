// QE delta cap-007-qe5 on the G1/G2 fix (CAP-007 criterion 2, ADR-0007 gf-arch15
// and gf-arch21). Tab and CR in an entry name or in --book: the document pass keeps
// tab, so only the value escape turns it into \x09; these cases fail if init's
// renderers ever drop escapeValue for a narrower LF-only escape. It also pins the
// full line structure of the criterion 2 refusal, which init.test.ts pins only
// after the problem line and with hint lines filtered out.
// Control characters are written as JS escapes, so this file holds none raw (CAP-058).
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, NOW, tempDir } from "../helpers/book.js";

const BS = String.fromCharCode(92);

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

interface Envelope {
  data: { book?: string; entries?: string[] };
}

const noRawTabOrCr = (s: string) => !s.includes("\t") && !s.includes("\r");

describe("init text output escapes tab and CR in copied values", () => {
  it("entry names with tab and CR print as \\x09 and \\x0d, one line each", async () => {
    const dir = tempDir();
    const tab = "t\tab";
    const cr = "c\rcapdesk: OK: forged";
    writeFileSync(path.join(dir, tab), "");
    writeFileSync(path.join(dir, cr), "");

    const text = await run(["init", "--book", dir], io);
    expect(text.code).toBe(2);
    expect(text.stdout).toBe("");
    expect(noRawTabOrCr(text.stderr)).toBe(true);
    const lines = text.stderr.split("\n");
    expect(lines).toHaveLength(5);
    expect(lines[0]).toMatch(/^capdesk: INIT_TARGET_NOT_EMPTY: /);
    expect(lines[1]).toMatch(/^ {2}hint: /);
    expect(lines.slice(2)).toEqual([
      `  entry: c${BS}x0dcapdesk: OK: forged`,
      `  entry: t${BS}x09ab`,
      "",
    ]);

    const json = await run(["init", "--book", dir, "--json"], io);
    expect(json.code).toBe(2);
    expect((JSON.parse(json.stdout) as Envelope).data.entries).toEqual([
      cr,
      tab,
    ]);
  });

  it("a --book path with tab and CR prints as \\x09 and \\x0d on one stdout line", async () => {
    const parent = tempDir();
    const book = path.join(parent, "x\ty\rcapdesk: OK: forged");

    const text = await run(["init", "--book", book], io);
    expect(text.code).toBe(0);
    expect(text.stdout).toBe(
      `initialised a book in ${parent}/x${BS}x09y${BS}x0dcapdesk: OK: forged\n`,
    );

    const other = path.join(tempDir(), "x\ty\rcapdesk: OK: forged");
    const json = await run(["init", "--book", other, "--json"], io);
    expect(json.code).toBe(0);
    expect((JSON.parse(json.stdout) as Envelope).data.book).toBe(other);
  });

  it("criterion 2 refusal: exactly the problem line, the hint, then one entry line per name", async () => {
    const dir = tempDir();
    writeFileSync(path.join(dir, "notes.txt"), "n");
    writeFileSync(path.join(dir, "a.csv"), "a");

    const text = await run(["init", "--book", dir], io);
    expect(text.code).toBe(2);
    expect(text.stdout).toBe("");
    const lines = text.stderr.split("\n");
    expect(lines).toHaveLength(5);
    expect(lines[0]).toBe(
      `capdesk: INIT_TARGET_NOT_EMPTY: ${dir} is not empty: 2 entries found`,
    );
    expect(lines[1]).toMatch(/^ {2}hint: /);
    expect(lines.slice(2)).toEqual([
      "  entry: a.csv",
      "  entry: notes.txt",
      "",
    ]);
  });
});
