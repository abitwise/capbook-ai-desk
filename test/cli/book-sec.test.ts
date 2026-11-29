// Security/NFR acceptance tests for CAP-007 (subtask cap-007-sec2, NFR-14:
// 0 core writes outside the book root). The writer's own fixed paths under
// `.capdesk` must not be followed through a symbolic link: git stores symlinks,
// so a cloned or pulled book can carry one. The tests run through the CLI, so
// they hold wherever the refusal is placed (the book gate or the writer). They
// assert exit 2 (a validation refusal, ADR-0007) and do not pin the code.
import {
  cpSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { fail, succeed } from "../../src/core/result.js";
import { HOST, makeBook, NOW, snapshot, tempDir } from "../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

/** Test-only write command: writes <path> holding --content. */
const testWrite: CommandSpec = {
  name: "test write",
  summary: "Test command that writes 1 file",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: { content: { type: "string" } },
  requiredFlags: ["content"],
  positionals: { min: 1, max: 1 },
  run: (args) => {
    const [p = ""] = args.positionals;
    const bytes = new TextEncoder().encode(String(args.flags.content));
    const result = applyChanges(
      args.book,
      {
        command: "test write",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      () => new Map([[p, bytes]]),
    );
    return result.ok
      ? succeed("test write", args.asOf, { seq: result.entry.seq })
      : fail("test write", args.asOf, result.errors);
  },
  text: () => "written\n",
};

const REGISTRY = [...DEFAULT_COMMANDS, testWrite];

/** Every file under `dir` with its bytes, by relative path. */
function contents(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const entry of readdirSync(dir, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    out[path.relative(dir, file)] = readFileSync(file).toString("base64");
  }
  return out;
}

async function writeA(root: string): Promise<number> {
  const argv = ["test", "write", "a", "--content", "1", "--book", root];
  return (await run([...argv, "--json"], io, REGISTRY)).code;
}

describe("NFR-14: the writer's fixed paths are never followed out of the book", () => {
  it("refuses a book whose .capdesk is a symlink to a directory outside it, writing nothing there", async () => {
    const root = makeBook();
    const outside = tempDir();
    cpSync(path.join(root, ".capdesk"), outside, { recursive: true });
    rmSync(path.join(root, ".capdesk"), { recursive: true });
    symlinkSync(outside, path.join(root, ".capdesk"));
    const before = contents(outside);
    const book = snapshot(root);

    expect(await writeA(root)).toBe(2);
    expect(contents(outside)).toEqual(before); // no ledger line, no lock, no guard
    expect(snapshot(root)).toEqual(book);
  });

  it("refuses a book whose .capdesk/ledger.jsonl is a symlink to a file outside it, leaving that file unchanged", async () => {
    const root = makeBook();
    const outside = tempDir();
    const victim = path.join(outside, "victim.txt");
    writeFileSync(
      victim,
      readFileSync(path.join(root, ".capdesk/ledger.jsonl")),
    );
    rmSync(path.join(root, ".capdesk/ledger.jsonl"));
    symlinkSync(victim, path.join(root, ".capdesk/ledger.jsonl"));
    const before = contents(outside);
    const book = snapshot(root);

    expect(await writeA(root)).toBe(2);
    expect(contents(outside)).toEqual(before);
    expect(snapshot(root)).toEqual(book);
  });
});
