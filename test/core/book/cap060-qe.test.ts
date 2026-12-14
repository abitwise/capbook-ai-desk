// CAP-060 QE: edges of Gap 2 (criteria 1, 2 and 10), N2 (criterion 6, a fault
// on the other write step) and N3 (criterion 9, a zero-padded wide number).
// Each case pins a limit a mutant of the fix would cross: a nested recovering
// write, an empty tree and a gitlink at a deleted path (ADR-0004 cap-060-arch),
// a delete and a write under it in one change set, an owner directory at a
// deleted path with no ledgered file under it (NFR-14 only), a fault on the
// pointer write after the version write, and a 33-digit number of value 1.
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../../src/cli/main.js";
import { VERSION_DIGITS_MAX } from "../../../src/core/book/versions.js";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  commitCount,
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";
import { importOrigin } from "../../helpers/versions.js";

const ID = ["-c", "user.name=t", "-c", "user.email=t@t.invalid"];
const ctx: WriteContext = {
  command: "test write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const STATE = ".capdesk/state.yaml";

function write(root: string, files: Record<string, string | null>) {
  return applyChanges(
    root,
    ctx,
    () =>
      new Map(
        Object.entries(files).map(([p, v]) => [
          p,
          v === null ? null : new TextEncoder().encode(v),
        ]),
      ),
  );
}

function hookFile(root: string): string {
  return path.join(root, ".git", "hooks", "pre-commit");
}

/** Criterion 1's start: `d` committed, its delete refused by a hook, the hook removed. */
function failedDelete(): string {
  const root = makeBook();
  expect(write(root, { d: "d\n" }).ok).toBe(true);
  mkdirSync(path.dirname(hookFile(root)), { recursive: true });
  writeFileSync(hookFile(root), "#!/bin/sh\nexit 1\n");
  chmodSync(hookFile(root), 0o755);
  const commits = commitCount(root);
  expect(write(root, { d: null })).toMatchObject({
    ok: false,
    errors: [{ code: "GIT_FAILED" }],
  });
  expect(commitCount(root)).toBe(commits);
  rmSync(hookFile(root));
  return root;
}

async function doctorList(root: string): Promise<string[]> {
  const r = await run(["doctor", "--book", root, "--json"], {
    now: new Date(NOW),
    env: {},
    cwd: "/",
    host: HOST,
    pid: process.pid,
  });
  return (
    JSON.parse(r.stdout) as { errors: { code: string; file?: string }[] }
  ).errors.map((e) => `${e.code}:${e.file ?? ""}`);
}

async function uncommitted(root: string): Promise<string[]> {
  return (await doctorList(root)).filter((e) => e.startsWith("UNCOMMITTED:"));
}

/** A commit on HEAD made by hand: HEAD's top-level tree plus `extra` records. */
function handCommit(root: string, extra: string): void {
  const top = git(root, "ls-tree", "HEAD");
  const tree = execFileSync("git", ["-C", root, "mktree"], {
    input: `${top}${extra}`,
    encoding: "utf8",
  }).trim();
  const parent = git(root, "rev-parse", "HEAD").trim();
  const commit = git(
    root,
    ...ID,
    "commit-tree",
    tree,
    "-p",
    parent,
    "-m",
    "hand",
  );
  git(root, "update-ref", "HEAD", commit.trim());
}

describe("CAP-060 QE Gap 2: edges of the recovery", () => {
  it("a nested recovering write d/sub/x: exit 0, 1 commit, no file d in HEAD, 0 UNCOMMITTED", async () => {
    const root = failedDelete();
    const commits = commitCount(root);
    expect(write(root, { "d/sub/x": "x\n" })).toMatchObject({ ok: true });
    expect(commitCount(root)).toBe(commits + 1);
    expect(
      git(root, "ls-tree", "-r", "--name-only", "HEAD").split("\n"),
    ).toEqual(expect.arrayContaining(["d/sub/x"]));
    expect(git(root, "cat-file", "-t", "HEAD:d").trim()).toBe("tree");
    expect(git(root, "status", "--porcelain")).toBe("");
    expect(await uncommitted(root)).toEqual([]);
  });

  it("a delete of d and a write of d/x in one change set are refused, nothing written", () => {
    const root = makeBook();
    expect(write(root, { d: "d\n" }).ok).toBe(true);
    const before = snapshot(root);
    expect(write(root, { d: null, "d/x": "x\n" })).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED", file: "d/x" }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("an owner directory at the deleted path with no ledgered file under it: a write elsewhere never stages it (NFR-14)", () => {
    const root = failedDelete();
    mkdirSync(path.join(root, "d"));
    writeFileSync(path.join(root, "d", "notes.txt"), "owner notes\n");
    expect(() => write(root, { e: "e\n" })).not.toThrow();
    expect(git(root, "ls-tree", "-r", "--name-only", "HEAD")).not.toContain(
      "d/notes.txt",
    );
    expect(git(root, "ls-files")).not.toContain("d/notes.txt");
    expect(readFileSync(path.join(root, "d", "notes.txt"), "utf8")).toBe(
      "owner notes\n",
    );
  });
});

describe("CAP-060 QE criterion 10: trees at a deleted path that must not pass", () => {
  it("an empty tree at d (a hand commit) is UNCOMMITTED at d: 0 records under d never pass", async () => {
    const root = failedDelete();
    expect(write(root, { e: "e\n" })).toMatchObject({ ok: true }); // commits the delete
    expect(git(root, "ls-tree", "HEAD", "--", "d")).toBe("");
    expect(await uncommitted(root)).toEqual([]);
    const empty = execFileSync("git", ["-C", root, "mktree"], {
      input: "",
      encoding: "utf8",
    }).trim();
    handCommit(root, `040000 tree ${empty}\td\n`);
    expect(git(root, "ls-tree", "-r", "HEAD", "--", "d")).toBe("");
    expect(await uncommitted(root)).toEqual(["UNCOMMITTED:d"]);
  });

  it("a gitlink at the ledgered write d/x (a hand commit): UNCOMMITTED at d and at d/x", async () => {
    const root = failedDelete();
    expect(write(root, { "d/x": "x\n" })).toMatchObject({ ok: true });
    expect(await uncommitted(root)).toEqual([]);
    const sha = git(root, "rev-parse", "HEAD").trim();
    git(root, "update-index", "--cacheinfo", `160000,${sha},d/x`);
    git(root, ...ID, "commit", "-q", "-m", "gitlink");
    git(root, "reset", "-q");
    expect(git(root, "ls-tree", "-r", "HEAD", "--", "d")).toContain(
      "160000 commit",
    );
    expect(await uncommitted(root)).toEqual([
      "UNCOMMITTED:d",
      "UNCOMMITTED:d/x",
    ]);
  });
});

function change(asOf: string, quantity: string): ScopedChange {
  return {
    account: "A",
    asOf,
    positions: [
      {
        account: "A",
        instrument: "ETF-WORLD",
        quantity,
        cost_basis: "1234.56",
        currency: "EUR",
      },
    ],
    cash: [{ account: "A", currency: "EUR", amount: "500.00" }],
    origin: importOrigin("A"),
  };
}

function bookWithV1(): string {
  const root = makeBook();
  expect(storeScopedVersion(root, ctx, change("2026-11-01", "12.5")).ok).toBe(
    true,
  );
  return root;
}

/** The version files state.yaml names: each as `positions/<NNNN>-<id16>.yaml` on disk. */
function headNamesExistingVersion(root: string): boolean {
  const ids = [
    ...readFileSync(path.join(root, STATE), "utf8").matchAll(
      /sha256:([0-9a-f]{16})/g,
    ),
  ].map((m) => m[1] ?? "");
  const files = readdirSync(path.join(root, "positions"));
  return ids.every((id) => files.some((f) => f.endsWith(`-${id}.yaml`)));
}

describe("CAP-060 QE N2: a fault on the pointer write, after the version write", () => {
  it("state.yaml unchanged and naming a stored version, no ledger entry, no commit, no lock; doctor lists the orphan; the store lands once it is moved", async () => {
    const root = bookWithV1();
    const state = readFileSync(path.join(root, STATE));
    const lines = ledger(root).length;
    const commits = commitCount(root);
    // The pointer's temp path is a directory: its rmSync throws (EISDIR).
    const blocker = path.join(
      root,
      ".capdesk",
      `.state.yaml.${String(process.pid)}.capdesk-tmp`,
    );
    mkdirSync(blocker);
    expect(() =>
      storeScopedVersion(root, ctx, change("2026-11-02", "13")),
    ).toThrow();
    rmSync(blocker, { recursive: true });

    expect(readFileSync(path.join(root, STATE)).equals(state)).toBe(true);
    expect(headNamesExistingVersion(root)).toBe(true);
    expect(ledger(root)).toHaveLength(lines);
    expect(commitCount(root)).toBe(commits);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
    const orphans = readdirSync(path.join(root, "positions")).filter(
      (f) => !f.startsWith("0001-"),
    );
    expect(orphans).toHaveLength(1);
    const orphan = `positions/${orphans[0] ?? ""}`;
    expect(await doctorList(root)).toEqual([`FILE_UNTRACKED:${orphan}`]);

    rmSync(path.join(root, orphan));
    const r = storeScopedVersion(root, ctx, change("2026-11-02", "13"));
    expect(r).toMatchObject({ ok: true, file: orphan });
    expect(headNamesExistingVersion(root)).toBe(true);
    expect(commitCount(root)).toBe(commits + 1);
  });
});

describe("CAP-060 QE N3: the bound is on the digits, not the value", () => {
  it("a planted 33-digit number of value 1 (zero-padded) refuses with 1 FILE_MODIFIED naming it, nothing written", () => {
    const root = bookWithV1();
    const rel = `positions/${"0".repeat(VERSION_DIGITS_MAX)}1-0123456789abcdef.yaml`;
    writeFileSync(path.join(root, rel), "planted\n");
    recordHandEdit(root, rel);
    git(root, "add", "-A", "-f", "--", rel, ".capdesk/ledger.jsonl");
    git(root, ...ID, "commit", "-q", "-m", "plant");
    const before = snapshot(root);
    const r = storeScopedVersion(root, ctx, change("2026-11-02", "13"));
    expect(r).toMatchObject({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          file: rel,
          message: `the version number has more than ${String(VERSION_DIGITS_MAX)} digits`,
        },
      ],
    });
    expect(r.ok ? [] : r.errors).toHaveLength(1);
    expect(snapshot(root)).toEqual(before);
  });
});
