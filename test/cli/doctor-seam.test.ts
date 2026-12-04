// CAP-008 S1 trigger 4 containment and the "never opened" recorders, in
// process: run(argv, io) on DEFAULT_COMMANDS with node:fs and
// node:child_process wrapped. Every call passes through to the real module
// except at the one point a test injects (Security gf-sec1 section 4). Fixtures
// are synthetic books in temp dirs.
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");
type RealCp = typeof import("node:child_process");
type FsOp = "lstat" | "readdir" | "open" | "fstat" | "read";

const rec = vi.hoisted(() => ({
  opened: [] as string[],
  bytesByPath: new Map<string, number>(),
  /** Bytes read through each descriptor, one entry per open, by path. */
  readsByPath: new Map<string, number[]>(),
  fdPath: new Map<number, string>(),
  fsFault: undefined as { op: FsOp; path: string; error: Error } | undefined,
  gitFault: undefined as { sub: string; holding?: string } | undefined,
}));

const LF = "\n";
const FORGED = `a${LF}capdesk: OK: forged`;
const SECURITY = `Command failed: git ls-tree -- ${FORGED}${LF}fatal: x`;

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const hit = (op: FsOp, p: unknown) =>
    rec.fsFault?.op === op && String(p) === rec.fsFault.path;
  const fdHit = (op: FsOp, fd: number) =>
    rec.fsFault?.op === op && rec.fdPath.get(fd) === rec.fsFault.path;
  const wrapped = {
    ...real,
    lstatSync: ((p: string, ...rest: unknown[]) => {
      if (hit("lstat", p)) throw rec.fsFault?.error ?? new Error("unset");
      return real.lstatSync(p, ...(rest as []));
    }) as RealFs["lstatSync"],
    readdirSync: ((p: string, opts?: unknown) => {
      if (hit("readdir", p)) throw rec.fsFault?.error ?? new Error("unset");
      return real.readdirSync(p, opts as undefined);
    }) as RealFs["readdirSync"],
    openSync: ((p: string, flags: number, mode?: number) => {
      rec.opened.push(String(p));
      if (hit("open", p)) throw rec.fsFault?.error ?? new Error("unset");
      const fd = real.openSync(p, flags, mode);
      rec.fdPath.set(fd, String(p));
      const reads = rec.readsByPath.get(String(p)) ?? [];
      reads.push(0);
      rec.readsByPath.set(String(p), reads);
      return fd;
    }) as RealFs["openSync"],
    fstatSync: ((fd: number) => {
      if (fdHit("fstat", fd)) throw rec.fsFault?.error ?? new Error("unset");
      return real.fstatSync(fd);
    }) as RealFs["fstatSync"],
    readSync: ((
      fd: number,
      buf: Buffer,
      offset: number,
      length: number,
      position: null,
    ) => {
      if (fdHit("read", fd)) throw rec.fsFault?.error ?? new Error("unset");
      const n = real.readSync(fd, buf, offset, length, position);
      const p = rec.fdPath.get(fd);
      if (p !== undefined) {
        rec.bytesByPath.set(p, (rec.bytesByPath.get(p) ?? 0) + n);
        const reads = rec.readsByPath.get(p);
        if (reads !== undefined)
          reads[reads.length - 1] = (reads.at(-1) ?? 0) + n;
      }
      return n;
    }) as RealFs["readSync"],
    closeSync: (fd: number) => {
      rec.fdPath.delete(fd);
      real.closeSync(fd);
    },
  };
  return { ...wrapped, default: wrapped };
});

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<RealCp>();
  const wrapped = {
    ...real,
    execFileSync: ((file: string, args: readonly string[], opts: object) => {
      const f = rec.gitFault;
      if (file === "git" && f !== undefined) {
        const at = args.findIndex((a) => a.startsWith("--work-tree="));
        const rest = args.slice(at + 1);
        if (
          rest[0] === f.sub &&
          (f.holding === undefined || rest.includes(f.holding))
        ) {
          throw new Error(SECURITY);
        }
      }
      return real.execFileSync(file, args, opts as never);
    }) as RealCp["execFileSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../src/cli/main.js");
const { HOST, makeBook, NOW, tempDir } = await import("../helpers/book.js");
const { bookB, installJson, mkfifo, padInstall, rewriteLine, testWrite } =
  await import("../helpers/doctor.js");

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

beforeEach(() => {
  rec.opened = [];
  rec.bytesByPath.clear();
  rec.readsByPath.clear();
  rec.fdPath.clear();
  rec.fsFault = undefined;
  rec.gitFault = undefined;
});

interface Body {
  errors: { code: string; message: string; file?: string; hint?: string }[];
  data: Record<string, unknown>;
}

async function both(root: string) {
  rec.opened = [];
  rec.bytesByPath.clear();
  const text = await run(["doctor", "--book", root], io);
  const json = await run(["doctor", "--book", root, "--json"], io);
  return { text, json, body: JSON.parse(json.stdout) as Body };
}

const capdeskLines = (stderr: string) =>
  stderr.split("\n").filter((l) => l.startsWith("capdesk:"));

/** Book B with line 3's only path forged to FORGED (absent, not committed). */
function forgedBook(): string {
  const root = bookB();
  rewriteLine(root, 3, (e) => ({
    ...e,
    files: [{ op: "write", path: FORGED, sha256: "a".repeat(64) }],
  }));
  return root;
}

describe("a git failure echoes nothing (gf-sec1 section 4)", () => {
  const points: [string, { sub: string; holding?: string }][] = [
    ["ls-tree holding the forged path", { sub: "ls-tree", holding: FORGED }],
    ["cat-file", { sub: "cat-file" }],
    ["rev-parse", { sub: "rev-parse" }],
    [
      "headBlob of the ledger",
      { sub: "ls-tree", holding: ".capdesk/ledger.jsonl" },
    ],
  ];
  for (const [label, fault] of points) {
    it(`at ${label}: exit 1, one GIT_FAILED line, no forged or fatal line`, async () => {
      const root = forgedBook();
      rec.gitFault = fault;
      const { text, json, body } = await both(root);
      expect(text.code).toBe(1);
      const lines = capdeskLines(text.stderr);
      expect(
        lines.filter((l) => l.startsWith("capdesk: GIT_FAILED:")),
      ).toHaveLength(1);
      const all = text.stderr.split("\n");
      expect(all.some((l) => l.startsWith("capdesk: OK: forged"))).toBe(false);
      expect(all.some((l) => l.startsWith("fatal:"))).toBe(false);
      expect(lines).toHaveLength(body.errors.length);
      expect(json.code).toBe(1);
      expect(capdeskLines(json.stderr)).toEqual([]);
      const git = body.errors.filter((e) => e.code === "GIT_FAILED");
      expect(git).toHaveLength(1);
      expect(git[0]?.message).toBe("git could not read the book's repository");
      for (const e of body.errors) {
        expect(`${e.message}${e.hint ?? ""}`).not.toMatch(/forged|fatal/);
      }
      expect(JSON.stringify(body.data)).not.toMatch(/forged|fatal/);
      expect(json.stdout).not.toMatch(/fatal/);
    });
  }
});

describe("an fs error echoes nothing (S1 trigger 4)", () => {
  const forgedError = () =>
    Object.assign(new Error(`x${LF}capdesk: OK: forged`), { code: "EACCES" });

  for (const op of ["readdir", "open", "fstat", "read"] as const) {
    it(`${op} throwing gives exit 2, no GIT_FAILED, and the item 2 finding with (EACCES)`, async () => {
      const root = makeBook();
      if (op === "readdir") {
        mkdirSync(path.join(root, "sub"));
        writeFileSync(path.join(root, "sub/f.txt"), "x");
      }
      const target =
        op === "readdir"
          ? path.join(root, "sub")
          : path.join(root, "instruments.yaml");
      rec.fsFault = { op, path: target, error: forgedError() };
      const { text, json, body } = await both(root);
      expect([text.code, json.code]).toEqual([2, 2]);
      expect(body.errors.map((e) => [e.code, e.file, e.message])).toEqual([
        op === "readdir"
          ? ["FILE_UNTRACKED", "sub", "the directory cannot be listed (EACCES)"]
          : [
              "FILE_MODIFIED",
              "instruments.yaml",
              "the ledgered file cannot be read (EACCES)",
            ],
      ]);
      expect(json.stdout + text.stderr).not.toContain("forged");
    });
  }

  it("lstat throwing is reported: FILE_MODIFIED with the errno, exit 2, nothing echoed", async () => {
    const root = makeBook();
    rec.fsFault = {
      op: "lstat",
      path: path.join(root, "instruments.yaml"),
      error: forgedError(),
    };
    const { text, json, body } = await both(root);
    expect([text.code, json.code]).toEqual([2, 2]);
    expect(body.errors.map((e) => [e.code, e.file, e.message])).toEqual([
      [
        "FILE_MODIFIED",
        "instruments.yaml",
        "the ledgered file cannot be read (EACCES)",
      ],
    ]);
    expect(json.stdout + text.stderr).not.toContain("forged");
  });
});

describe("the install bound (criterion 29)", () => {
  it("reads at most 65537 bytes of a 65537-byte install.json and never opens AGENTS.md", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
    testWrite(root, {
      ".capdesk/install.json": padInstall(
        installJson({ "AGENTS.md": "# a\n" }),
        65537,
      ),
    });
    const install = path.join(root, ".capdesk/install.json");
    rec.opened = [];
    rec.readsByPath.clear();
    const result = await run(["doctor", "--book", root, "--json"], io);
    expect(result.code).toBe(2);
    // Two opens: the bounded read for the install check, and the streamed
    // hash of the ledgered file. Neither descriptor reads more than 65537 bytes.
    const reads = rec.readsByPath.get(install) ?? [];
    expect(reads.length).toBeGreaterThan(0);
    for (const n of reads) expect(n).toBeLessThanOrEqual(65537);
    expect(rec.opened).not.toContain(path.join(root, "AGENTS.md"));
  });

  it("opens AGENTS.md once at exactly 65536 bytes", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
    testWrite(root, {
      ".capdesk/install.json": padInstall(
        installJson({ "AGENTS.md": "# a\n" }),
        65536,
      ),
    });
    rec.opened = [];
    const result = await run(["doctor", "--book", root, "--json"], io);
    expect(result.code).toBe(0);
    expect(
      rec.opened.filter((p) => p === path.join(root, "AGENTS.md")),
    ).toHaveLength(1);
  });
});

describe("the open recorder (criteria 13, 15, 18, 26, 28)", () => {
  /** No recorded open names `abs` or anything below it. */
  function notOpened(abs: string): void {
    expect(
      rec.opened.filter((p) => p === abs || p.startsWith(`${abs}/`)),
    ).toEqual([]);
  }

  it(
    "criterion 13: forged paths are never opened",
    { timeout: 15_000 },
    async () => {
      const outsideDir = tempDir();
      for (const forged of [
        "../outside.txt",
        path.join(outsideDir, "abs.txt"),
        ".GIT/config",
        ".capdesk/lock.break",
      ]) {
        const root = bookB();
        writeFileSync(path.join(path.dirname(root), "outside.txt"), "x");
        writeFileSync(path.join(outsideDir, "abs.txt"), "x");
        rewriteLine(root, 3, (e) => ({
          ...e,
          files: [{ op: "write", path: forged, sha256: "a".repeat(64) }],
        }));
        const { body } = await both(root);
        expect(body.errors.map((e) => [e.code, e.file])).toEqual([
          ["CHAIN_BROKEN", ".capdesk/ledger.jsonl"],
        ]);
        notOpened(path.join(path.dirname(root), "outside.txt"));
        notOpened(path.join(outsideDir, "abs.txt"));
        notOpened(path.join(root, ".GIT"));
        notOpened(path.join(root, ".capdesk/lock.break"));
      }
    },
  );

  it("criteria 15, 18, 26 and 28: link targets, FIFOs, the lock, the guard and outside install paths are never opened", async () => {
    const root = makeBook();
    writeFileSync(path.join(path.dirname(root), "outside.txt"), "x");
    testWrite(root, {
      ".capdesk/install.json": installJson({ "../outside.txt": "x" }),
    });
    const outside = path.join(tempDir(), "marker");
    writeFileSync(outside, "marker");
    rmSync(path.join(root, "instruments.yaml"));
    symlinkSync(outside, path.join(root, "instruments.yaml"));
    mkfifo(path.join(root, "drop.fifo"));
    rmSync(path.join(root, ".capdesk/config.yaml"));
    mkfifo(path.join(root, ".capdesk/config.yaml"));
    symlinkSync(outside, path.join(root, ".capdesk/lock"));
    mkfifo(path.join(root, ".capdesk/lock.break"));
    const { body } = await both(root);
    expect(body.errors.map((e) => [e.code, e.file])).toEqual([
      ["CONFIG_INVALID", ".capdesk/config.yaml"],
      ["FILE_MODIFIED", ".capdesk/config.yaml"],
      ["INSTALL_DRIFT", ".capdesk/install.json"],
      ["FILE_UNTRACKED", ".capdesk/lock"],
      ["FILE_UNTRACKED", ".capdesk/lock.break"],
      ["FILE_UNTRACKED", "drop.fifo"],
      ["FILE_MODIFIED", "instruments.yaml"],
    ]);
    notOpened(outside);
    notOpened(path.join(path.dirname(root), "outside.txt"));
    for (const p of [
      "instruments.yaml",
      "drop.fifo",
      ".capdesk/config.yaml",
      ".capdesk/lock",
      ".capdesk/lock.break",
    ]) {
      notOpened(path.join(root, p));
    }
  });
});

describe("the install check in process (ADR-0005 gf-arch26)", () => {
  const AGENTS = "AGENTS.md";

  async function findings(root: string): Promise<string[]> {
    const { body } = await both(root);
    return body.errors.map((e) => `${e.code} ${e.file ?? ""}: ${e.message}`);
  }

  function listed(): string {
    const root = makeBook();
    writeFileSync(path.join(root, AGENTS), "# a\n");
    testWrite(root, {
      ".capdesk/install.json": installJson({ [AGENTS]: "# a\n" }),
    });
    return root;
  }

  it(
    "gives one finding per listed-path class",
    { timeout: 15_000 },
    async () => {
      const changed = listed();
      writeFileSync(path.join(changed, AGENTS), "# b\n");
      const missing = listed();
      rmSync(path.join(missing, AGENTS));
      const fifo = listed();
      rmSync(path.join(fifo, AGENTS));
      mkfifo(path.join(fifo, AGENTS));
      const failing = listed();
      rec.fsFault = {
        op: "open",
        path: path.join(failing, AGENTS),
        error: Object.assign(new Error("x"), { code: "EIO" }),
      };
      expect(await findings(failing)).toEqual([
        `FILE_UNTRACKED ${AGENTS}: the entry is not in the ledger`,
        `INSTALL_DRIFT ${AGENTS}: the installed file cannot be read (EIO)`,
      ]);
      rec.fsFault = undefined;
      expect(await findings(changed)).toEqual([
        `FILE_UNTRACKED ${AGENTS}: the entry is not in the ledger`,
        `INSTALL_DRIFT ${AGENTS}: the installed file differs from the install list`,
      ]);
      expect(await findings(missing)).toEqual([
        `INSTALL_DRIFT ${AGENTS}: the installed file is missing`,
      ]);
      expect(await findings(fifo)).toEqual([
        `FILE_UNTRACKED ${AGENTS}: the entry is not in the ledger`,
        `INSTALL_DRIFT ${AGENTS}: the installed file is not a regular file`,
      ]);
    },
  );

  it(
    "gives one finding naming install.json per install-file class",
    { timeout: 15_000 },
    async () => {
      const bad = makeBook();
      testWrite(bad, { ".capdesk/install.json": '{"files":[1]}' });
      const refused = makeBook();
      testWrite(refused, {
        ".capdesk/install.json": installJson({ "../x": "x" }),
      });
      const unreadable = makeBook();
      testWrite(unreadable, { ".capdesk/install.json": installJson({}) });
      const link = makeBook();
      symlinkSync("nowhere", path.join(link, ".capdesk/install.json"));
      const install = ".capdesk/install.json";
      expect(await findings(bad)).toEqual([
        `INSTALL_DRIFT ${install}: the install file is not a valid install list`,
      ]);
      expect(await findings(refused)).toEqual([
        `INSTALL_DRIFT ${install}: the install file lists a path the core refuses`,
      ]);
      expect(await findings(link)).toEqual([
        `FILE_UNTRACKED ${install}: the entry is not in the ledger`,
        `INSTALL_DRIFT ${install}: the install file is not a regular file`,
      ]);
      rec.fsFault = {
        op: "open",
        path: path.join(unreadable, install),
        error: Object.assign(new Error("x"), { code: "EIO" }),
      };
      expect(await findings(unreadable)).toEqual([
        `FILE_MODIFIED ${install}: the ledgered file cannot be read (EIO)`,
        `INSTALL_DRIFT ${install}: the install file cannot be read (EIO)`,
      ]);
    },
  );
});
