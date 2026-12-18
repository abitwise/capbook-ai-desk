// CAP-136 (NFR-13; ADR-0016 rule 2): every file and directory name the core
// creates in a book holds none of < > : " \ | ? * and no control code, and no two
// names in one directory differ only by case. The names come three ways: the tree
// a real `initBook` run writes, the values `src` exports, and a listed copy of the
// few names `src` builds inline (each line names its src line, so a change there
// is kept in step here). A new name that breaks the rule fails by name.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { generateClaudeCode } from "../../../src/core/adapters/claude-code.js";
import type { KitFiles } from "../../../src/core/adapters/kit.js";
import { initBook } from "../../../src/core/book/init.js";
import {
  BREAK_FILE,
  LEDGER_FILE,
  LOCK_FILE,
} from "../../../src/core/book/paths.js";
import { pricesFile } from "../../../src/core/prices/file.js";
import { manifestFile, WORKFLOWS } from "../../../src/core/run/manifest.js";
import { git, HOST, NOW, tempDir } from "../../helpers/book.js";

const root = fileURLToPath(new URL("../../../", import.meta.url));

/** The repository's kit: every tracked file under kit/, by kit-relative path. */
function kitFiles(): KitFiles {
  return new Map(
    git(root, "ls-files", "-z", "--", "kit")
      .split("\0")
      .filter((p) => p !== "")
      .map((p) => [
        p.slice("kit/".length),
        readFileSync(path.join(root, p), "utf8"),
      ]),
  );
}

/** Every name under `dir`, book-relative and POSIX; the root `.git` is left out. */
function treeNames(dir: string, rel = ""): string[] {
  return readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(
    (entry) => {
      const at = rel === "" ? entry.name : `${rel}/${entry.name}`;
      if (at === ".git") return [];
      return entry.isDirectory() ? [at, ...treeNames(dir, at)] : [at];
    },
  );
}

/** The listed copy: names `src` builds inline, with the src line that builds each. */
const LISTED = [
  "strategy.md", // ADR-0006 only: the owner writes it; no src line builds it.
  "policy.yaml", // src/core/policy/commands.ts:241
  "policy/0001-0123456789abcdef.yaml", // src/core/policy/commands.ts:235, VERSION_NAME in src/core/book/versions.ts:50
  "positions/0001-0123456789abcdef.yaml", // src/core/positions/store.ts:124
  "imports/0123456789abcdef.csv", // src/core/positions/import.ts:499
  "runs/0001-status/packs/portfolio-analyst-0123456789abcdef.md", // src/core/run/manifest.ts:41
];

/** The writer's temp name (src/core/book/writer.ts:262) takes a decimal pid; this is the sample. */
const PID_SAMPLE = "4242";

const parentOf = (name: string): string =>
  name.slice(0, name.lastIndexOf("/") + 1);

/** `.<basename>.<pid>.capdesk-tmp` beside `name`, the writer's temp name. */
const tempNameOf = (name: string): string =>
  `${parentOf(name)}.${name.slice(parentOf(name).length)}.${PID_SAMPLE}.capdesk-tmp`;

/** A name and each directory above it. */
function withAncestors(name: string): string[] {
  const parts = name.split("/");
  return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
}

/**
 * The set the test checks: names from a fresh book, from the exported `src`
 * values, from the listed copy and from the generated Claude Code file set,
 * each with its directories, plus the writer's temp name for every one.
 */
function layoutNames(): string[] {
  const book = tempDir();
  const init = initBook({
    book,
    dispatch: undefined,
    profile: "interactive",
    now: NOW,
    pid: process.pid,
    host: HOST,
  });
  if (!init.ok)
    throw new Error(`initBook refused: ${JSON.stringify(init.errors)}`);
  const generated = generateClaudeCode(kitFiles());
  if (!generated.ok) {
    throw new Error(`generateClaudeCode refused: ${JSON.stringify(generated)}`);
  }
  const exported = [
    LEDGER_FILE,
    LOCK_FILE,
    BREAK_FILE,
    pricesFile("2026-01-02"),
    ...WORKFLOWS.flatMap((w) => {
      const id = `0001-${w}`;
      return [`runs/${id}`, manifestFile(id)];
    }),
  ];
  const base = [
    ...treeNames(book),
    ...exported,
    ...LISTED,
    ...generated.files.keys(),
  ].flatMap(withAncestors);
  const names = new Set(base);
  for (const name of base) names.add(tempNameOf(name));
  return [...names].sort();
}

const BAD = new Set(["<", ">", ":", '"', "\\", "|", "?", "*"]);

/** True when a name segment holds one of the eight refused characters or a control code. */
function refused(segment: string): boolean {
  return [...segment].some((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    return BAD.has(ch) || code <= 0x1f || code === 0x7f;
  });
}

describe("layout names are Windows-safe and case-unique (CAP-136, NFR-13, ADR-0016 rule 2)", () => {
  it("names the core's own tree, so an empty set cannot pass", () => {
    expect(layoutNames()).toEqual(
      expect.arrayContaining([
        ".capdesk/config.yaml",
        ".capdesk/ledger.jsonl",
        LOCK_FILE,
        "runs",
        "imports/mappings",
        "policy.yaml",
        ".claude/agents/capdesk-desk-lead.md",
        ".capdesk/kit/roles/desk-lead.md",
      ]),
    );
  });

  it('no name holds one of < > : " \\ | ? * or a control code (U+0000 to U+001F, U+007F)', () => {
    const bad = layoutNames().filter((name) => name.split("/").some(refused));
    expect(bad).toEqual([]);
  });

  it("no two names in one directory differ only by case", () => {
    const names = layoutNames();
    const twins = names.filter((name) =>
      names.some(
        (other) =>
          other !== name &&
          parentOf(other) === parentOf(name) &&
          other.toLowerCase() === name.toLowerCase(),
      ),
    );
    expect(twins).toEqual([]);
  });
});
