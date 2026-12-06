// CAP-107 Part B (G3, ADR-0011 gf-arch69): the CHAIN_BROKEN hint tells the owner
// to copy the disk ledger out of the book before restoring it from git, because
// a pre-commit hook can stage other bytes of .capdesk/ledger.jsonl into the
// commit and leave the disk true (CAP-104's check skips the ledger file,
// ADR-0004 gf-arch67 item 6). The race is a git hook (POSIX sh, mode 755):
// `init` through the built CLI is the committing write, and the next writes are
// `ledger adopt` through the CLI and a guarded `applyChanges` in-process (no CLI
// command calls applyChanges yet). Synthetic temp books only.
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const { OUT_OF_BAND_PENDING, applyChanges } =
  await import("../../src/core/book/writer.js");
const { git, HOST, NOW, snapshot, tempDir } =
  await import("../helpers/book.js");

const repo = fileURLToPath(new URL("../..", import.meta.url));
const BIN = path.join(repo, "dist/cli/index.js");
const CHILD_MS = 60_000;
const TIMEOUT = 30_000;
const LEDGER = ".capdesk/ledger.jsonl";
const NEW_HINT =
  "copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again";
const OLD_HINT_HALVES = [
  "restore .capdesk/ledger.jsonl from git, ",
  "then run capdesk doctor again",
];
const BROKEN_MESSAGE = "the ledger chain is broken at this line";

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  hint?: string;
}

function cli(args: string[]) {
  return spawnSync(process.execPath, [BIN, ...args], {
    encoding: "utf8",
    env: { ...process.env },
    timeout: CHILD_MS,
    killSignal: "SIGKILL",
  });
}

function errorsOf(stdout: string): Problem[] {
  return (JSON.parse(stdout) as { errors: Problem[] }).errors;
}

/**
 * The G3 book: `init` into an empty repository whose pre-commit hook copies the
 * ledger out, stages line 1 with one leading space (other bytes, LF kept), puts
 * the true ledger back on disk and touches a marker outside the book.
 */
function g3Book(): { root: string; marker: string; init: number | null } {
  const root = tempDir();
  const out = tempDir();
  git(root, "init", "-q");
  const file = path.join(root, ".git", "hooks", "pre-commit");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(
    file,
    [
      "#!/bin/sh",
      "set -e",
      `cd '${root}'`,
      `cp -- ${LEDGER} '${out}/ledger.true'`,
      `sed '1s/^/ /' '${out}/ledger.true' > ${LEDGER}`,
      `git add -f -- ${LEDGER}`,
      `cp -- '${out}/ledger.true' ${LEDGER}`,
      `touch '${out}/hook-ran'`,
      "",
    ].join("\n"),
  );
  chmodSync(file, 0o755);
  const r = cli(["init", "--book", root, "--json"]);
  expect(r.signal).toBe(null);
  return { root, marker: path.join(out, "hook-ran"), init: r.status };
}

const brokenAt = (hint: string): Problem => ({
  code: "CHAIN_BROKEN",
  message: BROKEN_MESSAGE,
  file: LEDGER,
  line: 1,
  hint,
});

describe("CAP-107 B1: the new value", () => {
  it("CHAIN_HINT of scan.ts equals the new hint; the new hint is printable ASCII", () => {
    const scan = readFileSync(path.join(repo, "src/core/book/scan.ts"), "utf8");
    const found = [
      ...scan.matchAll(/const CHAIN_HINT =\s*"((?:[^"\\\n]|\\.)*)"/g),
    ];
    expect(found).toHaveLength(1);
    expect(found[0]?.[1]).toBe(NEW_HINT);
    expect(NEW_HINT).toMatch(/^[\x20-\x7e]+$/);
  });

  it(
    "doctor's CHAIN_BROKEN on the G3 book carries the new hint",
    () => {
      const { root } = g3Book();
      const doc = cli(["doctor", "--book", root, "--json"]);
      expect(doc.signal).toBe(null);
      expect(errorsOf(doc.stdout).map((e) => e.hint)).toEqual([NEW_HINT]);
    },
    TIMEOUT,
  );
});

describe("CAP-107 B2: pins that hold unedited", () => {
  it("the new hint names no path but the ledger and does not offer ledger adopt", () => {
    const rest = NEW_HINT.replaceAll(".capdesk/ledger.jsonl", "");
    expect(rest).not.toMatch(/[/\\.]/);
    expect(NEW_HINT).not.toContain("ledger adopt");
  });

  it("the OUT_OF_BAND_PENDING hint is unchanged", () => {
    expect(OUT_OF_BAND_PENDING.hint).toBe(
      "run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again",
    );
  });
});

describe("CAP-107 B3 and B4: the G3 case", () => {
  it(
    "B4: the committing write that met the hook exits 0, and the hook ran",
    () => {
      const { marker, init } = g3Book();
      expect(existsSync(marker)).toBe(true);
      expect(init).toBe(0);
    },
    TIMEOUT,
  );

  it(
    "doctor exits 2 with exactly one CHAIN_BROKEN (line 1) and the new hint",
    () => {
      const { root } = g3Book();
      const doc = cli(["doctor", "--book", root, "--json"]);
      expect(doc.signal).toBe(null);
      expect(doc.status).toBe(2);
      expect(errorsOf(doc.stdout)).toEqual([brokenAt(NEW_HINT)]);
    },
    TIMEOUT,
  );

  it(
    "ledger adopt through the CLI refuses with exit 2 and the new hint, and writes nothing",
    () => {
      const { root } = g3Book();
      writeFileSync(path.join(root, "strategy.md"), "# strategy\n");
      const before = snapshot(root);
      const head = git(root, "rev-parse", "HEAD").trim();
      const r = cli([
        "ledger",
        "adopt",
        "strategy.md",
        "--approval",
        "adopt the owner's edits",
        "--book",
        root,
        "--json",
      ]);
      expect(r.signal).toBe(null);
      expect(r.status).toBe(2);
      expect(errorsOf(r.stdout)).toEqual([brokenAt(NEW_HINT)]);
      expect(git(root, "rev-parse", "HEAD").trim()).toBe(head);
      expect(snapshot(root)).toEqual(before);
    },
    TIMEOUT,
  );

  it(
    "a guarded applyChanges write in-process is refused with the new hint, and writes nothing",
    () => {
      const { root } = g3Book();
      const before = snapshot(root);
      const written = applyChanges(
        root,
        {
          command: "test write",
          profile: "interactive",
          run: null,
          now: NOW,
          pid: process.pid,
          host: HOST,
        },
        () => new Map([["w.txt", new TextEncoder().encode("w\n")]]),
      );
      expect(written.ok).toBe(false);
      expect(written.ok ? [] : written.errors).toEqual([brokenAt(NEW_HINT)]);
      expect(snapshot(root)).toEqual(before);
    },
    TIMEOUT,
  );
});

/** Every file below `dir` (relative to the repo), recursively. */
function filesBelow(dir: string): string[] {
  return readdirSync(path.join(repo, dir), {
    recursive: true,
    withFileTypes: true,
  })
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name));
}

describe("CAP-107 B5: the old hint is gone", () => {
  it("no file under src, test or docs holds the old literal", () => {
    // Built from two halves so this file never matches itself.
    const old = OLD_HINT_HALVES.join("");
    const holding = ["src", "test", "docs"]
      .flatMap(filesBelow)
      .filter((f) => readFileSync(f, "utf8").includes(old));
    expect(holding).toEqual([]);
  });
});

describe("CAP-107 B6: the docs", () => {
  const docs = readFileSync(path.join(repo, "docs/commands.md"), "utf8");
  const lines = docs.split("\n");

  it("the CHAIN_BROKEN line of the doctor hint list holds the new hint verbatim", () => {
    const line = lines.filter((l) => l.startsWith("- `CHAIN_BROKEN` (`file:"));
    expect(line).toHaveLength(1);
    expect(line[0]).toContain(`\`${NEW_HINT}\``);
  });

  it("the Recovery bullet copies the ledger out first and names the compare with git show", () => {
    const bullet = lines.filter((l) =>
      l.startsWith("- **After `CHAIN_BROKEN`"),
    );
    expect(bullet).toHaveLength(1);
    const text = bullet[0] ?? "";
    const copy = text.indexOf("copy");
    const restore = text.indexOf("restore");
    expect(copy).toBeGreaterThan(-1);
    expect(text.slice(copy, restore)).toContain("out of the book");
    expect(restore).toBeGreaterThan(copy);
    expect(text).toContain(`git --no-replace-objects -c core.useReplaceRefs=false show HEAD:${LEDGER}`);
  });
});

describe("CAP-111: the Recovery bullet reads HEAD with replacement refs off; the write paragraph names both GIT_NO_* variables", () => {
  const lines = readFileSync(path.join(repo, "docs/commands.md"), "utf8").split(
    "\n",
  );
  const bulletLines = lines.filter((l) =>
    l.startsWith("- **After `CHAIN_BROKEN`"),
  );
  const writeLines = lines.filter((l) =>
    l.startsWith("A write then goes through the guarded writer"),
  );

  it("T1: the bullet restores and compares with git --no-replace-objects, never a plain git show or checkout", () => {
    expect(bulletLines).toHaveLength(1);
    const text = bulletLines[0] ?? "";
    expect(text).toContain(
      `git --no-replace-objects -c core.useReplaceRefs=false checkout HEAD -- ${LEDGER}`,
    );
    expect(text).toContain(`git --no-replace-objects -c core.useReplaceRefs=false show HEAD:${LEDGER}`);
    expect(text).not.toContain("git show HEAD:");
    expect(text).not.toContain("git checkout HEAD");
  });

  it("T2: the bullet restores from HEAD, not from git", () => {
    expect(bulletLines).toHaveLength(1);
    const text = bulletLines[0] ?? "";
    expect(text).toContain("restore it from HEAD");
    expect(text).not.toContain("restore it from git");
  });

  it("T3: the write paragraph names GIT_NO_LAZY_FETCH=1 and GIT_NO_REPLACE_OBJECTS=1", () => {
    expect(writeLines).toHaveLength(1);
    const text = writeLines[0] ?? "";
    expect(text).toContain("GIT_NO_LAZY_FETCH=1");
    expect(text).toContain("GIT_NO_REPLACE_OBJECTS=1");
  });
});
