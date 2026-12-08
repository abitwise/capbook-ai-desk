// QE CAP-008: doctor under swaps, faults and hostile book text, in process.
// run(argv, io) on DEFAULT_COMMANDS with node:fs wrapped (every call passes
// through except at the one point a test arms) and model/hash wrapped to record
// any string that is not well-formed. Covers: an entry swapped between its lstat
// and its open (FIFO, symlink, socket) at a ledgered path, the config, the
// ledger and install.json; R3 at the CLI (descriptors closed); criterion 29 with
// an install.json that is not ledgered; gf-arch37 strings checked before any
// hash; symlinks at path components; and what reaches stdout and stderr.
// Fixtures are synthetic books in temp dirs.
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  /** Every path openSync was called with, in order. */
  opened: [] as string[],
  /** Bytes read through descriptors, summed by path. */
  bytesByPath: new Map<string, number>(),
  fdPath: new Map<number, string>(),
  opens: 0,
  closes: 0,
  /** After the real lstat of this string path, run `swap` once. */
  swapAt: undefined as { path: string; swap: () => void } | undefined,
  /** Right before the real open of this path, run `swap` once (CAP-129). */
  swapAtOpen: undefined as { path: string; swap: () => void } | undefined,
  /** openSync of this path throws `error`. */
  openFault: undefined as { path: string; error: Error } | undefined,
  /** Strings that reached sha256 while not well-formed. */
  illFormedHashed: 0,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    lstatSync: ((p: string, ...rest: unknown[]) => {
      const st = real.lstatSync(p, ...(rest as []));
      const s = rec.swapAt;
      if (s !== undefined && typeof p === "string" && p === s.path) {
        rec.swapAt = undefined;
        s.swap();
      }
      return st;
    }) as RealFs["lstatSync"],
    openSync: ((p: string, flags: number, mode?: number) => {
      rec.opened.push(String(p));
      const so = rec.swapAtOpen;
      if (so !== undefined && String(p) === so.path) {
        rec.swapAtOpen = undefined;
        so.swap();
      }
      if (rec.openFault !== undefined && String(p) === rec.openFault.path) {
        throw rec.openFault.error;
      }
      const fd = real.openSync(p, flags, mode);
      rec.opens += 1;
      rec.fdPath.set(fd, String(p));
      return fd;
    }) as RealFs["openSync"],
    readSync: ((
      fd: number,
      buf: Buffer,
      offset: number,
      length: number,
      position: null,
    ) => {
      const n = real.readSync(fd, buf, offset, length, position);
      const p = rec.fdPath.get(fd);
      if (p !== undefined)
        rec.bytesByPath.set(p, (rec.bytesByPath.get(p) ?? 0) + n);
      return n;
    }) as RealFs["readSync"],
    closeSync: (fd: number) => {
      if (rec.fdPath.has(fd)) rec.closes += 1;
      rec.fdPath.delete(fd);
      real.closeSync(fd);
    },
  };
  return { ...wrapped, default: wrapped };
});

vi.mock("../../src/core/model/hash.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../src/core/model/hash.js")>();
  return {
    ...real,
    sha256: (data: string | Uint8Array) => {
      if (typeof data === "string" && !data.isWellFormed()) {
        rec.illFormedHashed += 1;
      }
      return real.sha256(data);
    },
  };
});

const { run } = await import("../../src/cli/main.js");
const { HOST, makeBook, NOW, tempDir } = await import("../helpers/book.js");
const {
  bookA,
  bookB,
  installJson,
  mkfifo,
  padInstall,
  sha256Hex,
  socketAt,
  testWrite,
} = await import("../helpers/doctor.js");

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const LEDGER = ".capdesk/ledger.jsonl";
const CONFIG = ".capdesk/config.yaml";
const INSTALL = ".capdesk/install.json";
const NOT_REGULAR = "the ledgered path is not a regular file";

interface Err {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}

beforeEach(() => {
  rec.opened = [];
  rec.bytesByPath.clear();
  rec.fdPath.clear();
  rec.opens = 0;
  rec.closes = 0;
  rec.swapAt = undefined;
  rec.swapAtOpen = undefined;
  rec.openFault = undefined;
  rec.illFormedHashed = 0;
});

/** One in-process `doctor --json`; the recorders count this run only. */
async function doctorIn(root: string) {
  rec.opened = [];
  rec.bytesByPath.clear();
  rec.opens = 0;
  rec.closes = 0;
  const json = await run(["doctor", "--book", root, "--json"], io);
  const body = JSON.parse(json.stdout) as { errors: Err[] };
  return {
    code: json.code,
    errors: body.errors,
    stdout: json.stdout,
    stderr: json.stderr,
  };
}

const brief = (errors: Err[]) =>
  errors.map(
    (e) =>
      `${e.code} ${e.file ?? ""}${e.line === undefined ? "" : `:${String(e.line)}`}`,
  );

/**
 * Arms a swap of `rel` for `make(outsidePath)` right after its next string
 * lstat, or (`"open"`) right before its next open.
 */
function armSwap(
  root: string,
  rel: string,
  make: (at: string) => void,
  when: "lstat" | "open" = "lstat",
): string {
  const out = path.join(tempDir(), "swap");
  make(out);
  const swap = {
    path: path.join(root, rel),
    swap: () => renameSync(out, path.join(root, rel)),
  };
  if (when === "open") rec.swapAtOpen = swap;
  else rec.swapAt = swap;
  return out;
}

describe("QE CAP-008: an entry swapped between its lstat and its open", () => {
  it("a ledgered file swapped for a FIFO is FILE_MODIFIED (not regular), returns, and reads 0 bytes", async () => {
    const root = makeBook();
    armSwap(root, "instruments.yaml", (at) => mkfifo(at), "open");
    const r = await doctorIn(root);
    expect(rec.swapAtOpen).toBeUndefined(); // the swap ran
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      ["FILE_MODIFIED instruments.yaml"],
    ]);
    expect(r.errors[0]?.message).toBe(NOT_REGULAR);
    expect(rec.bytesByPath.get(path.join(root, "instruments.yaml")) ?? 0).toBe(
      0,
    );
    expect(rec.closes).toBe(rec.opens);
  });

  it("a ledgered file swapped for a symlink to an outside copy is FILE_MODIFIED, and the target is never opened", async () => {
    const root = makeBook();
    const target = path.join(tempDir(), "target.yaml");
    writeFileSync(target, readFileSync(path.join(root, "instruments.yaml")));
    armSwap(root, "instruments.yaml", (at) => symlinkSync(target, at), "open");
    const r = await doctorIn(root);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      ["FILE_MODIFIED instruments.yaml"],
    ]);
    expect(r.errors[0]?.message).toBe(NOT_REGULAR);
    expect(rec.opened).not.toContain(target);
    expect(r.stdout).not.toContain(target);
  });

  it("a ledgered file swapped for a listening socket is FILE_MODIFIED (not regular), with no errno", async () => {
    const root = makeBook();
    const out = path.join(tempDir(), "sock");
    await socketAt(out);
    rec.swapAtOpen = {
      path: path.join(root, "unknowns.yaml"),
      swap: () => renameSync(out, path.join(root, "unknowns.yaml")),
    };
    const r = await doctorIn(root);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      ["FILE_MODIFIED unknowns.yaml"],
    ]);
    expect(r.errors[0]?.message).toBe(NOT_REGULAR);
  });

  it("the ledger swapped for a FIFO is exactly CHAIN_BROKEN with no line, and returns", async () => {
    const root = bookA();
    armSwap(root, LEDGER, (at) => mkfifo(at));
    const r = await doctorIn(root);
    expect(r.code).toBe(2);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]).toMatchObject({ code: "CHAIN_BROKEN", file: LEDGER });
    expect(r.errors[0]).not.toHaveProperty("line");
    expect(rec.closes).toBe(rec.opens);
  });

  it("the config swapped for a FIFO is CONFIG_INVALID not regular with no field, and FILE_MODIFIED", async () => {
    const root = makeBook();
    armSwap(root, CONFIG, (at) => mkfifo(at), "open");
    const r = await doctorIn(root);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      [`CONFIG_INVALID ${CONFIG}`, `FILE_MODIFIED ${CONFIG}`],
    ]);
    expect(r.errors[0]).toEqual({
      code: "CONFIG_INVALID",
      message: "the config file is not a regular file",
      file: CONFIG,
    });
    expect(rec.bytesByPath.get(path.join(root, CONFIG)) ?? 0).toBe(0);
  });

  it("install.json swapped for a symlink is INSTALL_DRIFT naming it, and no listed path is read", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
    testWrite(root, { [INSTALL]: installJson({ "AGENTS.md": "# a\n" }) });
    const copy = path.join(tempDir(), "install.json");
    writeFileSync(copy, readFileSync(path.join(root, INSTALL)));
    armSwap(root, INSTALL, (at) => symlinkSync(copy, at));
    const r = await doctorIn(root);
    expect(r.code).toBe(2);
    expect(brief(r.errors)).toContain(`INSTALL_DRIFT ${INSTALL}`);
    expect(brief(r.errors)).not.toContain("INSTALL_DRIFT AGENTS.md");
    expect(rec.opened).not.toContain(copy);
    expect(rec.opened).not.toContain(path.join(root, "AGENTS.md"));
  });
});

describe("QE CAP-008: R3 at the CLI, a config read error is CONFIG_INVALID with its errno", () => {
  it("a mode-000 config gives exit 2, CONFIG_INVALID (EACCES) with no field or line, and FILE_MODIFIED (EACCES)", async () => {
    const root = makeBook();
    chmodSync(path.join(root, CONFIG), 0o000);
    try {
      const r = await doctorIn(root);
      expect(r.code).toBe(2);
      expect(r.errors).toEqual([
        {
          code: "CONFIG_INVALID",
          message: "the config file cannot be read (EACCES)",
          file: CONFIG,
        },
        {
          code: "FILE_MODIFIED",
          message: "the ledgered file cannot be read (EACCES)",
          file: CONFIG,
          hint: "restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt",
        },
      ]);
      expect(rec.closes).toBe(rec.opens);
    } finally {
      chmodSync(path.join(root, CONFIG), 0o644);
    }
  });

  it("an EIO from the config open gives exit 2 and the fixed message, with every descriptor closed", async () => {
    const root = makeBook();
    rec.openFault = {
      path: path.join(root, CONFIG),
      error: Object.assign(new Error(`io ${root}`), { code: "EIO" }),
    };
    const r = await doctorIn(root);
    expect(r.code).toBe(2);
    expect(r.errors[0]).toEqual({
      code: "CONFIG_INVALID",
      message: "the config file cannot be read (EIO)",
      file: CONFIG,
    });
    // The hash of the ledgered config hits the same fault.
    expect(r.errors[1]).toMatchObject({
      code: "FILE_MODIFIED",
      file: CONFIG,
      message: "the ledgered file cannot be read (EIO)",
    });
    expect(r.errors).toHaveLength(2);
    expect(rec.closes).toBe(rec.opens);
    expect(`${r.stdout}${r.stderr}`).not.toContain(root);
  });
});

describe("QE CAP-008: criterion 29 with an install.json that is not ledgered", () => {
  it("reads at most 65537 bytes of it in total, and it is FILE_UNTRACKED as well as INSTALL_DRIFT", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
    writeFileSync(
      path.join(root, INSTALL),
      padInstall(installJson({ "AGENTS.md": "# a\n" }), 65537),
    );
    const r = await doctorIn(root);
    expect(r.code).toBe(2);
    const drift = r.errors.filter((e) => e.code === "INSTALL_DRIFT");
    expect(drift).toEqual([
      {
        code: "INSTALL_DRIFT",
        message: "the install file is larger than 65536 bytes",
        file: INSTALL,
        hint: "restore the file from git, or generate the harness adapter again",
      },
    ]);
    expect(brief(r.errors)).toContain("FILE_UNTRACKED AGENTS.md");
    expect(brief(r.errors)).toContain(`FILE_UNTRACKED ${INSTALL}`);
    expect(rec.bytesByPath.get(path.join(root, INSTALL))).toBeLessThanOrEqual(
      65537,
    );
    expect(
      rec.opened.filter((p) => p === path.join(root, INSTALL)),
    ).toHaveLength(1);
    expect(rec.opened).not.toContain(path.join(root, "AGENTS.md"));
  });
});

describe("QE CAP-008: gf-arch37, a string that is not well-formed is not an entry, checked before any hash", () => {
  // The 6-character JSON escape of U+D800, built without typing it.
  const lone = `${String.fromCharCode(92)}ud800`;

  it("a ledger line whose `at` holds a lone surrogate is CHAIN_BROKEN at that line, and sha256 never sees it", async () => {
    // Book B: HEAD does not hold line 3, so only the line rules can catch it.
    const root = bookB();
    const file = path.join(root, LEDGER);
    const lines = readFileSync(file, "utf8").split("\n");
    const entry = JSON.parse(lines[2] as string) as Record<string, unknown>;
    // Build line 3 as canonical ASCII text with the escape (keys sorted, the
    // hash over the ASCII body), so only rule b's well-formedness test fails.
    const sorted = (o: Record<string, unknown>) =>
      JSON.stringify(Object.fromEntries(Object.entries(o).sort()));
    const body: Record<string, unknown> = { ...entry, at: "AT_PLACEHOLDER" };
    delete body.hash;
    const hash = sha256Hex(sorted(body).replace("AT_PLACEHOLDER", lone));
    lines[2] = sorted({ ...body, hash }).replace("AT_PLACEHOLDER", lone);
    writeFileSync(file, lines.join("\n"));
    const r = await doctorIn(root);
    expect(r.code).toBe(2);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]).toMatchObject({
      code: "CHAIN_BROKEN",
      file: LEDGER,
      line: 3,
    });
    expect(rec.illFormedHashed).toBe(0);
  });

  it("install.json with a lone surrogate in a top-level key, or in a value other than a path, is 1 INSTALL_DRIFT naming it", async () => {
    for (const text of [
      `{"files":[{"path":"AGENTS.md","sha256":"${sha256Hex("# a\n")}"}],"k${lone}":1}`,
      `{"files":[{"path":"AGENTS.md","sha256":"${sha256Hex("# a\n")}"}],"harness":"x${lone}"}`,
    ]) {
      const root = makeBook();
      writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
      testWrite(root, { [INSTALL]: text });
      const r = await doctorIn(root);
      expect(r.code).toBe(2);
      expect(r.errors.filter((e) => e.code === "INSTALL_DRIFT")).toEqual([
        expect.objectContaining({
          file: INSTALL,
          message: "the install file is not a valid install list",
        }),
      ]);
      expect(rec.opened).not.toContain(path.join(root, "AGENTS.md"));
      expect(rec.illFormedHashed).toBe(0);
    }
  });
});

describe("QE CAP-008: symlinks at path components, the per-component lstat walk", () => {
  it("a symlinked .capdesk: no file below the link target is opened", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
    testWrite(root, { [INSTALL]: installJson({ "AGENTS.md": "# a\n" }) });
    const copy = path.join(tempDir(), "capdesk");
    renameSync(path.join(root, ".capdesk"), copy);
    symlinkSync(copy, path.join(root, ".capdesk"));
    const r = await doctorIn(root);
    expect(r.code).toBe(2);
    expect(brief(r.errors)).toEqual([
      `CHAIN_BROKEN ${LEDGER}`,
      `CONFIG_INVALID ${CONFIG}`,
    ]);
    expect(rec.opened.filter((p) => p.startsWith(copy))).toEqual([]);
    expect(
      rec.opened.filter((p) => p.startsWith(path.join(root, ".capdesk"))),
    ).toEqual([]);
    // No listed path is read when install.json is not reached as a real file.
    expect(rec.opened).not.toContain(path.join(root, "AGENTS.md"));
    expect(r.stdout).not.toContain(copy);
  });

  it("a ledgered file below a symlinked directory is FILE_MISSING, the link is FILE_UNTRACKED, the target is never opened", async () => {
    const root = makeBook();
    testWrite(root, { "policy/v1.yaml": "v: 1\n" });
    const copy = path.join(tempDir(), "policy");
    renameSync(path.join(root, "policy"), copy);
    symlinkSync(copy, path.join(root, "policy"));
    const r = await doctorIn(root);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      ["FILE_UNTRACKED policy", "FILE_MISSING policy/v1.yaml"],
    ]);
    expect(rec.opened.filter((p) => p.startsWith(copy))).toEqual([]);
  });

  it("an install-listed path below a symlinked directory is INSTALL_DRIFT (missing) and its target is never opened", async () => {
    const root = makeBook();
    const kit = path.join(tempDir(), "kit");
    mkdirSync(kit);
    writeFileSync(path.join(kit, "a.md"), "# a\n");
    symlinkSync(kit, path.join(root, "kit"));
    testWrite(root, { [INSTALL]: installJson({ "kit/a.md": "# a\n" }) });
    const r = await doctorIn(root);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      ["FILE_UNTRACKED kit", "INSTALL_DRIFT kit/a.md"],
    ]);
    expect(r.errors[1]?.message).toBe("the installed file is missing");
    expect(rec.opened.filter((p) => p.startsWith(kit))).toEqual([]);
  });

  it("a FIFO at an install-listed path is INSTALL_DRIFT naming it, returns, and the FIFO is never opened", async () => {
    const root = makeBook();
    testWrite(root, { [INSTALL]: installJson({ "AGENTS.md": "# a\n" }) });
    mkfifo(path.join(root, "AGENTS.md"));
    const r = await doctorIn(root);
    expect(r.code).toBe(2);
    expect(r.errors.find((e) => e.code === "INSTALL_DRIFT")).toMatchObject({
      file: "AGENTS.md",
      message: "the installed file is not a regular file",
    });
    expect(rec.opened).not.toContain(path.join(root, "AGENTS.md"));
  });
});

describe("QE CAP-008: no book text, outside path or thrown text reaches the output", () => {
  // Every message doctor can give, as fixed text or with an ASCII errno.
  const FIXED =
    /^(?:[a-z][a-z0-9 .,;'/_-]*|the [a-z ]+ cannot be (?:read|listed) \([A-Z][A-Z0-9_]*\)|the config file is not valid YAML: .*)$/;

  it("markers in the config, the ledger, install.json and a link target never reach stdout or stderr", async () => {
    const root = bookA();
    const outside = tempDir();
    const target = path.join(outside, "MARKER_TARGET_PATH");
    writeFileSync(target, "MARKER_TARGET_BYTES\n");
    rmSync(path.join(root, "a.txt"));
    symlinkSync(target, path.join(root, "a.txt"));
    writeFileSync(
      path.join(root, CONFIG),
      `${readFileSync(path.join(root, CONFIG), "utf8")}harness: MARKER_CONFIG_VALUE\n`,
    );
    writeFileSync(
      path.join(root, INSTALL),
      `{"files":[],"MARKER_INSTALL_KEY":"MARKER_INSTALL_VALUE"`,
    );
    for (const argv of [
      ["doctor", "--book", root, "--json"],
      ["doctor", "--book", root],
    ]) {
      rec.opened = [];
      const out = await run(argv, io);
      const all = `${out.stdout}${out.stderr}`;
      expect(out.code).toBe(2);
      for (const marker of [
        "MARKER_TARGET_PATH",
        "MARKER_TARGET_BYTES",
        "MARKER_CONFIG_VALUE",
        "MARKER_INSTALL_KEY",
        "MARKER_INSTALL_VALUE",
        outside,
        root,
      ]) {
        expect(all).not.toContain(marker);
      }
      expect(rec.opened).not.toContain(target);
    }
    const r = await doctorIn(root);
    for (const e of r.errors) expect(e.message).toMatch(FIXED);
    // The ledger line's own text never reaches the output either.
    writeFileSync(
      path.join(root, LEDGER),
      `${readFileSync(path.join(root, LEDGER), "utf8")}{"command":"MARKER_LEDGER"}\n`,
    );
    const torn = await doctorIn(root);
    expect(brief(torn.errors)).toContain(`CHAIN_BROKEN ${LEDGER}:4`);
    expect(`${torn.stdout}${torn.stderr}`).not.toContain("MARKER_LEDGER");
  });
});
