// CAP-008 Security S-1 (note 316927bd), fixed per Architect gf-arch48 (note
// 23d9a205, ADR-0004 gf-arch48), R1 and R2. The CLI entry sets
// GIT_NO_LAZY_FETCH=1 before run, so no git child ever fetches a missing object
// from a partial-clone remote: a repository's own config cannot make doctor run
// the remote's uploadpack command, reach the network or rewrite `.git/config`.
// Every child spawned here gets the runner's env minus GIT_NO_LAZY_FETCH, so the
// result does not depend on the runner. Synthetic temp books only.
import { spawnSync } from "node:child_process";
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
import { git, makeBook, tempDir } from "../helpers/book.js";
import { fullSnapshot, type Problem } from "../helpers/doctor.js";

const BIN = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const CHILD_MS = 60_000;
const TIMEOUT = 90_000;

/** The runner's env without GIT_NO_LAZY_FETCH. */
function childEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.GIT_NO_LAZY_FETCH;
  return env;
}

function cli(args: string[]) {
  return spawnSync(process.execPath, [BIN, ...args], {
    encoding: "utf8",
    env: childEnv(),
    timeout: CHILD_MS,
    killSignal: "SIGKILL",
  });
}

/** The loose object file for `id` in `root`'s repository. */
function objectFile(root: string, id: string): string {
  return path.join(root, ".git", "objects", id.slice(0, 2), id.slice(2));
}

/**
 * A committed book made a partial clone of a remote that does not exist, whose
 * uploadpack command would create `<scratch>/MARKER`. The scratch dir is a
 * mkdtemp path: no shell metacharacters.
 */
function partialCloneBook(): { root: string; marker: string } {
  const root = makeBook();
  const scratch = tempDir();
  const marker = path.join(scratch, "MARKER");
  git(
    root,
    "config",
    "remote.origin.url",
    path.join(scratch, "no-such-remote"),
  );
  git(root, "config", "remote.origin.promisor", "true");
  git(root, "config", "extensions.partialClone", "origin");
  git(root, "config", "remote.origin.uploadpack", `touch ${marker}; false`);
  return { root, marker };
}

describe("doctor never lazy-fetches a missing object (S-1, gf-arch48 R1)", () => {
  const cases: [string, (root: string) => string][] = [
    [
      "HEAD's ledger blob",
      (root) => git(root, "rev-parse", "HEAD:.capdesk/ledger.jsonl").trim(),
    ],
    ["HEAD's commit object", (root) => git(root, "rev-parse", "HEAD").trim()],
  ];
  for (const [label, idOf] of cases) {
    it(
      `with ${label} deleted from a partial-clone book: exit 1, exactly one GIT_FAILED, no uploadpack run, .git unchanged`,
      () => {
        const { root, marker } = partialCloneBook();
        const file = objectFile(root, idOf(root));
        expect(existsSync(file)).toBe(true);
        rmSync(file, { force: true });
        const config = readFileSync(path.join(root, ".git", "config"));
        const before = fullSnapshot(root);
        const r = cli(["doctor", "--book", root, "--json"]);
        expect([r.signal, r.status]).toEqual([null, 1]);
        const body = JSON.parse(r.stdout) as { errors: Problem[] };
        expect(body.errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
        expect(existsSync(marker)).toBe(false);
        expect(readFileSync(path.join(root, ".git", "config"))).toEqual(config);
        expect(fullSnapshot(root)).toEqual(before);
      },
      TIMEOUT,
    );
  }
});

describe("the commit path's git children inherit GIT_NO_LAZY_FETCH=1 (S-1, gf-arch48 R2)", () => {
  it(
    "init into a repository with a post-commit hook: exit 0, and the hook sees 1",
    () => {
      const root = tempDir();
      const scratch = tempDir();
      const out = path.join(scratch, "hook.out");
      git(root, "init", "-q");
      const hooks = path.join(root, ".git", "hooks");
      mkdirSync(hooks, { recursive: true });
      const hook = path.join(hooks, "post-commit");
      writeFileSync(hook, `#!/bin/sh\necho "$GIT_NO_LAZY_FETCH" > ${out}\n`);
      chmodSync(hook, 0o755);
      const r = cli(["init", "--book", root]);
      expect([r.signal, r.status]).toEqual([null, 0]);
      expect(readFileSync(out, "utf8")).toBe("1\n");
    },
    TIMEOUT,
  );
});
