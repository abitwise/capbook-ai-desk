// QE delta break tests for the --approval surrogate refusal through run()
// (CAP-072 M4, Security F-1, cap-072-qe2). Every lone surrogate is built in
// code; approval files are made at runtime from exact bytes.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { fail, succeed } from "../../src/core/result.js";
import { gatedCommand, ungatedCommand } from "../helpers/approval-commands.js";
import {
  git,
  HOST,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../helpers/book.js";

const lone = String.fromCharCode(0xd800);

/** Test-only: a write whose path holds a lone surrogate (built in code). */
const lonePathCommand: CommandSpec = {
  name: "test lonepath",
  summary: "Test command writing a path with a lone surrogate",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => {
    const result = applyChanges(
      args.book,
      {
        command: "test lonepath",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      () =>
        new Map([[`notes/ZQXJ${lone}.md`, new TextEncoder().encode("x\n")]]),
    );
    return result.ok
      ? succeed("test lonepath", args.asOf, { seq: result.entry.seq })
      : fail("test lonepath", args.asOf, result.errors);
  },
  text: () => "written\n",
};

const REGISTRY = [
  ...DEFAULT_COMMANDS,
  gatedCommand,
  ungatedCommand,
  lonePathCommand,
];
const low = String.fromCharCode(0xdc00);
const pair = String.fromCodePoint(0x1f600);
const REPLACEMENT = String.fromCharCode(0xfffd);
const ESCAPE = /\\ud[89a-f][0-9a-f]{2}/i;
const LEDGER = ".capdesk/ledger.jsonl";

const io = (cwd: string): Io => ({
  now: new Date(NOW),
  env: {},
  cwd,
  host: HOST,
  pid: process.pid,
});

function state(root: string) {
  return {
    snapshot: snapshot(root),
    status: git(root, "status", "--porcelain", "-uall"),
    ledger: readFileSync(path.join(root, LEDGER)),
  };
}

async function json(argv: string[], cwd = "/") {
  const r = await run([...argv, "--json"], io(cwd), REGISTRY);
  return {
    code: r.code,
    stdout: r.stdout,
    stderr: r.stderr,
    body: JSON.parse(r.stdout) as {
      ok: boolean;
      data: Record<string, unknown>;
      errors: Record<string, unknown>[];
    },
  };
}

const REFUSAL = {
  code: "APPROVAL_REQUIRED",
  message: "the approval holds an unpaired surrogate",
  field: "approval",
  hint: "pass the owner's instruction with --approval <text> or --approval-file <path>",
};

describe("--approval holding a lone surrogate, --json", () => {
  it.each([
    ["a lone high in text", `ZQXJ ${lone} end`, false],
    ["only a lone low", low, false],
    ["the = form", `ZQXJ${lone}`, true],
    ["a lone high after a pair", `ZQXJ ${pair}${lone}`, false],
  ])(
    "%s: exactly the fixed refusal with the default hint; book, git status and ledger bytes unchanged; next write works",
    async (_, text, equals) => {
      const root = makeBook();
      const before = state(root);
      const entries = readLedger(root);
      const flag = equals ? [`--approval=${text}`] : ["--approval", text];
      const r = await json(["test", "gated", ...flag, "--book", root]);
      expect(r.code).toBe(2);
      expect(r.body.ok).toBe(false);
      expect(r.body.errors).toEqual([REFUSAL]);
      expect(r.stdout).not.toMatch(ESCAPE);
      expect(r.stdout).not.toContain("ZQXJ");
      expect(r.stdout).not.toContain(REPLACEMENT);
      expect(r.stderr).toBe("");
      expect(state(root)).toEqual(before);
      expect(readLedger(root)).toEqual(entries);

      const next = await json([
        "test",
        "gated",
        "--approval",
        "yes",
        "--book",
        root,
      ]);
      expect(next.code).toBe(0);
      expect(next.body.data.seq).toBe((entries.at(-1)?.seq ?? 0) + 1);
    },
  );

  it("refused before the change-set checks: --invalid adds no PATH_REFUSED", async () => {
    const root = makeBook();
    const before = state(root);
    const r = await json([
      "test",
      "gated",
      "--invalid",
      "--approval",
      `x${lone}`,
      "--book",
      root,
    ]);
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([REFUSAL]);
    expect(state(root)).toEqual(before);
  });

  it("an ungated command or a dry run: APPROVAL_NOT_APPLICABLE without the text or an escape", async () => {
    const root = makeBook();
    const before = state(root);
    for (const argv of [
      ["test", "ungated"],
      ["test", "gated", "--dry-run"],
    ]) {
      const r = await json([
        ...argv,
        "--approval",
        `ZQXJ ${lone}`,
        "--book",
        root,
      ]);
      expect(r.code).toBe(2);
      expect(r.body.errors.map((e) => e.code)).toEqual([
        "APPROVAL_NOT_APPLICABLE",
      ]);
      expect(r.stdout).not.toMatch(ESCAPE);
      expect(r.stdout).not.toContain("ZQXJ");
    }
    expect(state(root)).toEqual(before);
  });
});

describe("--approval-file", () => {
  it.each([
    ["a CESU high (ED A0 80)", [0xed, 0xa0, 0x80]],
    ["a CESU low (ED B0 80)", [0xed, 0xb0, 0x80]],
    ["a CESU pair (ED A0 BD ED B8 80)", [0xed, 0xa0, 0xbd, 0xed, 0xb8, 0x80]],
  ])(
    "%s: not valid UTF-8, book unchanged, ledger readable",
    async (_, tail) => {
      const root = makeBook();
      const work = tempDir();
      writeFileSync(
        path.join(work, "a.txt"),
        new Uint8Array([0x5a, 0x51, 0x58, 0x4a, ...tail]),
      );
      const before = state(root);
      const entries = readLedger(root);
      const r = await json(
        ["test", "gated", "--approval-file", "a.txt", "--book", root],
        work,
      );
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual([
        {
          code: "APPROVAL_REQUIRED",
          message: "the approval file is not valid UTF-8",
          file: "a.txt",
          hint: "save the approval file as UTF-8",
        },
      ]);
      expect(r.stdout).not.toContain("ZQXJ");
      expect(state(root)).toEqual(before);
      expect(readLedger(root)).toEqual(entries);
    },
  );
});

describe("well-formed instructions are stored verbatim (traps)", () => {
  it.each([
    ["emoji text", `yes ${pair} buy it ${pair}`],
    ["emoji only", pair],
    ["a literal backslash-u escape text", "yes \\ud800 is fine"],
  ])("--approval %s", async (_, text) => {
    const root = makeBook();
    const r = await json(["test", "gated", "--approval", text, "--book", root]);
    expect(r.code).toBe(0);
    expect(readLedger(root).at(-1)?.approval?.instruction).toBe(text);
    const raw = readFileSync(path.join(root, LEDGER));
    expect(() =>
      new TextDecoder("utf-8", { fatal: true }).decode(raw),
    ).not.toThrow();
    expect(raw.toString("utf8")).not.toMatch(/(?<!\\)\\ud[89a-f][0-9a-f]{2}/i);
  });

  it("--approval-file with an emoji and a trailing LF, kept exactly", async () => {
    const root = makeBook();
    const work = tempDir();
    const text = `yes ${pair}\n`;
    writeFileSync(path.join(work, "a.txt"), text);
    const r = await json(
      ["test", "gated", "--approval-file", "a.txt", "--book", root],
      work,
    );
    expect(r.code).toBe(0);
    expect(readLedger(root).at(-1)?.approval?.instruction).toBe(text);
  });
});

describe("docs/commands.md guarded-writer line: a ledger entry that would not read back", () => {
  it("INTERNAL_ERROR, exit 1, the fixed message without the path; book, git status and ledger bytes unchanged", async () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    const r = await json(["test", "lonepath", "--book", root]);
    expect(r.code).toBe(1);
    expect(r.body.errors).toEqual([
      {
        code: "INTERNAL_ERROR",
        message:
          "writeChangeSet: the ledger entry would not read back; nothing was written",
      },
    ]);
    expect(r.stdout).not.toMatch(ESCAPE);
    expect(r.stdout).not.toContain("ZQXJ");
    expect(r.stderr).not.toContain("ZQXJ");
    expect(state(root)).toEqual(before);
    expect(readLedger(root)).toEqual(entries);
    const next = await json([
      "test",
      "gated",
      "--approval",
      "yes",
      "--book",
      root,
    ]);
    expect(next.code).toBe(0);
  });
});
