// CAP-041 QE: `adapter generate` with git.autocommit off (the D-041-1 refusal and a
// success), and a book reached through a symbolic link. Synthetic data only.
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { git, ledger, makeBook, snapshot, tempDir } from "../helpers/book.js";
import { brief, rewriteLine, testWrite } from "../helpers/doctor.js";
import { refused, runJson } from "../helpers/run-book.js";

const GENERATE = ["adapter", "generate", "--harness", "claude-code"];
const CONFIG = ".capdesk/config.yaml";
const LEDGER = ".capdesk/ledger.jsonl";
const text = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");

/** A book with autocommit off, all of it committed; its last entry is an approval. */
async function manualBook(): Promise<string> {
  const root = makeBook();
  testWrite(root, { "strategy.md": "# one\n" });
  const config = text(root, CONFIG);
  const off = config.replace('"autocommit": true', '"autocommit": false');
  expect(off).not.toBe(config);
  testWrite(root, { [CONFIG]: off });
  writeFileSync(path.join(root, "strategy.md"), "# two\n");
  const adopt = ["ledger", "adopt", "strategy.md", "--approval", "adopt it"];
  expect((await runJson(root, ...adopt)).code).toBe(0);
  git(root, "add", "-A");
  git(
    root,
    ...["-c", "user.name=qe", "-c", "user.email=qe@example.invalid"],
    ...["commit", "-q", "-m", "by hand"],
  );
  expect((await runJson(root, "doctor")).body.errors).toEqual([]);
  return root;
}

describe("git.autocommit off", () => {
  it.each<[string, (root: string) => void]>([
    [
      "the approval text changed, its hash recomputed",
      (root) =>
        rewriteLine(root, ledger(root).length, (entry) => ({
          ...entry,
          approval: {
            ...(entry["approval"] as object),
            instruction: "something the owner never said",
          },
        })),
    ],
    [
      "the last entry removed",
      (root) => {
        const lines = text(root, LEDGER).split("\n");
        writeFileSync(
          path.join(root, LEDGER),
          `${lines.slice(0, -2).join("\n")}\n`,
        );
      },
    ],
    [
      "a ledger of 0 bytes",
      (root) => writeFileSync(path.join(root, LEDGER), ""),
    ],
  ])("a broken ledger still refuses it: %s", async (_, damage) => {
    const root = await manualBook();
    damage(root);
    const { body } = await runJson(root, "doctor");
    const found = body.errors.filter((e) => e.code === "CHAIN_BROKEN");
    expect(found).toHaveLength(1);
    const now = await refused(root, ...GENERATE);
    expect(now.errors).toEqual(found);
    expect(now.warnings).toEqual([]);
  });

  it("a success adds one ledger entry and no commit, and doctor is clean", async () => {
    const root = await manualBook();
    const [was, entries] = [snapshot(root), ledger(root).length];
    expect((await runJson(root, ...GENERATE)).code).toBe(0);
    expect(ledger(root)).toHaveLength(entries + 1);
    const { head, commits } = snapshot(root);
    expect({ head, commits }).toEqual({ head: was.head, commits: was.commits });
    expect((await runJson(root, "doctor")).body.errors).toEqual([]);
  });
});

describe("the ancestor warning", () => {
  it("does not name the book's own AGENTS.md and CLAUDE.md", async () => {
    const root = makeBook();
    expect((await runJson(root, ...GENERATE)).code).toBe(0);
    const { code, body } = await runJson(root, ...GENERATE);
    expect(code).toBe(0);
    const own = ["AGENTS.md", "CLAUDE.md"].map((f) => path.join(root, f));
    expect(body.warnings.filter((w) => own.includes(w.file ?? ""))).toEqual([]);
  });
});

describe("a book reached through a symbolic link", () => {
  it("is refused when its real path is inside a governed directory", async () => {
    const parent = tempDir();
    for (const dir of [".grugops", ".git"]) mkdirSync(path.join(parent, dir));
    const root = path.join(parent, "book");
    expect((await runJson(root, "init")).code).toBe(0);
    const link = path.join(tempDir(), "link");
    symlinkSync(root, link);
    const body = await refused(link, ...GENERATE);
    expect(brief(body.errors)).toEqual([`ADAPTER_TARGET_REFUSED ${parent}`]);
  });
});
