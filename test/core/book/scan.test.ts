// CAP-008 T3 (ADR-0004 gf-arch24 item 2 table, gf-arch29; ADR-0011 blocking):
// scanBook over books made by init and the doctor helpers. node:fs is wrapped:
// every open and readdir is recorded, an lstat can be stubbed to report a
// character device, and an open can be made to throw. Fixtures are synthetic.
import {
  mkdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  type Stats,
} from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  opened: [] as string[],
  listed: [] as string[],
  device: new Set<string>(),
  openThrows: undefined as { path: string; error: Error } | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    lstatSync: ((p: string) => {
      const st = real.lstatSync(p);
      if (rec.device.has(String(p))) {
        return Object.assign(
          Object.create(Object.getPrototypeOf(st) as object) as Stats,
          st,
          {
            isFile: () => false,
            isDirectory: () => false,
            isSymbolicLink: () => false,
            isCharacterDevice: () => true,
          },
        );
      }
      return st;
    }) as RealFs["lstatSync"],
    readdirSync: ((p: string, opts?: unknown) => {
      rec.listed.push(String(p));
      return real.readdirSync(p, opts as undefined);
    }) as RealFs["readdirSync"],
    openSync: ((p: string, flags: number, mode?: number) => {
      rec.opened.push(String(p));
      if (rec.openThrows?.path === String(p)) throw rec.openThrows.error;
      return real.openSync(p, flags, mode);
    }) as RealFs["openSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { scanBook, orderFindings } =
  await import("../../../src/core/book/scan.js");
const { readBookFile } = await import("../../../src/core/book/read.js");
const { LEDGER_FILE } = await import("../../../src/core/book/paths.js");
const { makeBook, tempDir } = await import("../../helpers/book.js");
const { bookB, mkfifo, rewriteLine, testWrite } =
  await import("../../helpers/doctor.js");

const LOCK_HINT =
  ".capdesk/lock is not a regular file: if no capdesk process is running, remove it";
const GUARD_HINT =
  "if no capdesk process is running, remove .capdesk/lock.break and run the command again";

beforeEach(() => {
  rec.opened = [];
  rec.listed = [];
  rec.device.clear();
  rec.openThrows = undefined;
});

/** scanBook as doctor calls it, with no HEAD ledger and no install list. */
function scan(root: string, installIgnored = new Set<string>()) {
  rec.opened = [];
  rec.listed = [];
  return scanBook(root, {
    ledger: readBookFile(root, LEDGER_FILE, Number.MAX_SAFE_INTEGER),
    headBytes: null,
    installIgnored,
  });
}

const brief = (findings: { code: string; file?: string; line?: number }[]) =>
  findings.map(
    (f) =>
      `${f.code} ${f.file ?? ""}${f.line === undefined ? "" : `:${String(f.line)}`}`,
  );

/** No recorded open names `abs` or anything below it. */
function notOpened(abs: string): void {
  expect(
    rec.opened.filter((p) => p === abs || p.startsWith(`${abs}/`)),
  ).toEqual([]);
}

describe("the item 2 table at a ledgered path (CAP-008 T3)", () => {
  it("a fresh book gives no finding and opens only the ledgered files", () => {
    const root = makeBook();
    const result = scan(root);
    expect(result.findings).toEqual([]);
    expect(result.chain?.entries).toHaveLength(1);
  });

  it("criterion 15: a stubbed character device at instruments.yaml gives exactly FILE_MODIFIED and is never opened", () => {
    const root = makeBook();
    const file = path.join(root, "instruments.yaml");
    rec.device.add(file);
    const result = scan(root);
    expect(brief(result.findings)).toEqual(["FILE_MODIFIED instruments.yaml"]);
    expect(result.findings[0]?.message).toBe(
      "the ledgered path is not a regular file",
    );
    notOpened(file);
  });

  it("criterion 15: a symlink at instruments.yaml gives FILE_MODIFIED and its target is never opened", () => {
    const root = makeBook();
    const outside = path.join(tempDir(), "outside.yaml");
    writeFileSync(outside, "[]\n");
    rmSync(path.join(root, "instruments.yaml"));
    symlinkSync(outside, path.join(root, "instruments.yaml"));
    expect(brief(scan(root).findings)).toEqual([
      "FILE_MODIFIED instruments.yaml",
    ]);
    notOpened(outside);
    notOpened(path.join(root, "instruments.yaml"));
  });

  it("an open stubbed ENXIO at a ledgered path gives FILE_MODIFIED in the not-regular class, with no errno", () => {
    const root = makeBook();
    rec.openThrows = {
      path: path.join(root, "unknowns.yaml"),
      error: Object.assign(new Error("nx"), { code: "ENXIO" }),
    };
    const [finding, ...rest] = scan(root).findings;
    expect(rest).toEqual([]);
    expect(finding).toMatchObject({
      code: "FILE_MODIFIED",
      file: "unknowns.yaml",
      message: "the ledgered path is not a regular file",
    });
  });

  it("a hand-edited strategy.md is OWNER_EDIT; a symlinked one is FILE_MODIFIED", () => {
    const root = makeBook();
    testWrite(root, { "strategy.md": "# s\n" });
    writeFileSync(path.join(root, "strategy.md"), "# t\n");
    expect(brief(scan(root).findings)).toEqual(["OWNER_EDIT strategy.md"]);
    const outside = path.join(tempDir(), "s.md");
    writeFileSync(outside, "# s\n");
    rmSync(path.join(root, "strategy.md"));
    symlinkSync(outside, path.join(root, "strategy.md"));
    expect(brief(scan(root).findings)).toEqual(["FILE_MODIFIED strategy.md"]);
    notOpened(outside);
  });
});

describe("files never opened (criteria 13, 18, 26, 28, 29)", () => {
  it("criterion 13: forged entry paths are never opened", () => {
    const outsideDir = tempDir();
    for (const forged of [
      "../outside.txt",
      path.join(outsideDir, "abs.txt"),
      ".GIT/config",
      "a/./b.txt",
      ".capdesk/lock.break",
    ]) {
      const root = bookB();
      writeFileSync(path.join(path.dirname(root), "outside.txt"), "x");
      writeFileSync(path.join(outsideDir, "abs.txt"), "x");
      rewriteLine(root, 3, (e) => ({
        ...e,
        files: [{ op: "write", path: forged, sha256: "a".repeat(64) }],
      }));
      const result = scan(root);
      expect(brief(result.findings)).toEqual([`CHAIN_BROKEN ${LEDGER_FILE}:3`]);
      notOpened(path.join(path.dirname(root), "outside.txt"));
      notOpened(path.join(outsideDir, "abs.txt"));
      notOpened(path.join(root, ".GIT"));
      notOpened(path.join(root, ".capdesk/lock.break"));
    }
  }, 10_000);

  it("criteria 18, 26 and 28: FIFOs, a lock, a guard and a config FIFO are never opened", () => {
    const root = makeBook();
    mkfifo(path.join(root, "drop.fifo"));
    mkfifo(path.join(root, ".capdesk/lock"));
    rmSync(path.join(root, ".capdesk/config.yaml"));
    mkfifo(path.join(root, ".capdesk/config.yaml"));
    const outside = path.join(tempDir(), "marker");
    writeFileSync(outside, "marker");
    symlinkSync(outside, path.join(root, ".capdesk/lock.break"));
    expect(brief(scan(root).findings)).toEqual([
      "FILE_MODIFIED .capdesk/config.yaml",
      "FILE_UNTRACKED .capdesk/lock",
      "FILE_UNTRACKED .capdesk/lock.break",
      "FILE_UNTRACKED drop.fifo",
    ]);
    for (const p of [
      "drop.fifo",
      ".capdesk/lock",
      ".capdesk/config.yaml",
      ".capdesk/lock.break",
    ]) {
      notOpened(path.join(root, p));
    }
    notOpened(outside);
  });

  it("criterion 29: an unlisted AGENTS.md is untracked and never opened", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
    expect(brief(scan(root).findings)).toEqual(["FILE_UNTRACKED AGENTS.md"]);
    notOpened(path.join(root, "AGENTS.md"));
  });

  it("an install-ignored path gives no finding and is not opened by the scan", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
    expect(scan(root, new Set(["AGENTS.md"])).findings).toEqual([]);
    notOpened(path.join(root, "AGENTS.md"));
  });
});

describe("blocking (ADR-0011, gf-arch24)", () => {
  it("is true under a core-managed location and false elsewhere and at exactly .capdesk/lock.break", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "prices/x.yaml"), "x");
    writeFileSync(path.join(root, "x.txt"), "x");
    mkdirSync(path.join(root, ".capdesk/lock.break"));
    writeFileSync(path.join(root, ".capdesk/lock.break/x"), "x");
    const blocking: Record<string, boolean> = Object.fromEntries(
      scan(root).findings.map((f) => [f.file ?? "", f.blocking]),
    );
    expect(blocking).toEqual({
      "prices/x.yaml": true,
      "x.txt": false,
      ".capdesk/lock.break/x": true,
    });
    rmSync(path.join(root, ".capdesk/lock.break"), { recursive: true });
    writeFileSync(path.join(root, ".capdesk/lock.break"), "x");
    symlinkSync("nowhere", path.join(root, ".capdesk/lock"));
    expect(
      Object.fromEntries(scan(root).findings.map((f) => [f.file, f.blocking])),
    ).toEqual({
      ".capdesk/lock": true,
      ".capdesk/lock.break": false,
      "prices/x.yaml": true,
      "x.txt": false,
    });
  });
});

describe("the lock (criterion 28, gf-arch29)", () => {
  it("a symlink, FIFO, dangling symlink or device lock gives exactly 1 FILE_UNTRACKED with the lock hint", () => {
    const outside = path.join(tempDir(), "marker");
    writeFileSync(outside, "marker");
    const makers: ((p: string) => void)[] = [
      (p) => symlinkSync(outside, p),
      (p) => mkfifo(p),
      (p) => symlinkSync(path.join(path.dirname(p), "none"), p),
      (p) => {
        writeFileSync(p, "{}");
        rec.device.add(p);
      },
    ];
    for (const make of makers) {
      const root = makeBook();
      const lock = path.join(root, ".capdesk/lock");
      make(lock);
      const result = scan(root);
      expect(result.findings).toEqual([
        {
          code: "FILE_UNTRACKED",
          message: "the entry is not in the ledger",
          file: ".capdesk/lock",
          hint: LOCK_HINT,
          blocking: true,
        },
      ]);
      notOpened(lock);
      notOpened(outside);
      rec.device.clear();
    }
  });

  it("a directory lock holding x gives 1 finding at .capdesk/lock, none below it, and is never listed", () => {
    const root = makeBook();
    mkdirSync(path.join(root, ".capdesk/lock"));
    writeFileSync(path.join(root, ".capdesk/lock/x"), "x");
    expect(brief(scan(root).findings)).toEqual([
      "FILE_UNTRACKED .capdesk/lock",
    ]);
    expect(
      rec.listed.filter((p) => p.startsWith(path.join(root, ".capdesk/lock"))),
    ).toEqual([]);
  });

  it("a regular lock gives no finding", () => {
    const root = makeBook();
    writeFileSync(path.join(root, ".capdesk/lock"), '{"host":"h","pid":1}\n');
    expect(scan(root).findings).toEqual([]);
    notOpened(path.join(root, ".capdesk/lock"));
  });

  it("a FIFO lock plus a torn line 3 gives exactly CHAIN_BROKEN line 3", () => {
    const root = makeBook();
    testWrite(root, { "a.txt": "a\n" });
    testWrite(root, { "b.txt": "b\n" });
    mkfifo(path.join(root, ".capdesk/lock"));
    const ledger = path.join(root, LEDGER_FILE);
    const text = readBookFile(root, LEDGER_FILE);
    if (!text.ok) throw new Error("ledger");
    writeFileSync(ledger, text.bytes.subarray(0, text.bytes.length - 10));
    const result = scan(root);
    expect(brief(result.findings)).toEqual([`CHAIN_BROKEN ${LEDGER_FILE}:3`]);
    expect(result.chain).toBeNull();
  });

  it("a symlinked guard gives FILE_UNTRACKED with the guard hint, not blocking", () => {
    const root = makeBook();
    const outside = path.join(tempDir(), "marker");
    writeFileSync(outside, "marker");
    symlinkSync(outside, path.join(root, ".capdesk/lock.break"));
    expect(scan(root).findings).toEqual([
      {
        code: "FILE_UNTRACKED",
        message: "the entry is not in the ledger",
        file: ".capdesk/lock.break",
        hint: GUARD_HINT,
        blocking: false,
      },
    ]);
    notOpened(outside);
  });
});

describe("core files", () => {
  it("a ledger that is a symlink, or under a symlinked .capdesk, is CHAIN_BROKEN with no line and nothing else", () => {
    const root = makeBook();
    const copy = path.join(tempDir(), "ledger.jsonl");
    renameSync(path.join(root, LEDGER_FILE), copy);
    symlinkSync(copy, path.join(root, LEDGER_FILE));
    const result = scan(root);
    expect(result.findings).toEqual([
      {
        code: "CHAIN_BROKEN",
        message:
          "the ledger is not a regular file in a real .capdesk directory",
        file: LEDGER_FILE,
        hint: "copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again",
        blocking: true,
      },
    ]);
    notOpened(copy);
  });
});

describe("orderFindings", () => {
  it("orders by file, then code, then raw name bytes", () => {
    const f = (code: string, file: string, raw?: number[]) => ({
      code: code as "FILE_UNTRACKED",
      message: "m",
      file,
      blocking: false,
      ...(raw === undefined ? {} : { raw: Buffer.from(raw) }),
    });
    const shown = `f${String.fromCodePoint(0xfffd)}`;
    expect(
      orderFindings([
        f("FILE_UNTRACKED", shown, [0x66, 0xff]),
        f("UNCOMMITTED", "a"),
        f("FILE_UNTRACKED", shown, [0x66, 0xfe]),
        f("FILE_MODIFIED", "a"),
      ]).map((x) => [x.code, x.file, x.raw?.[1]]),
    ).toEqual([
      ["FILE_MODIFIED", "a", undefined],
      ["UNCOMMITTED", "a", undefined],
      ["FILE_UNTRACKED", shown, 0xfe],
      ["FILE_UNTRACKED", shown, 0xff],
    ]);
  });
});
