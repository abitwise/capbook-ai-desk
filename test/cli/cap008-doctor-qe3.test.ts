// QE CAP-008 integration re-check (cap-008-qe3): more ways to reach a missing
// object than R1 (S-1, ADR-0004 gf-arch48), the variable on every git child the
// CLI starts, and a read that times out late in doctor's run (S-2). Every child
// gets the runner's env minus GIT_NO_LAZY_FETCH and a kill timer. Synthetic temp
// books only.
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  closeSync,
  constants,
  existsSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { git, makeBook, tempDir } from "../helpers/book.js";
import { fullSnapshot, mkfifo, type Problem } from "../helpers/doctor.js";

const BIN = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const CHILD_MS = 60_000;
const TIMEOUT = 90_000;

function childEnv(extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  const env = { ...process.env, ...extra };
  delete env.GIT_NO_LAZY_FETCH;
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

function objectFile(root: string, id: string): string {
  return path.join(root, ".git", "objects", id.slice(0, 2), id.slice(2));
}

/** Lines of `ps` naming a git process whose args hold `root`. */
function gitProcessesIn(root: string): string[] {
  const out = execFileSync("ps", ["-eo", "pid,args"], {
    encoding: "utf8",
    timeout: 5_000,
    killSignal: "SIGKILL",
  });
  return out
    .split("\n")
    .filter((l) => /(^|\/|\s)git(\s|$)/.test(l) && l.includes(root));
}

const fifos: string[] = [];
// Runs before the helpers' temp-dir cleanup: releases any reader still
// blocked on a FIFO (ENXIO: none left).
afterEach(() => {
  for (const fifo of fifos.splice(0)) {
    try {
      closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK));
    } catch {
      // no reader left
    }
  }
});

type Mode = "partialClone" | "promisorOnly";

describe("no lazy fetch through any of doctor's reads (S-1, QE qe3)", () => {
  const objects: [string, (root: string) => string][] = [
    ["HEAD's root tree", (r) => git(r, "rev-parse", "HEAD^{tree}").trim()],
    [
      "the .capdesk subtree",
      (r) => git(r, "rev-parse", "HEAD:.capdesk").trim(),
    ],
    [
      "a ledgered blob in a subtree that is not the ledger (.capdesk/config.yaml, read by step 5)",
      (r) => git(r, "rev-parse", "HEAD:.capdesk/config.yaml").trim(),
    ],
  ];
  const remotes: [string, Mode][] = [
    ["upstream", "partialClone"],
    ["weird-name.x", "partialClone"],
    ["upstream", "promisorOnly"],
  ];
  for (const [remote, mode] of remotes) {
    for (const [label, idOf] of objects) {
      it(
        `remote ${remote} (${mode}), ${label} deleted: exit 1, exactly one GIT_FAILED, no uploadpack run, nothing written`,
        () => {
          const root = makeBook();
          const scratch = tempDir();
          const marker = path.join(scratch, "MARKER");
          git(root, "config", `remote.${remote}.url`, path.join(scratch, "x"));
          git(root, "config", `remote.${remote}.promisor`, "true");
          if (mode === "partialClone") {
            git(root, "config", "extensions.partialClone", remote);
          }
          git(
            root,
            "config",
            `remote.${remote}.uploadpack`,
            `touch ${marker}; false`,
          );
          const file = objectFile(root, idOf(root));
          expect(existsSync(file)).toBe(true);
          rmSync(file);
          const before = fullSnapshot(root);
          const r = cli(["doctor", "--book", root, "--json"]);
          expect([r.signal, r.status]).toEqual([null, 1]);
          const body = JSON.parse(r.stdout) as { errors: Problem[] };
          expect(body.errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
          expect(existsSync(marker)).toBe(false);
          expect(fullSnapshot(root)).toEqual(before);
        },
        TIMEOUT,
      );
    }
  }
});

describe("every git child the CLI starts sees GIT_NO_LAZY_FETCH=1 (S-1, QE qe3)", () => {
  it(
    "a PATH git shim logs the variable: help and error paths start no git; init and doctor start git with 1 only, even when the parent had 0",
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
        `#!/bin/sh\nprintf '%s\\n' "\${GIT_NO_LAZY_FETCH-UNSET}" >> ${log}\nexec ${real} "$@"\n`,
      );
      chmodSync(path.join(shim, "git"), 0o755);
      const env = childEnv({ PATH: `${shim}:${process.env.PATH ?? ""}` });
      const zero = { ...env, GIT_NO_LAZY_FETCH: "0" };
      const book = tempDir();
      const notABook = tempDir();
      const seen = (args: string[], e: NodeJS.ProcessEnv) => {
        writeFileSync(log, "");
        const r = cli(args, e);
        expect(r.signal).toBe(null);
        const values = readFileSync(log, "utf8").split("\n").filter(Boolean);
        return {
          code: r.status,
          values: [...new Set(values)],
          n: values.length,
        };
      };
      for (const args of [
        [],
        ["--help"],
        ["no-such-command"],
        ["doctor", "--bogus"],
        ["doctor", "--book", notABook],
      ]) {
        expect(seen(args, env).n).toBe(0);
      }
      const init = seen(["init", "--book", book], zero);
      expect(init.code).toBe(0);
      expect(init.n).toBeGreaterThan(0);
      expect(init.values).toEqual(["1"]);
      const doc = seen(["doctor", "--book", book, "--json"], zero);
      expect(doc.code).toBe(0);
      expect(doc.n).toBeGreaterThan(0);
      expect(doc.values).toEqual(["1"]);
    },
    TIMEOUT,
  );
});

describe("a read that blocks late in the run is cut off (S-2, QE qe3)", () => {
  it(
    "the ledgered .capdesk/config.yaml blob object is a FIFO, so step 5's cat-file blocks: exit 1, exactly one GIT_FAILED, under 30 s, nothing written, no git process left",
    () => {
      const root = makeBook();
      const id = git(root, "rev-parse", "HEAD:.capdesk/config.yaml").trim();
      const file = objectFile(root, id);
      renameSync(file, `${file}.away`);
      mkfifo(file);
      fifos.push(file);
      const before = fullSnapshot(root);
      const started = Date.now();
      const r = cli(["doctor", "--book", root, "--json"]);
      const ms = Date.now() - started;
      expect([r.signal, r.status]).toEqual([null, 1]);
      const body = JSON.parse(r.stdout) as { errors: Problem[] };
      expect(body.errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
      // The 10 s limit cut it, not some earlier failure.
      expect(ms).toBeGreaterThan(9_000);
      expect(ms).toBeLessThan(30_000);
      expect(fullSnapshot(root)).toEqual(before);
      expect(gitProcessesIn(root)).toEqual([]);
    },
    TIMEOUT,
  );
});
