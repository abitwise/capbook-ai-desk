// QE CAP-008 re-check of fix round 1 (subtask cap-008-qe2; Tech Lead amendment
// 78ba28ac, ADR-0004 gf-arch24 items 2, 3 and 5, gf-arch45). Edge cases the
// fix round's own tests do not hold:
// - gap 1: nested unsearchable directories, a directory that can be searched
//   but not read, a root that cannot be read, a root or `.capdesk` that cannot
//   be searched (NOT_A_BOOK, never a clean run), an install-listed path below a
//   0644 directory, and no cap on the findings. No FILE_* finding lacks an errno.
// - gap 2: junk ledgers (CR only, NUL bytes, one huge line, a valid prefix then
//   junk, junk as HEAD's ledger) give one CHAIN_BROKEN at the right line in a
//   256 MB heap.
// - gap 4: HEAD naming a blob, a branch ref of 40 zeros and a corrupt commit
//   object are GIT_FAILED; an annotated tag or a valid detached HEAD is not.
// Synthetic temp books only. The chmod cases skip as root (mode bits do not
// bind root); every chmod is restored in afterEach.
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  chmodSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { headState } from "../../src/core/book/git.js";
import { git, makeBook } from "../helpers/book.js";
import {
  bookA,
  brief,
  doctorJson,
  fullSnapshot,
  installFixture,
  testWrite,
  type Problem,
} from "../helpers/doctor.js";

const dist = (rel: string) =>
  fileURLToPath(new URL(`../../dist/${rel}`, import.meta.url));
const BIN = dist("cli/index.js");
const HEAP = "--max-old-space-size=256";
const MIB = 1048576;
const LEDGER = ".capdesk/ledger.jsonl";
const CHILD_MS = 60_000;
const TIMEOUT = 120_000;
const isRoot = process.getuid?.() === 0;
const OTHER_HINT =
  "the core never reads this path: move it out of the book, or leave it";
const CORE_HINT =
  "the core manages this location: record it with capdesk ledger adopt, or remove it";

/** Directories whose mode a test changed; restored to 0700, innermost last set first. */
const chmodded: string[] = [];

// Registered after the helpers' afterEach, so it runs first and the temp books
// can be removed.
afterEach(() => {
  for (const dir of chmodded.splice(0).reverse()) chmodSync(dir, 0o700);
});

function chmodDir(dir: string, mode: number): void {
  chmodSync(dir, mode);
  chmodded.push(dir);
}

const cfm = (errors: Problem[]) =>
  errors.map((e) => [e.code, e.file, e.message]);

/** Every finding about a path names an errno; FILE_MISSING never appears without one. */
function everyFileFindingHasErrno(errors: Problem[]): void {
  for (const e of errors) {
    if (e.file === undefined) continue;
    expect(e.message).toMatch(/\(E[A-Z0-9]+\)$/);
  }
}

describe.skipIf(isRoot)(
  "QE CAP-008 gap 1: unsearchable entries are reported with their errno",
  () => {
    it("nested: a 0644 outer directory hides a/b, whose ledgered a/b/c/x.txt cannot be reached", () => {
      const root = makeBook();
      testWrite(root, { "a/b/c/x.txt": "x\n" });
      chmodDir(path.join(root, "a"), 0o644);
      const r = doctorJson(root);
      expect(r.code).toBe(2);
      expect(cfm(r.errors)).toEqual([
        ["FILE_UNTRACKED", "a/b", "the entry cannot be inspected (EACCES)"],
        [
          "FILE_MISSING",
          "a/b/c/x.txt",
          "the ledgered file cannot be reached (EACCES)",
        ],
      ]);
    });

    it("nested: a 0644 inner directory a/b hides a/b/c; the finding moves one level down", () => {
      const root = makeBook();
      testWrite(root, { "a/b/c/x.txt": "x\n" });
      chmodDir(path.join(root, "a/b"), 0o644);
      const r = doctorJson(root);
      expect(cfm(r.errors)).toEqual([
        ["FILE_UNTRACKED", "a/b/c", "the entry cannot be inspected (EACCES)"],
        [
          "FILE_MISSING",
          "a/b/c/x.txt",
          "the ledgered file cannot be reached (EACCES)",
        ],
      ]);
    });

    it("nested: 0644, then 000, then 0644 is reported once, at the outermost entry the walk cannot inspect", () => {
      const root = makeBook();
      testWrite(root, { "a/b/c/x.txt": "x\n" });
      chmodDir(path.join(root, "a/b/c"), 0o644);
      chmodDir(path.join(root, "a/b"), 0o000);
      chmodDir(path.join(root, "a"), 0o644);
      const r = doctorJson(root);
      expect(cfm(r.errors)).toEqual([
        ["FILE_UNTRACKED", "a/b", "the entry cannot be inspected (EACCES)"],
        [
          "FILE_MISSING",
          "a/b/c/x.txt",
          "the ledgered file cannot be reached (EACCES)",
        ],
      ]);
    });

    it("a 000 directory beside readable siblings: only its own ledgered path is unreachable, siblings are checked as usual", () => {
      const root = makeBook();
      testWrite(root, { "a/b/x.txt": "x\n", "a/y.txt": "y\n" });
      mkdirSync(path.join(root, "a/u"));
      writeFileSync(path.join(root, "a/u/z.txt"), "z\n");
      chmodDir(path.join(root, "a/b"), 0o000);
      const r = doctorJson(root);
      expect(cfm(r.errors)).toEqual([
        ["FILE_UNTRACKED", "a/b", "the directory cannot be listed (EACCES)"],
        [
          "FILE_MISSING",
          "a/b/x.txt",
          "the ledgered file cannot be reached (EACCES)",
        ],
        ["FILE_UNTRACKED", "a/u/z.txt", "the entry is not in the ledger"],
      ]);
    });

    it("a directory that can be searched but not read (0311) cannot be listed", () => {
      const root = makeBook();
      testWrite(root, { "d/x.txt": "x\n" });
      chmodDir(path.join(root, "d"), 0o311);
      const r = doctorJson(root);
      expect(cfm(r.errors)).toEqual([
        ["FILE_UNTRACKED", "d", "the directory cannot be listed (EACCES)"],
        [
          "FILE_MISSING",
          "d/x.txt",
          "the ledgered file cannot be reached (EACCES)",
        ],
      ]);
    });

    it("a book root that can be searched but not read (0311): the three core reads name EACCES, nothing is clean", () => {
      const root = makeBook();
      chmodDir(root, 0o311);
      const r = doctorJson(root);
      expect(r.code).toBe(2);
      expect(r.errors.map((e) => [e.code, e.file, e.message, e.line])).toEqual([
        [
          "CHAIN_BROKEN",
          LEDGER,
          "the ledger cannot be read (EACCES)",
          undefined,
        ],
        [
          "CONFIG_INVALID",
          ".capdesk/config.yaml",
          "the config file cannot be read (EACCES)",
          undefined,
        ],
        [
          "INSTALL_DRIFT",
          ".capdesk/install.json",
          "the install file cannot be read (EACCES)",
          undefined,
        ],
      ]);
    });

    it("a book root or .capdesk that cannot be searched is NOT_A_BOOK, exit 2, never a clean run (ADR-0026 gf-arch26)", () => {
      for (const [target, mode] of [
        ["", 0o644],
        ["", 0o000],
        [".capdesk", 0o644],
        [".capdesk", 0o000],
      ] as const) {
        const root = makeBook();
        chmodDir(path.join(root, target), mode);
        const r = doctorJson(root);
        expect([r.code, r.ok, r.errors.map((e) => e.code)]).toEqual([
          2,
          false,
          ["NOT_A_BOOK"],
        ]);
      }
    });

    it("an install-listed path below a 0644 directory is INSTALL_DRIFT cannot be read (EACCES) and FILE_UNTRACKED, not missing (gf-arch45)", () => {
      const root = makeBook();
      mkdirSync(path.join(root, "kit"));
      installFixture(root, { "kit/x.md": "k\n" });
      expect(doctorJson(root).code).toBe(0);
      chmodDir(path.join(root, "kit"), 0o644);
      const r = doctorJson(root);
      expect(r.errors.map((e) => [e.code, e.file, e.message, e.hint])).toEqual([
        [
          "FILE_UNTRACKED",
          "kit/x.md",
          "the entry cannot be inspected (EACCES)",
          OTHER_HINT,
        ],
        [
          "INSTALL_DRIFT",
          "kit/x.md",
          "the installed file cannot be read (EACCES)",
          "restore the file from git, or generate the harness adapter again",
        ],
      ]);
    });

    it("a 0644 directory with 21 entries gives 21 findings, uncapped, with the hint by location", () => {
      const root = makeBook();
      const names = Array.from(
        { length: 20 },
        (_, i) => `u${String(i).padStart(2, "0")}.yaml`,
      );
      for (const n of names) writeFileSync(path.join(root, "prices", n), "u\n");
      mkdirSync(path.join(root, "prices/sub"));
      chmodDir(path.join(root, "prices"), 0o644);
      const r = doctorJson(root);
      expect(r.code).toBe(2);
      // By file, UTF-16 code unit: "sub" sorts before "u00.yaml".
      expect(brief(r.errors)).toEqual([
        "FILE_UNTRACKED prices/sub",
        ...names.map((n) => `FILE_UNTRACKED prices/${n}`),
      ]);
      for (const e of r.errors) {
        expect([e.message, e.hint]).toEqual([
          "the entry cannot be inspected (EACCES)",
          CORE_HINT,
        ]);
      }
    });

    it("a ledgered path that became a 000 directory is FILE_MODIFIED with the errno", () => {
      const root = makeBook();
      testWrite(root, { "k.txt": "k\n" });
      const k = path.join(root, "k.txt");
      // Replace the file with a directory the walk cannot list.
      rmSync(k);
      mkdirSync(k);
      chmodDir(k, 0o000);
      const r = doctorJson(root);
      expect(cfm(r.errors)).toEqual([
        ["FILE_MODIFIED", "k.txt", "the ledgered file cannot be read (EACCES)"],
      ]);
    });

    it("across every shape above, each finding about a path names an errno", () => {
      const shapes: (() => string)[] = [
        () => {
          const root = makeBook();
          mkdirSync(path.join(root, "notes"));
          writeFileSync(path.join(root, "notes/secret.txt"), "s\n");
          chmodDir(path.join(root, "notes"), 0o644);
          return root;
        },
        () => {
          const root = makeBook();
          testWrite(root, {
            "prices/2026-01-02.yaml": "p: 1\n",
            "locked/x.txt": "x\n",
          });
          chmodDir(path.join(root, "prices"), 0o644);
          chmodDir(path.join(root, "locked"), 0o000);
          return root;
        },
      ];
      for (const make of shapes) {
        const r = doctorJson(make());
        expect(r.code).toBe(2);
        expect(r.errors.length).toBeGreaterThan(0);
        everyFileFindingHasErrno(r.errors);
      }
    });
  },
);

/** Runs `script` as an ES module in a child with a 256 MB heap. */
function child(script: string) {
  return spawnSync(
    process.execPath,
    [HEAP, "--input-type=module", "-e", script],
    { encoding: "utf8", timeout: CHILD_MS, killSignal: "SIGKILL" },
  );
}

describe("QE CAP-008 gap 2: junk ledgers fail at the right line in a 256 MB heap", () => {
  it(
    "checkChain: CR only, NUL bytes, one huge line, 128 MiB of LF, a valid prefix then junk, and junk as HEAD",
    () => {
      const script = [
        `import { checkChain } from ${JSON.stringify(dist("core/book/chain.js"))};`,
        `import { entryLine, makeEntry } from ${JSON.stringify(dist("core/book/ledger.js"))};`,
        `const enc = (s) => new TextEncoder().encode(s);`,
        `const H = "a".repeat(64);`,
        `const mk = (last, p) => makeEntry(last, { at: "2026-11-28T12:00:00.000Z", command: "test", profile: "interactive", run: null, files: [{ op: "write", path: p, sha256: H }] });`,
        `const e1 = mk(undefined, "a.txt"); const e2 = mk(e1, "b.txt"); const e3 = mk(e2, "c.txt");`,
        `const prefix = enc(entryLine(e1) + entryLine(e2) + entryLine(e3));`,
        `const other2 = enc(entryLine(e1) + entryLine(mk(e1, "z.txt")) + entryLine(e3));`,
        `const N = ${String(48 * MIB)};`,
        `const fill = (n, b) => new Uint8Array(n).fill(b);`,
        `const pat = (n, p) => { const u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = p[i % p.length]; return u; };`,
        `const cat = (...parts) => { const len = parts.reduce((s, p) => s + p.length, 0); const u = new Uint8Array(len); let o = 0; for (const p of parts) { u.set(p, o); o += p.length; } return u; };`,
        `const out = {};`,
        `out.cr = checkChain(fill(N, 13), null);`,
        `out.nul = checkChain(fill(N, 0), null);`,
        `out.hugeNoLf = checkChain(fill(N, 0x61), null);`,
        `out.aCrLf = checkChain(pat(N, [0x61, 13, 10]), null);`,
        `out.lf128 = checkChain(fill(128 * 1048576, 10), null);`,
        `out.prefixNulLf = checkChain(cat(prefix, fill(N, 0), enc("\\n")), prefix);`,
        `out.prefixLf = checkChain(cat(prefix, fill(N, 10)), prefix);`,
        `out.prefixNoLf = checkChain(cat(prefix, fill(N, 0x78)), prefix);`,
        `out.prefixCrLf = checkChain(cat(prefix, pat(N, [13, 10])), null);`,
        `out.headDiffers = checkChain(cat(prefix, fill(N, 10)), other2);`,
        `out.headJunk = checkChain(prefix, cat(prefix, fill(N, 10)));`,
        `out.valid = checkChain(prefix, prefix);`,
        `out.valid.entries = out.valid.ok ? out.valid.entries.length : -1;`,
        `process.stdout.write(JSON.stringify(out));`,
      ].join("\n");
      const r = child(script);
      expect([r.signal, r.status]).toEqual([null, 0]);
      const fail = (line: number) => ({ ok: false, line });
      expect(JSON.parse(r.stdout)).toEqual({
        cr: fail(1),
        nul: fail(1),
        hugeNoLf: fail(1),
        aCrLf: fail(1),
        lf128: fail(1),
        prefixNulLf: fail(4),
        prefixLf: fail(4),
        prefixNoLf: fail(4),
        prefixCrLf: fail(4),
        headDiffers: fail(2),
        headJunk: fail(4),
        valid: { ok: true, entries: 3 },
      });
    },
    TIMEOUT,
  );

  it(
    "the dist bin in a 256 MB heap: book A plus 48 MiB of NUL and an LF is exactly 1 CHAIN_BROKEN line 4, writing nothing",
    () => {
      const root = bookA();
      appendFileSync(path.join(root, LEDGER), new Uint8Array(48 * MIB));
      appendFileSync(path.join(root, LEDGER), "\n");
      const before = fullSnapshot(root);
      const r = spawnSync(
        process.execPath,
        [HEAP, BIN, "doctor", "--book", root, "--json"],
        { encoding: "utf8", timeout: CHILD_MS, killSignal: "SIGKILL" },
      );
      expect([r.signal, r.status]).toEqual([null, 2]);
      const body = JSON.parse(r.stdout) as { errors: Problem[] };
      expect(body.errors.map((e) => [e.code, e.file, e.line])).toEqual([
        ["CHAIN_BROKEN", LEDGER, 4],
      ]);
      expect(fullSnapshot(root)).toEqual(before);
    },
    TIMEOUT,
  );
});

describe("QE CAP-008 gap 4: what HEAD resolves to", () => {
  it("HEAD naming a blob, a branch ref of 40 zeros and a corrupt commit object are failed", () => {
    const blob = makeBook();
    const id = git(blob, "rev-parse", "HEAD:instruments.yaml").trim();
    writeFileSync(path.join(blob, ".git/HEAD"), `${id}\n`);
    expect(headState(blob)).toEqual({ state: "failed" });

    const zero = makeBook();
    const ref = git(zero, "symbolic-ref", "HEAD").trim();
    writeFileSync(path.join(zero, ".git", ref), `${"0".repeat(40)}\n`);
    expect(headState(zero)).toEqual({ state: "failed" });

    const corrupt = makeBook();
    const cid = git(corrupt, "rev-parse", "HEAD").trim();
    const obj = path.join(
      corrupt,
      ".git/objects",
      cid.slice(0, 2),
      cid.slice(2),
    );
    chmodSync(obj, 0o644);
    writeFileSync(obj, "corrupt");
    expect(headState(corrupt)).toEqual({ state: "failed" });
  });

  it(
    "doctor on a zero branch ref or a corrupt commit object is exactly 1 GIT_FAILED, exit 1",
    () => {
      const zero = makeBook();
      const ref = git(zero, "symbolic-ref", "HEAD").trim();
      writeFileSync(path.join(zero, ".git", ref), `${"0".repeat(40)}\n`);
      const corrupt = makeBook();
      const cid = git(corrupt, "rev-parse", "HEAD").trim();
      const obj = path.join(
        corrupt,
        ".git/objects",
        cid.slice(0, 2),
        cid.slice(2),
      );
      chmodSync(obj, 0o644);
      writeFileSync(obj, "corrupt");
      for (const root of [zero, corrupt]) {
        const r = doctorJson(root);
        expect([r.code, brief(r.errors)]).toEqual([1, ["GIT_FAILED "]]);
      }
    },
    TIMEOUT,
  );

  it("an annotated tag as a detached HEAD is a commit; a valid detached HEAD gives 0 findings", () => {
    const tagged = makeBook();
    git(
      tagged,
      "-c",
      "user.name=qe",
      "-c",
      "user.email=qe@example.invalid",
      "tag",
      "-a",
      "-m",
      "t",
      "t1",
      "HEAD",
    );
    const tag = git(tagged, "rev-parse", "t1").trim();
    writeFileSync(path.join(tagged, ".git/HEAD"), `${tag}\n`);
    expect(headState(tagged)).toEqual({ state: "commit" });

    const detached = makeBook();
    const id = git(detached, "rev-parse", "HEAD").trim();
    writeFileSync(path.join(detached, ".git/HEAD"), `${id}\n`);
    const r = doctorJson(detached);
    expect([r.code, r.errors]).toEqual([0, []]);
  });
});
