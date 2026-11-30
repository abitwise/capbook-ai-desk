// CAP-087 (ADR-0026 gf-arch53, line B): NOT_A_BOOK names the errno when the book
// root or .capdesk cannot be searched. Both forms of the book check (doctor's
// and the H1 form every read and write passes) answer `cannot check for a book
// (<ERRNO>): <dir>` for any lstat failure but an absence (ENOENT, ENOTDIR, or an
// entry of the wrong type), which keeps today's `not a book: <dir>`.
// Seams, not permission fixtures: node:fs is wrapped so the lstat of an exact
// path throws a chosen errno (no chmod, no skips); a 0644 or 000 root or
// .capdesk gives the kernel's EACCES from exactly those lstat calls. ELOOP and
// ENAMETOOLONG also run against real fixtures. Runs are in process.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const seam = vi.hoisted(() => ({
  /** The lstat of exactly this path throws an Error with this code. */
  faults: new Map<string, string>(),
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    lstatSync: ((p: string, ...rest: unknown[]) => {
      const code = seam.faults.get(String(p));
      if (code !== undefined) {
        throw Object.assign(
          new Error(`a\ncapdesk: OK: forged ${code}: lstat '${String(p)}'`),
          { code, syscall: "lstat", path: String(p) },
        );
      }
      return real.lstatSync(p, ...(rest as []));
    }) as RealFs["lstatSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { DEFAULT_COMMANDS } = await import("../../src/cli/commands.js");
type CommandSpec = import("../../src/cli/commands.js").CommandSpec;
const { run } = await import("../../src/cli/main.js");
const { applyChanges } = await import("../../src/core/book/writer.js");
const { fail, succeed } = await import("../../src/core/result.js");
const { HOST, makeBook, NOW, snapshot, tempDir } =
  await import("../helpers/book.js");

const HINT_A = "run capdesk init there, or pass --book <dir>";
const HINT_B =
  "check that the directory and its .capdesk folder can be searched, then run the command again";

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const testRead: CommandSpec = {
  name: "test read",
  summary: "Test command that reads the book",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => succeed("test read", args.asOf, {}),
  text: () => "read\n",
};

const testWrite: CommandSpec = {
  name: "test write",
  summary: "Test command that writes one file",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 1, max: 1 },
  run: (args) => {
    const [p = ""] = args.positionals;
    const result = applyChanges(
      args.book,
      {
        command: "test write",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      () => new Map([[p, new TextEncoder().encode("x")]]),
    );
    return result.ok
      ? succeed("test write", args.asOf, {}, result.warnings)
      : fail("test write", args.asOf, result.errors);
  },
  text: () => "written\n",
};

const REGISTRY = [...DEFAULT_COMMANDS, testRead, testWrite];

interface Body {
  ok: boolean;
  errors: { code: string; message: string; hint?: string; file?: string }[];
}

const capdesk = (root: string) => path.join(root, ".capdesk");
const ledgerOf = (root: string) => path.join(root, ".capdesk/ledger.jsonl");

beforeEach(() => {
  seam.faults.clear();
});

/** THREE: doctor, a read and a write, each in process with --json. */
async function three(root: string) {
  const argvs: [string, string[]][] = [
    ["doctor", ["doctor", "--book", root, "--json"]],
    ["test read", ["test", "read", "--book", root, "--json"]],
    ["test write", ["test", "write", "x.txt", "--book", root, "--json"]],
  ];
  const out: { name: string; code: number; stdout: string; body: Body }[] = [];
  for (const [name, argv] of argvs) {
    const r = await run(argv, io, REGISTRY);
    out.push({
      name,
      code: r.code,
      stdout: r.stdout,
      body: JSON.parse(r.stdout) as Body,
    });
  }
  return out;
}

const refusal = (message: string, hint: string) => [
  { code: "NOT_A_BOOK", message, hint },
];

function expectRefusal(
  runs: Awaited<ReturnType<typeof three>>,
  message: string,
  hint: string,
): void {
  expect(runs.map((r) => r.name)).toEqual([
    "doctor",
    "test read",
    "test write",
  ]);
  for (const r of runs) {
    expect(r.code, r.name).toBe(2);
    expect(r.body.ok, r.name).toBe(false);
    expect(r.body.errors, r.name).toEqual(refusal(message, hint));
  }
}

function expectNoLeak(runs: Awaited<ReturnType<typeof three>>): void {
  for (const r of runs) {
    expect(r.stdout, r.name).not.toContain("forged");
    expect(r.stdout, r.name).not.toContain("lstat '");
  }
}

const cannot = (errno: string, dir: string) =>
  `cannot check for a book (${errno}): ${dir}`;

describe("C1 the book root cannot be searched (0644 or 000: EACCES on both lstat calls)", () => {
  it("doctor, a read and a write each give exactly 1 NOT_A_BOOK naming EACCES, change 0 bytes and take no lock", async () => {
    const root = makeBook();
    const before = snapshot(root);
    seam.faults.set(capdesk(root), "EACCES");
    seam.faults.set(ledgerOf(root), "EACCES");
    const runs = await three(root);
    expectRefusal(runs, cannot("EACCES", root), HINT_B);
    for (const r of runs) {
      expect(r.body.errors[0]?.hint, r.name).not.toContain("capdesk init");
    }
    expectNoLeak(runs);
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  });
});

describe("C2 .capdesk cannot be searched (EACCES on the ledger lstat only)", () => {
  it("the result is exactly as for an unsearchable root, with 0 bytes changed and no lock", async () => {
    const root = makeBook();
    const before = snapshot(root);
    seam.faults.set(ledgerOf(root), "EACCES");
    const runs = await three(root);
    expectRefusal(runs, cannot("EACCES", root), HINT_B);
    for (const r of runs) {
      expect(r.body.errors[0]?.hint, r.name).not.toContain("capdesk init");
    }
    expectNoLeak(runs);
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  });
});

describe("B any other errno is named, and sends nobody to init", () => {
  it.each([
    ["ELOOP", "ELOOP"],
    ["ENAMETOOLONG", "ENAMETOOLONG"],
    ["EIO", "EIO"],
    ["eacces", "UNKNOWN"],
  ])(
    "the ledger lstat failing with %s gives `%s` in the message",
    async (code, named) => {
      const root = makeBook();
      const before = snapshot(root);
      seam.faults.set(ledgerOf(root), code);
      const runs = await three(root);
      expectRefusal(runs, cannot(named, root), HINT_B);
      expectNoLeak(runs);
      expect(snapshot(root)).toEqual(before);
    },
  );

  it("a real symlink loop given as --book gives ELOOP", async () => {
    const tmp = tempDir();
    symlinkSync("b", path.join(tmp, "a"));
    symlinkSync("a", path.join(tmp, "b"));
    const dir = path.join(tmp, "a");
    const runs = await three(dir);
    expectRefusal(runs, cannot("ELOOP", dir), HINT_B);
  });

  it("a real 256-character path component given as --book gives ENAMETOOLONG", async () => {
    const dir = path.join(tempDir(), "n".repeat(256));
    const runs = await three(dir);
    expectRefusal(runs, cannot("ENAMETOOLONG", dir), HINT_B);
  });
});

describe("C3 absence is unchanged", () => {
  function fixtures(): [string, string][] {
    const tmp = tempDir();
    const file = path.join(tmp, "file");
    writeFileSync(file, "x\n");
    const empty = path.join(tmp, "empty");
    mkdirSync(empty);
    const dotFile = path.join(tmp, "dotfile");
    mkdirSync(dotFile);
    writeFileSync(path.join(dotFile, ".capdesk"), "x\n");
    const noLedger = path.join(tmp, "noledger");
    mkdirSync(path.join(noLedger, ".capdesk"), { recursive: true });
    return [
      ["a missing dir", path.join(tmp, "missing")],
      ["a regular file as --book (ENOTDIR)", file],
      ["an empty dir", empty],
      ["a .capdesk that is a regular file", dotFile],
      ["a .capdesk with no ledger", noLedger],
    ];
  }

  it("each of the five absence fixtures gives exactly today's result", async () => {
    for (const [label, dir] of fixtures()) {
      const runs = await three(dir);
      expectRefusal(runs, `not a book: ${dir}`, HINT_A);
      for (const r of runs) {
        expect(r.stdout, `${label} ${r.name}`).not.toContain(
          "cannot check for a book",
        );
      }
    }
  });

  it("a symlinked ledger: a read and a write refuse as today, doctor reports CHAIN_BROKEN", async () => {
    const root = makeBook();
    const outside = path.join(tempDir(), "ledger.copy");
    copyFileSync(ledgerOf(root), outside);
    rmSync(ledgerOf(root));
    symlinkSync(outside, ledgerOf(root));
    const [doctor, read, write] = await three(root);
    for (const r of [read, write]) {
      expect(r?.code, r?.name).toBe(2);
      expect(r?.body.errors, r?.name).toEqual(
        refusal(`not a book: ${root}`, HINT_A),
      );
    }
    expect(doctor?.code).toBe(2);
    expect(doctor?.body.errors.map((e) => e.code)).not.toContain("NOT_A_BOOK");
    expect(
      doctor?.body.errors.some(
        (e) => e.code === "CHAIN_BROKEN" && e.file === ".capdesk/ledger.jsonl",
      ),
    ).toBe(true);
    for (const r of [doctor, read, write]) {
      expect(r?.stdout, r?.name).not.toContain("cannot check for a book");
    }
  });

  it.each(["ENOENT", "ENOTDIR"])(
    "the seam answering %s on the ledger lstat gives the absence result",
    async (code) => {
      const root = makeBook();
      seam.faults.set(ledgerOf(root), code);
      const runs = await three(root);
      expectRefusal(runs, `not a book: ${root}`, HINT_A);
      expectNoLeak(runs);
    },
  );
});
