// CAP-107 QE (cap-107-qe): probes beyond the engineer's A1-A4 and B1-B6.
// Part A (R-104-S1, ADR-0004 gf-arch69): the other committing CLI command
// (`ledger adopt` of a new strategy.md) is not cloaked by a planted replace ref either; replace refs
// present in a clean book change nothing doctor reads, even when the book's
// config or the parent's env config turns core.useReplaceRefs on; a replace ref
// cannot cloak an out-of-band commit; every git child of all four commands, and
// a hook's own git, sees GIT_NO_REPLACE_OBJECTS=1. Part B (G3, ADR-0011
// gf-arch69): the B3 fixture is the hand-staged-ledger case (the disk ledger is
// the true one, HEAD's differs on line 1 only), and the old restore-first
// remedy alone loses it. Every child gets the runner's env minus
// GIT_NO_REPLACE_OBJECTS. Synthetic temp books only; races are git hooks (POSIX
// sh, mode 755), never a timing loop.
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { tempDir } from "../helpers/book.js";

const BIN = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const CHILD_MS = 60_000;
const TIMEOUT = 30_000;
const LEDGER = ".capdesk/ledger.jsonl";
const PAIR = {
  code: "GIT_FAILED",
  message: "git could not confirm that the commit matches the ledger",
  hint: "a file may have changed while capdesk committed it; run capdesk doctor",
};
const NEW_HINT =
  "copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again";

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  hint?: string;
}

/** The runner's env minus GIT_NO_REPLACE_OBJECTS. */
function childEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.GIT_NO_REPLACE_OBJECTS;
  return env;
}

function cli(args: string[], env: NodeJS.ProcessEnv = childEnv()) {
  const r = spawnSync(process.execPath, [BIN, ...args], {
    encoding: "utf8",
    env,
    timeout: CHILD_MS,
    killSignal: "SIGKILL",
  });
  expect(r.signal).toBe(null);
  return r;
}

function errorsOf(stdout: string): Problem[] {
  return (JSON.parse(stdout) as { errors: Problem[] }).errors;
}

/** git as the owner's shell runs it: replace refs honoured, a fixed identity. */
function sh(dir: string, ...args: string[]): string {
  return execFileSync(
    "git",
    [
      "-c",
      "user.name=qe",
      "-c",
      "user.email=qe@localhost.invalid",
      "-C",
      dir,
      ...args,
    ],
    {
      encoding: "utf8",
      env: childEnv(),
      stdio: ["pipe", "pipe", "pipe"],
      timeout: CHILD_MS,
      killSignal: "SIGKILL",
    },
  );
}

/** Writes stdin to the object store; its blob id. */
function blob(dir: string, text: string): string {
  return execFileSync("git", ["-C", dir, "hash-object", "-w", "--stdin"], {
    encoding: "utf8",
    env: childEnv(),
    input: text,
    timeout: CHILD_MS,
    killSignal: "SIGKILL",
  }).trim();
}

function hook(root: string, lines: string[]): void {
  const file = path.join(root, ".git", "hooks", "pre-commit");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(
    file,
    ["#!/bin/sh", "set -e", `cd '${root}'`, ...lines, ""].join("\n"),
  );
  chmodSync(file, 0o755);
}

/** A clean book made by `capdesk init` through the built CLI. */
function cleanBook(): string {
  const root = tempDir();
  sh(root, "init", "-q");
  const r = cli(["init", "--book", root, "--json"]);
  expect(r.status).toBe(0);
  return root;
}

function doctor(root: string, env?: NodeJS.ProcessEnv) {
  const r = cli(["doctor", "--book", root, "--json"], env);
  return { status: r.status, errors: errorsOf(r.stdout) };
}

describe("CAP-107 QE Part A: ledger adopt, the other committing command", () => {
  it(
    "adopt with a hook that races strategy.md and plants a replace ref: exit 1, exactly the pair; doctor lists UNCOMMITTED",
    () => {
      const root = cleanBook();
      writeFileSync(path.join(root, "strategy.md"), "# strategy\nowner edit\n");
      hook(root, [
        "ledgered=$(git hash-object -w -- strategy.md)",
        "printf 'raced\\n' > strategy.md",
        "git add -f -- strategy.md",
        "raced=$(git hash-object -w -- strategy.md)",
        'git replace "$raced" "$ledgered"',
      ]);
      const r = cli([
        "ledger",
        "adopt",
        "strategy.md",
        "--approval",
        "qe probe",
        "--book",
        root,
        "--json",
      ]);
      expect(
        sh(root, "for-each-ref", "refs/replace").split("\n").filter(Boolean),
      ).toHaveLength(1);
      expect(r.status).toBe(1);
      expect(errorsOf(r.stdout)).toEqual([PAIR]);
      rmSync(path.join(root, ".git", "hooks", "pre-commit"));
      expect(
        doctor(root)
          .errors.filter((e) => e.file === "strategy.md")
          .map((e) => e.code),
      ).toContain("UNCOMMITTED");
    },
    TIMEOUT,
  );
});

describe("CAP-107 QE Part A: replace refs in a clean book change nothing capdesk reads", () => {
  const plants: [string, (root: string) => string[]][] = [
    [
      "HEAD's unknowns.yaml blob",
      (root) => {
        sh(
          root,
          "replace",
          sh(root, "rev-parse", "HEAD:unknowns.yaml").trim(),
          blob(root, "fake\n"),
        );
        return ["show", "HEAD:unknowns.yaml"];
      },
    ],
    [
      "HEAD's ledger blob",
      (root) => {
        sh(
          root,
          "replace",
          sh(root, "rev-parse", `HEAD:${LEDGER}`).trim(),
          blob(root, '{"x":1}\n'),
        );
        return ["show", `HEAD:${LEDGER}`];
      },
    ],
    [
      "the HEAD commit (an empty tree)",
      (root) => {
        const empty = sh(
          root,
          "hash-object",
          "-t",
          "tree",
          "-w",
          "/dev/null",
        ).trim();
        const fake = sh(root, "commit-tree", empty, "-m", "fake").trim();
        sh(root, "replace", sh(root, "rev-parse", "HEAD").trim(), fake);
        return ["ls-tree", "-r", "HEAD"];
      },
    ],
  ];
  for (const [name, plant] of plants) {
    it(
      `a replace ref for ${name}: doctor is clean, with core.useReplaceRefs on in the book and in the parent's env config`,
      () => {
        const root = cleanBook();
        const before = sh(root, "show", `HEAD:${LEDGER}`);
        const probe = plant(root);
        // The plant is live for a git that honours replace refs.
        expect(sh(root, ...probe)).not.toBe(
          sh(root, "--no-replace-objects", ...probe),
        );
        expect(sh(root, "--no-replace-objects", "show", `HEAD:${LEDGER}`)).toBe(
          before,
        );
        expect(doctor(root)).toEqual({ status: 0, errors: [] });
        sh(root, "config", "core.useReplaceRefs", "true");
        const env = childEnv();
        env.GIT_CONFIG_COUNT = "1";
        env.GIT_CONFIG_KEY_0 = "core.useReplaceRefs";
        env.GIT_CONFIG_VALUE_0 = "true";
        expect(doctor(root, env)).toEqual({ status: 0, errors: [] });
      },
      TIMEOUT,
    );
  }

  it(
    "a replace ref cannot cloak an out-of-band commit of other bytes: doctor lists UNCOMMITTED; git --no-replace-objects shows the bytes doctor compares",
    () => {
      const root = cleanBook();
      const file = path.join(root, "unknowns.yaml");
      const ledgered = readFileSync(file, "utf8");
      const ledgeredId = sh(root, "rev-parse", "HEAD:unknowns.yaml").trim();
      writeFileSync(file, "other\n");
      sh(root, "add", "unknowns.yaml");
      sh(root, "commit", "-q", "-m", "out of band");
      const raced = sh(root, "rev-parse", "HEAD:unknowns.yaml").trim();
      writeFileSync(file, ledgered);
      sh(root, "replace", raced, ledgeredId);
      expect(sh(root, "show", "HEAD:unknowns.yaml")).toBe(ledgered);
      expect(
        sh(root, "--no-replace-objects", "show", "HEAD:unknowns.yaml"),
      ).toBe("other\n");
      const d = doctor(root);
      expect(d.status).toBe(2);
      expect(d.errors.map((e) => [e.code, e.file])).toEqual([
        ["UNCOMMITTED", "unknowns.yaml"],
      ]);
    },
    TIMEOUT,
  );
});

describe("CAP-107 QE Part A: every git child of every command, and a hook's git, sees 1", () => {
  it(
    "a PATH git shim over init, ledger adopt, doctor and positions diff, parent unset, empty and 0; the pre-commit hook's env is 1",
    () => {
      const real = execFileSync("sh", ["-c", "command -v git"], {
        encoding: "utf8",
        timeout: 5_000,
        killSignal: "SIGKILL",
      }).trim();
      const shim = tempDir();
      const log = path.join(shim, "log");
      writeFileSync(
        path.join(shim, "git"),
        `#!/bin/sh\nprintf '%s\\n' "\${GIT_NO_REPLACE_OBJECTS-UNSET}" >> ${log}\nexec ${real} "$@"\n`,
      );
      chmodSync(path.join(shim, "git"), 0o755);
      for (const parent of [undefined, "", "0"]) {
        const env = childEnv();
        env.PATH = `${shim}:${process.env.PATH ?? ""}`;
        if (parent !== undefined) env.GIT_NO_REPLACE_OBJECTS = parent;
        const book = tempDir();
        const out = tempDir();
        sh(book, "init", "-q");
        hook(book, [
          `printf '%s\\n' "\${GIT_NO_REPLACE_OBJECTS-UNSET}" >> '${out}/hook-env'`,
        ]);
        const steps: [string[], number][] = [
          [["init", "--book", book, "--json"], 0],
          [
            [
              "ledger",
              "adopt",
              "strategy.md",
              "--approval",
              "qe",
              "--book",
              book,
              "--json",
            ],
            0,
          ],
          [["doctor", "--book", book, "--json"], 0],
          [["positions", "diff", "--book", book, "--json"], 2],
        ];
        for (const [args, status] of steps) {
          if (args[0] === "ledger")
            writeFileSync(path.join(book, "strategy.md"), "# strategy\nedit\n");
          writeFileSync(log, "");
          const r = cli(args, env);
          expect(r.status).toBe(status);
          const lines = readFileSync(log, "utf8").split("\n").filter(Boolean);
          expect(lines.length).toBeGreaterThanOrEqual(1);
          expect(lines.filter((l) => l !== "1")).toEqual([]);
        }
        // init and adopt each committed once, through the hook.
        expect(readFileSync(path.join(out, "hook-env"), "utf8")).toBe("1\n1\n");
      }
    },
    TIMEOUT,
  );
});

describe("CAP-107 QE Part B: the B3 fixture is the hand-staged-ledger case", () => {
  it(
    "the disk ledger is the true one, HEAD's differs only by line 1's leading space; restoring from git alone keeps CHAIN_BROKEN, committing the copy clears it",
    () => {
      const root = tempDir();
      const out = tempDir();
      sh(root, "init", "-q");
      hook(root, [
        `cp -- ${LEDGER} '${out}/ledger.true'`,
        `sed '1s/^/ /' '${out}/ledger.true' > ${LEDGER}`,
        `git add -f -- ${LEDGER}`,
        `cp -- '${out}/ledger.true' ${LEDGER}`,
        `touch '${out}/hook-ran'`,
      ]);
      expect(cli(["init", "--book", root, "--json"]).status).toBe(0);
      expect(existsSync(path.join(out, "hook-ran"))).toBe(true);
      rmSync(path.join(root, ".git", "hooks", "pre-commit"));
      const disk = readFileSync(path.join(root, LEDGER), "utf8");
      const head = sh(root, "--no-replace-objects", "show", `HEAD:${LEDGER}`);
      // The disk holds exactly what capdesk wrote; HEAD holds the staged bytes.
      expect(disk).toBe(readFileSync(path.join(out, "ledger.true"), "utf8"));
      expect(head).toBe(` ${disk}`);
      expect(doctor(root)).toEqual({
        status: 2,
        errors: [
          {
            code: "CHAIN_BROKEN",
            message: "the ledger chain is broken at this line",
            file: LEDGER,
            line: 1,
            hint: NEW_HINT,
          },
        ],
      });
      // The old remedy alone (restore from git) overwrites the true ledger and
      // the book stays broken.
      sh(root, "checkout", "HEAD", "--", LEDGER);
      expect(readFileSync(path.join(root, LEDGER), "utf8")).toBe(head);
      expect(doctor(root).errors.map((e) => [e.code, e.line])).toEqual([
        ["CHAIN_BROKEN", 1],
      ]);
      // The copy the new hint keeps is the true ledger: committed, doctor is clean.
      writeFileSync(path.join(root, LEDGER), disk);
      sh(root, "add", "-f", "--", LEDGER);
      sh(root, "commit", "-q", "-m", "owner commits the true ledger");
      expect(doctor(root)).toEqual({ status: 0, errors: [] });
    },
    TIMEOUT,
  );
});
