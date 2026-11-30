// CAP-104 QE (ADR-0004 gf-arch67, NFR-14) through the CLI text output: the
// second fixed pair carries no path, sha, raced byte or git output. The races
// are pre-commit hooks (POSIX sh, mode 755) that stage other bytes and print a
// mark to stdout and stderr; criterion 10's CAP-104 test pins ZZMARK only.
import { chmodSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const { run } = await import("../../src/cli/main.js");
const { commitCount, git, HOST, makeBook, NOW, tempDir } =
  await import("../helpers/book.js");
const { testWrite } = await import("../helpers/doctor.js");

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const MESSAGE = "git could not confirm that the commit matches the ledger";
const HINT =
  "a file may have changed while capdesk committed it; run capdesk doctor";

/** A pre-commit hook that stages `raced ZZMARK` for `rel`, restores the disk, and prints the mark. */
function racingHook(root: string, rel: string): string {
  const marker = path.join(tempDir(), "hook-ran");
  const save = path.join(tempDir(), "saved");
  const file = path.join(root, ".git", "hooks", "pre-commit");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(
    file,
    [
      "#!/bin/sh",
      "set -e",
      `: > '${marker}'`,
      `cd '${root}'`,
      "echo ZZMARK-hook-stdout",
      "echo ZZMARK-hook-stderr >&2",
      `cp -- '${rel}' '${save}'`,
      `printf 'raced ZZMARK\\n' > '${rel}'`,
      `git add -f -- '${rel}'`,
      `cp -- '${save}' '${rel}'`,
      "",
    ].join("\n"),
  );
  chmodSync(file, 0o755);
  return marker;
}

/** Every 40- or 64-hex run (a sha-1 or sha-256 id) in `text`. */
const hexIds = (text: string) => text.match(/[0-9a-f]{40,64}/g) ?? [];

describe("the text output of a mismatch holds only the fixed pair", () => {
  it("ledger adopt raced on strategy.md: exit 1; no path, sha, raced byte or hook output", async () => {
    const root = makeBook();
    expect(testWrite(root, { "strategy.md": "# strategy\n" })).toBe(true);
    writeFileSync(path.join(root, "strategy.md"), "# edited by hand\n");
    const marker = racingHook(root, "strategy.md");
    const commits = commitCount(root);
    const r = await run(
      [
        "ledger",
        "adopt",
        "strategy.md",
        "--approval",
        "adopt the owner's edits",
        "--book",
        root,
      ],
      io,
    );
    expect(existsSync(marker)).toBe(true);
    expect(r.code).toBe(1);
    expect(commitCount(root)).toBe(commits + 1);
    expect(git(root, "show", "HEAD:strategy.md")).toBe("raced ZZMARK\n");
    const text = r.stdout + r.stderr;
    expect(text).toContain(MESSAGE);
    expect(text).toContain(HINT);
    for (const banned of ["ZZMARK", "strategy.md", "raced", root]) {
      expect(text).not.toContain(banned);
    }
    expect(hexIds(text)).toEqual([]);
  });

  it("init raced on a genesis file: exit 1; the same, and the JSON errors are exactly the pair", async () => {
    const root = tempDir();
    git(root, "init", "-q");
    // The genesis file must exist before the hook copies it: init writes it.
    const marker = racingHook(root, "unknowns.yaml");
    const r = await run(["init", "--book", root, "--json"], io);
    expect(existsSync(marker)).toBe(true);
    expect(r.code).toBe(1);
    expect(r.stdout + r.stderr).not.toContain("ZZMARK");
    expect(r.stdout + r.stderr).not.toContain("unknowns.yaml");
    expect(hexIds(r.stdout + r.stderr)).toEqual([]);
    expect((JSON.parse(r.stdout) as { errors: unknown[] }).errors).toEqual([
      { code: "GIT_FAILED", message: MESSAGE, hint: HINT },
    ]);
  });
});
