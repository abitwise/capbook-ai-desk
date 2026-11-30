// CAP-104 (ADR-0004 gf-arch67) through the CLI: the commit check covers init
// and `ledger adopt`. The adopt race is deterministic: node:fs is wrapped so
// that, armed once, the writer's rename of strategy.md is followed by a write
// of other bytes to it, after the rename and before commitBook's `git add` (the
// CAP-097 QE close hook, moved to the rename). init's race is a pre-commit hook
// that rewrites a genesis file and runs `git add` on it.
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const seam = vi.hoisted(() => ({
  armed: undefined as string | undefined,
  fired: 0,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    renameSync: ((from: string, to: string) => {
      real.renameSync(from, to);
      if (seam.armed !== undefined && String(to).endsWith("/strategy.md")) {
        const bytes = seam.armed;
        seam.armed = undefined;
        seam.fired++;
        real.writeFileSync(to, bytes);
      }
    }) as RealFs["renameSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../src/cli/main.js");
const { commitCount, git, HOST, ledger, makeBook, NOW, tempDir } =
  await import("../helpers/book.js");
const { testWrite } = await import("../helpers/doctor.js");

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const PAIR = {
  code: "GIT_FAILED",
  message: "git could not confirm that the commit matches the ledger",
  hint: "a file may have changed while capdesk committed it; run capdesk doctor",
};
const APPROVAL = "adopt the owner's edits";

interface Body {
  errors: { code: string; file?: string }[];
}

/** Ledgers strategy.md through the writer, then edits it by hand: a pending OWNER_EDIT. */
function editStrategy(root: string): void {
  expect(testWrite(root, { "strategy.md": "# strategy\n" })).toBe(true);
  writeFileSync(path.join(root, "strategy.md"), "# edited by hand\n");
}

function adopt(root: string, json = true) {
  return run(
    [
      "ledger",
      "adopt",
      "strategy.md",
      "--approval",
      APPROVAL,
      "--book",
      root,
      ...(json ? ["--json"] : []),
    ],
    io,
  );
}

async function doctorList(root: string): Promise<string[]> {
  const r = await run(["doctor", "--book", root, "--json"], io);
  return (JSON.parse(r.stdout) as Body).errors.map(
    (e) => `${e.code}:${e.file ?? ""}`,
  );
}

/** A pre-commit hook (POSIX sh, mode 755) running `body` in `root`. */
function hook(root: string, body: string): void {
  const file = path.join(root, ".git", "hooks", "pre-commit");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `#!/bin/sh\nset -e\ncd '${root}'\n${body}`);
  chmodSync(file, 0o755);
}

beforeEach(() => {
  seam.armed = undefined;
  seam.fired = 0;
});

describe("criterion 2: strategy.md changes after the writer's rename, before the commit", () => {
  it("exit 1 with exactly the pair; entry and approval stay; one adopt commit; doctor lists the path", async () => {
    const root = makeBook();
    editStrategy(root);
    const n = ledger(root).length;
    const commits = commitCount(root);
    seam.armed = "# raced\n";
    const r = await adopt(root);
    expect(seam.fired).toBe(1);
    expect(r.code).toBe(1);
    expect((JSON.parse(r.stdout) as Body).errors).toEqual([PAIR]);
    const entries = ledger(root);
    expect(entries).toHaveLength(n + 1);
    expect(entries.at(-1)).toMatchObject({
      command: "ledger adopt",
      approval: { instruction: APPROVAL, items: [{ kind: "adopt" }] },
    });
    expect(commitCount(root)).toBe(commits + 1);
    expect(
      git(root, "log", "--format=%s")
        .split("\n")
        .filter((s) => s === "capdesk: ledger adopt"),
    ).toHaveLength(1);
    const list = await doctorList(root);
    expect(list).toContain("UNCOMMITTED:strategy.md");
    expect(
      list.filter(
        (e) =>
          e === "OWNER_EDIT:strategy.md" || e === "FILE_MODIFIED:strategy.md",
      ),
    ).toHaveLength(1);
  });
});

describe("criterion 4: init, with a hook that rewrites a genesis file", () => {
  it("exit 1 with exactly the pair", async () => {
    const root = tempDir();
    git(root, "init", "-q");
    hook(
      root,
      "printf 'raced\\n' > unknowns.yaml\ngit add -f -- unknowns.yaml\n",
    );
    const r = await run(["init", "--book", root, "--json"], io);
    expect(r.code).toBe(1);
    expect((JSON.parse(r.stdout) as Body).errors).toEqual([PAIR]);
    expect(commitCount(root)).toBe(1);
  });
});

describe("criterion 7 through the CLI: no false positive", () => {
  it("a clean init: exit 0, no GIT_FAILED", async () => {
    const root = tempDir();
    const r = await run(["init", "--book", root, "--json"], io);
    expect(r.code).toBe(0);
    expect((JSON.parse(r.stdout) as Body).errors).toEqual([]);
    expect(commitCount(root)).toBe(1);
  });

  it("a clean adopt: exit 0, no GIT_FAILED", async () => {
    const root = makeBook();
    editStrategy(root);
    const commits = commitCount(root);
    const r = await adopt(root);
    expect(seam.fired).toBe(0);
    expect(r.code).toBe(0);
    expect((JSON.parse(r.stdout) as Body).errors).toEqual([]);
    expect(commitCount(root)).toBe(commits + 1);
  });
});

describe("criterion 10: the text output holds no raced bytes or git output", () => {
  it("the adopt race without --json: the pair's message, no ZZMARK", async () => {
    const root = makeBook();
    editStrategy(root);
    hook(root, "echo ZZMARK-hook-stderr >&2\n");
    seam.armed = "# ZZMARK raced\n";
    const r = await adopt(root, false);
    expect(seam.fired).toBe(1);
    expect(r.code).toBe(1);
    expect(r.stdout + r.stderr).toContain(PAIR.message);
    expect(r.stdout).not.toContain("ZZMARK");
    expect(r.stderr).not.toContain("ZZMARK");
  });
});

describe("criterion 11: docs/commands.md", () => {
  it("holds both strings of the pair", () => {
    const docs = readFileSync(
      fileURLToPath(new URL("../../docs/commands.md", import.meta.url)),
      "utf8",
    );
    expect(docs).toContain(PAIR.message);
    expect(docs).toContain(PAIR.hint);
  });
});
