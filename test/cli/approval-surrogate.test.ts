// --approval text holding an unpaired surrogate, through run() (CAP-072 M4 (2)
// and (3), Security F-1): a usage refusal, the book byte-identical, the ledger
// readable and the next write working. Every lone surrogate is built in code;
// the approval file is made at runtime from exact bytes.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import { gatedCommand, ungatedCommand } from "../helpers/approval-commands.js";
import { HOST, makeBook, NOW, snapshot, tempDir } from "../helpers/book.js";

const REGISTRY = [...DEFAULT_COMMANDS, gatedCommand, ungatedCommand];
const lone = String.fromCharCode(0xd800);
const REPLACEMENT = String.fromCharCode(0xfffd);
const MESSAGE = "the approval holds an unpaired surrogate";

interface ProblemOut {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}
interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: ProblemOut[];
}

function ioAt(cwd: string): Io {
  return { now: new Date(NOW), env: {}, cwd, host: HOST, pid: process.pid };
}

async function runJson(argv: string[], cwd = "/") {
  const result = await run([...argv, "--json"], ioAt(cwd), REGISTRY);
  return {
    code: result.code,
    body: JSON.parse(result.stdout) as Envelope,
    stdout: result.stdout,
  };
}

const lastSeq = (root: string) => readLedger(root).at(-1)?.seq ?? 0;

describe("C1: --approval with a lone surrogate, --json", () => {
  it("exits 2 with exactly APPROVAL_REQUIRED field approval; the book is unchanged and the next write works", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const entries = readLedger(root);
    const { code, body, stdout } = await runJson([
      "test",
      "gated",
      "--approval",
      `ZQXJ ${lone} end`,
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(body.errors.map((e) => ({ code: e.code, field: e.field }))).toEqual([
      { code: "APPROVAL_REQUIRED", field: "approval" },
    ]);
    const [error] = body.errors;
    expect(error).not.toHaveProperty("file");
    expect(error).not.toHaveProperty("line");
    expect(error?.message).toBe(MESSAGE);
    expect(error?.message).not.toContain("ZQXJ");
    expect(stdout).not.toMatch(/\\ud[89a-f][0-9a-f]{2}/i);
    expect(snapshot(root)).toEqual(before);
    expect(readLedger(root)).toEqual(entries);

    const next = await runJson([
      "test",
      "gated",
      "--approval",
      "yes",
      "--book",
      root,
    ]);
    expect(next.code).toBe(0);
    expect(next.body.data.seq).toBe((entries.at(-1)?.seq ?? 0) + 1);
    expect(readLedger(root).at(-1)?.approval?.instruction).toBe("yes");
  });
});

describe("C2: --approval with a lone surrogate, text mode", () => {
  it("exits 2 with one capdesk: line holding the fixed message and field approval", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const r = await run(
      ["test", "gated", "--approval", `ZQXJ ${lone} end`, "--book", root],
      ioAt("/"),
      REGISTRY,
    );
    expect(r.code).toBe(2);
    const lines = r.stderr.split("\n").filter((l) => l.startsWith("capdesk:"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(MESSAGE);
    expect(lines[0]).toContain("field: approval");
    for (const out of [r.stdout, r.stderr]) {
      expect(out).not.toContain(REPLACEMENT);
      expect(out).not.toContain("ZQXJ");
    }
    expect(snapshot(root)).toEqual(before);
  });
});

describe("C3: an --approval-file holding a CESU-style surrogate", () => {
  it("is refused as not valid UTF-8; the book is unchanged and the next write works", async () => {
    const root = makeBook();
    const work = tempDir();
    const file = path.join(work, "approval.txt");
    writeFileSync(
      file,
      new Uint8Array([0x5a, 0x51, 0x58, 0x4a, 0xed, 0xa0, 0x80]),
    );
    const before = snapshot(root);
    const entries = readLedger(root);
    const argv = [
      "test",
      "gated",
      "--approval-file",
      "approval.txt",
      "--book",
      root,
    ];
    const { code, body } = await runJson(argv, work);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    const [error] = body.errors;
    expect(error?.code).toBe("APPROVAL_REQUIRED");
    expect(error?.file).toBe("approval.txt");
    expect(error?.message).toBe("the approval file is not valid UTF-8");
    expect(error?.hint).toBe("save the approval file as UTF-8");
    expect(snapshot(root)).toEqual(before);
    expect(readLedger(root)).toEqual(entries);

    writeFileSync(file, "yes\n");
    const next = await runJson(argv, work);
    expect(next.code).toBe(0);
    expect(next.body.data.seq).toBe(lastSeq(root));
    expect(lastSeq(root)).toBe((entries.at(-1)?.seq ?? 0) + 1);
  });
});
