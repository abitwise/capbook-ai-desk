// CAP-017 T7: the import file read and the output bounds through run(), criteria
// 16 to 22: the 1 MiB cap (Security/NFR L1, ASVS V5.2.1), a FIFO, /dev/zero, a
// folder, a missing path and a symlink, the 200 cut, the two 1 MiB hostile
// shapes, the 64-code-point cut and the hostile header in both output modes
// (L3, L4). Escape-set members are written as \u{...} only (CAP-058).
import { execFileSync } from "node:child_process";
import { mkdirSync, symlinkSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { INPUT_FILE_MAX_BYTES } from "../../src/core/book/input-file.js";
import {
  apply,
  brief,
  cash,
  csv,
  dryRun,
  importArgv,
  importBook,
  inputFile,
  pos,
  runIn,
  state,
  type Envelope,
} from "../helpers/import-book.js";

const RSS_LIMIT = 200 * 1024 * 1024;
const PRINTABLE = /^[\x20-\x7E]+$/;
const CUT_250 =
  "  shown: 200 of 250 errors; fix these and run the command again to see the rest.\n";

async function refused(
  root: string,
  run: () => Promise<{ code: number; body?: Envelope }>,
) {
  const before = state(root);
  const r = await run();
  expect(r.code).toBe(2);
  expect(state(root)).toEqual(before);
  return r.body as Envelope;
}

/** `n` bytes of `a;b` lines: a CSV_SEPARATOR_UNSUPPORTED if it were ever parsed. */
const semicolons = (n: number) => Buffer.alloc(n, "a;b\n");

describe("criterion 16: the 1 MiB cap", () => {
  it("1048577 bytes is exactly 1 INPUT_FILE_TOO_LARGE on the dry run and the apply; no CSV stage", async () => {
    const root = importBook();
    for (const run of [dryRun, apply]) {
      const body = await refused(root, () =>
        run(root, semicolons(INPUT_FILE_MAX_BYTES + 1)),
      );
      expect(body.errors).toHaveLength(1);
      expect(body.errors[0]?.code).toBe("INPUT_FILE_TOO_LARGE");
      expect(body.errors[0]?.file).toBe("import.csv");
      expect(body.errors[0]?.hint).toContain("1048576 bytes");
      expect(body.data.errors_total).toBe(1);
    }
  });
});

describe("criterion 17: files that are not regular", () => {
  it("a FIFO and /dev/zero are exactly 1 INPUT_FILE_NOT_REGULAR, quickly, RSS under 200 MB", async () => {
    const root = importBook();
    const f = inputFile("");
    const fifo = path.join(f.cwd, "pipe.csv");
    execFileSync("mkfifo", [fifo]);
    for (const given of ["pipe.csv", "/dev/zero"]) {
      const body = await refused(root, () =>
        runIn(f.cwd, importArgv(root, given, "A", "--dry-run")),
      );
      expect(body.errors).toEqual([
        expect.objectContaining({
          code: "INPUT_FILE_NOT_REGULAR",
          file: given,
        }),
      ]);
      expect(body.errors[0]?.line).toBeUndefined();
      expect(body.errors[0]?.field).toBeUndefined();
    }
    expect(process.memoryUsage().rss).toBeLessThan(RSS_LIMIT);
  }, 5_000);

  it("a folder is NOT_REGULAR and a missing path UNREADABLE with ENOENT", async () => {
    const root = importBook();
    const f = inputFile("");
    mkdirSync(path.join(f.cwd, "dir.csv"));
    const folder = await refused(root, () =>
      runIn(f.cwd, importArgv(root, "dir.csv", "A", "--dry-run")),
    );
    expect(brief(folder.errors)).toEqual(["INPUT_FILE_NOT_REGULAR"]);
    const missing = await refused(root, () =>
      runIn(f.cwd, importArgv(root, "gone.csv", "A", "--dry-run")),
    );
    expect(brief(missing.errors)).toEqual(["INPUT_FILE_UNREADABLE"]);
    expect(missing.errors[0]?.message).toContain("ENOENT");
    expect(missing.errors[0]?.file).toBe("gone.csv");
  });
});

describe("criterion 18: exactly 1 MiB, and a symlink", () => {
  it("a file of exactly 1048576 bytes reaches the row check", async () => {
    const root = importBook();
    const head = "account,type,currency,";
    const name = "x".repeat(INPUT_FILE_MAX_BYTES - head.length - 1);
    const body = await refused(root, () => dryRun(root, `${head}${name}\n`));
    expect(brief(body.errors)).toEqual([
      `COLUMN_UNKNOWN 1 ${"x".repeat(64)}...`,
    ]);
  });

  it("a symlink to a valid file gives the same result as its target", async () => {
    const root = importBook();
    const f = inputFile(csv(pos("A", { symbol: "WRLD" }), cash("A", "1.00")));
    symlinkSync(f.abs, path.join(f.cwd, "link.csv"));
    const target = await runIn(
      f.cwd,
      importArgv(root, f.name, "A", "--dry-run"),
    );
    const link = await runIn(
      f.cwd,
      importArgv(root, "link.csv", "A", "--dry-run"),
    );
    expect(target.code).toBe(0);
    expect(link.stdout).toBe(target.stdout);
  });
});

describe("criterion 19: the error list is capped at 200", () => {
  const rows = (n: number) =>
    csv(
      ...Array.from({ length: n }, (_, i) =>
        pos("A", { isin: `ZZ9N${String(i).padStart(8, "0")}` }),
      ),
    );

  it("250 unmapped rows: 200 errors and entries, errors_total 250, a stable second run", async () => {
    const root = importBook();
    const f = inputFile(rows(250));
    const argv = importArgv(root, f.name, "A", "--dry-run");
    const body = await refused(root, () => runIn(f.cwd, argv));
    const lines = Array.from({ length: 200 }, (_, i) => i + 2);
    expect(body.errors.map((e) => `${e.code} ${e.line} ${e.file}`)).toEqual(
      lines.map((l) => `ROW_UNMAPPED ${l} import.csv`),
    );
    expect(body.data.errors_total).toBe(250);
    expect(
      (body.data.unmapped as { line: number }[]).map((u) => u.line),
    ).toEqual(lines);
    expect(typeof body.data.retry_command).toBe("string");
    const first = await runIn(f.cwd, argv);
    const second = await runIn(f.cwd, argv);
    expect(second.stdout).toBe(first.stdout);
  });

  it("text mode lists the 200 errors, then the cut line", async () => {
    const root = importBook();
    const f = inputFile(rows(250));
    const r = await runIn(
      f.cwd,
      importArgv(root, f.name, "A", "--dry-run"),
      false,
    );
    expect(r.code).toBe(2);
    expect(
      r.stderr.split("\n").filter((l) => l.startsWith("capdesk: ")),
    ).toHaveLength(200);
    const lastHint = r.stderr.lastIndexOf("  hint: ");
    const after = r.stderr.slice(r.stderr.indexOf("\n", lastHint) + 1);
    expect(after.startsWith(CUT_250)).toBe(true);
  });

  it("exactly 200 rows: errors_total 200 and no cut line", async () => {
    const root = importBook();
    const f = inputFile(rows(200));
    const j = await runIn(f.cwd, importArgv(root, f.name, "A", "--dry-run"));
    expect(j.body?.data.errors_total).toBe(200);
    const t = await runIn(
      f.cwd,
      importArgv(root, f.name, "A", "--dry-run"),
      false,
    );
    expect(t.stderr).not.toContain("  shown: ");
  });

  it("a passing dry run and a usage refusal hold no errors_total", async () => {
    const root = importBook();
    const ok = await dryRun(root, csv(pos("A", { symbol: "WRLD" })));
    expect(ok.code).toBe(0);
    expect(Object.hasOwn(ok.body.data, "errors_total")).toBe(false);
    const usage = await runIn(path.dirname(root), [
      "positions",
      "import",
      "x",
      "--dry-run",
      "--book",
      root,
    ]);
    expect(usage.body?.data).toEqual({});
  });
});

describe("criterion 20: the two 1 MiB hostile shapes", () => {
  /** A header of unknown column names up to 1 MiB, and how many there are. */
  function wideHeader() {
    const names: string[] = [];
    let size = "account,type,currency".length + 1;
    for (let i = 0; ; i++) {
      const name = `c${i}`;
      if (size + name.length + 1 > INPUT_FILE_MAX_BYTES) break;
      names.push(name);
      size += name.length + 1;
    }
    return {
      text: `account,type,currency,${names.join(",")}\n`,
      count: names.length,
    };
  }
  /** Records with 2 fields under a 3-field header, up to 1 MiB. */
  function countMismatch() {
    const head = "account,type,currency\n";
    const count = Math.floor((INPUT_FILE_MAX_BYTES - head.length) / 4);
    return { text: head + "a,b\n".repeat(count), count };
  }

  it.each([
    ["wide header", wideHeader, "COLUMN_UNKNOWN"],
    ["count mismatch", countMismatch, "CSV_MALFORMED"],
  ] as const)(
    "%s: 200 errors, the full count, the cut line in text mode",
    async (_, shape, code) => {
      const root = importBook();
      const { text, count } = shape();
      expect(Buffer.byteLength(text)).toBeLessThanOrEqual(INPUT_FILE_MAX_BYTES);
      const f = inputFile(text);
      const j = await refused(root, () =>
        runIn(f.cwd, importArgv(root, f.name, "A", "--dry-run")),
      );
      expect(j.errors).toHaveLength(200);
      expect(new Set(j.errors.map((e) => e.code))).toEqual(new Set([code]));
      expect(j.data.errors_total).toBe(count);
      const t = await runIn(
        f.cwd,
        importArgv(root, f.name, "A", "--dry-run"),
        false,
      );
      expect(t.code).toBe(2);
      expect(t.stderr).toContain(
        `  shown: 200 of ${count} errors; fix these and run the command again to see the rest.\n`,
      );
      expect(t.stderr).not.toContain("INTERNAL_ERROR");
    },
    10_000,
  );
});

describe("criterion 21: the 64-code-point cut", () => {
  const field = async (name: string) => {
    const root = importBook();
    const d = await dryRun(root, `account,type,currency,${name}\n`);
    return d.body.errors[0];
  };

  it("cuts 100 code points, keeps 64, and counts astral code points", async () => {
    const cut = await field("n".repeat(100));
    expect(cut?.field).toBe(`${"n".repeat(64)}...`);
    expect(cut?.message).toContain("cut");
    const whole = await field("n".repeat(64));
    expect(whole?.field).toBe("n".repeat(64));
    expect(whole?.message).not.toContain("cut");
    const smile = "\u{1F600}";
    const astral = await field(smile.repeat(100));
    expect(astral?.field).toBe(`${smile.repeat(64)}...`);
    expect(/[\uD800-\uDFFF]/u.test(astral?.field ?? "")).toBe(false);
  }, 10_000);
});

describe("criterion 22: a hostile header name (L3, L4)", () => {
  const RLO = "\u{202e}";
  const NAME = `x"; \`${RLO}\ncapdesk: ok`;
  const file = `account,type,currency,"${NAME.replaceAll('"', '""')}"\n`;

  it("--json: printable ASCII messages and hints, and the field equal to the name", async () => {
    const root = importBook();
    const body = await refused(root, () => dryRun(root, file));
    expect(brief(body.errors)).toEqual([`COLUMN_UNKNOWN 1 ${NAME}`]);
    for (const e of body.errors) {
      expect(e.message).toMatch(PRINTABLE);
      expect(e.hint ?? " ").toMatch(PRINTABLE);
    }
    expect(body.errors[0]?.field).toBe(NAME);
  });

  it("text mode: one capdesk: line for the problem, the LF and U+202E escaped", async () => {
    const root = importBook();
    const f = inputFile(file);
    const r = await runIn(
      f.cwd,
      importArgv(root, f.name, "A", "--dry-run"),
      false,
    );
    expect(r.code).toBe(2);
    const lines = r.stderr.split("\n").slice(0, -1);
    expect(lines.filter((l) => l.startsWith("capdesk:"))).toHaveLength(1);
    expect(lines[0]).toContain("\\x0a");
    expect(lines[0]).toContain("\\u{202e}");
    expect(r.stderr).not.toContain(RLO);
    expect(
      lines.filter((l) => !/^(capdesk: [A-Z_]+: | {2}[a-z]+: )/.test(l)),
    ).toEqual([]);
  });
});
