// CAP-107 Part A (R-104-S1, ADR-0004 gf-arch69): the CLI entry sets
// GIT_NO_REPLACE_OBJECTS=1 before run, so every git child reads objects with
// replacement refs off. A pre-commit hook that plants `refs/replace/<raced>`
// can no longer make the real blob of HEAD look like the ledgered bytes to
// CAP-104's check after the commit, doctor's UNCOMMITTED or rule f. Every child
// gets the runner's env minus GIT_NO_REPLACE_OBJECTS, so the result does not
// depend on the runner. Synthetic temp books only; the race is a git hook (POSIX
// sh, mode 755), never a timing loop.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { git, tempDir } from "../helpers/book.js";

const BIN = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const DOCS = fileURLToPath(new URL("../../docs/commands.md", import.meta.url));
const CHILD_MS = 60_000;
const TIMEOUT = 30_000;
const MESSAGE = "git could not confirm that the commit matches the ledger";
const HINT =
  "a file may have changed while capdesk committed it; run capdesk doctor";

/** The runner's env minus GIT_NO_REPLACE_OBJECTS. */
function childEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.GIT_NO_REPLACE_OBJECTS;
  return env;
}

function cli(args: string[], env: NodeJS.ProcessEnv = childEnv()) {
  return spawnSync(process.execPath, [BIN, ...args], {
    encoding: "utf8",
    env,
    timeout: CHILD_MS,
    killSignal: "SIGKILL",
  });
}

interface Problem {
  code: string;
  message: string;
  file?: string;
  hint?: string;
}

/**
 * A pre-commit hook that records the id of the ledgered `unknowns.yaml`,
 * stages other bytes (`git add` after the write: a hook that only writes does
 * not reach a pathspec commit, gf-arch67), then plants a replace ref that makes
 * the raced blob read as the ledgered one.
 */
function replaceHook(root: string): void {
  const file = path.join(root, ".git", "hooks", "pre-commit");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(
    file,
    [
      "#!/bin/sh",
      "set -e",
      `cd '${root}'`,
      "ledgered=$(git hash-object -w -- unknowns.yaml)",
      "printf 'raced\\n' > unknowns.yaml",
      "git add -f -- unknowns.yaml",
      "raced=$(git hash-object -w -- unknowns.yaml)",
      'git replace "$raced" "$ledgered"',
      "",
    ].join("\n"),
  );
  chmodSync(file, 0o755);
}

describe("CAP-107 A1: a planted replace ref no longer hides a raced blob", () => {
  it(
    "init with a hook that races unknowns.yaml and plants a replace ref: exit 1, exactly the pair; doctor lists FILE_MODIFIED and UNCOMMITTED",
    () => {
      const root = tempDir();
      git(root, "init", "-q");
      replaceHook(root);
      const r = cli(["init", "--book", root, "--json"]);
      expect(r.signal).toBe(null);
      // The plant happened.
      expect(
        git(root, "for-each-ref", "refs/replace").split("\n").filter(Boolean),
      ).toHaveLength(1);
      expect(r.status).toBe(1);
      expect((JSON.parse(r.stdout) as { errors: unknown[] }).errors).toEqual([
        { code: "GIT_FAILED", message: MESSAGE, hint: HINT },
      ]);
      const doc = cli(["doctor", "--book", root, "--json"]);
      expect(doc.signal).toBe(null);
      const errors = (JSON.parse(doc.stdout) as { errors: Problem[] }).errors;
      expect(
        errors
          .filter((e) => e.file === "unknowns.yaml")
          .map((e) => e.code)
          .sort(),
      ).toEqual(["FILE_MODIFIED", "UNCOMMITTED"]);
    },
    TIMEOUT,
  );
});

describe("CAP-107 A2: every git child of init and doctor sees GIT_NO_REPLACE_OBJECTS=1", () => {
  it(
    "a PATH git shim logs the variable: with the parent's unset, 0 and 1, every line is exactly 1",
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
      const parents: (string | undefined)[] = [undefined, "0", "1"];
      for (const parent of parents) {
        const env = childEnv();
        env.PATH = `${shim}:${process.env.PATH ?? ""}`;
        if (parent !== undefined) env.GIT_NO_REPLACE_OBJECTS = parent;
        const book = tempDir();
        for (const args of [
          ["init", "--book", book],
          ["doctor", "--book", book, "--json"],
        ]) {
          writeFileSync(log, "");
          const r = cli(args, env);
          expect(r.signal).toBe(null);
          expect(r.status).toBe(0);
          const lines = readFileSync(log, "utf8").split("\n").filter(Boolean);
          expect(lines.length).toBeGreaterThanOrEqual(1);
          expect(lines.every((l) => l === "1")).toBe(true);
        }
      }
    },
    TIMEOUT,
  );
});

describe("CAP-107 A4: the docs name the way to read what doctor compares", () => {
  it("the doctor section holds `git --no-replace-objects`", () => {
    const docs = readFileSync(DOCS, "utf8");
    const start = docs.indexOf("\n### `doctor`");
    expect(start).toBeGreaterThan(-1);
    const next = docs.indexOf("\n### ", start + 1);
    const section = docs.slice(start, next === -1 ? undefined : next);
    expect(section).toContain("git --no-replace-objects");
  });
});
