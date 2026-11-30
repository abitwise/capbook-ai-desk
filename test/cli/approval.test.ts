// Owner approval records on gated writes, through run() (CAP-012 T8; ADR-0012,
// ADR-0026 gf-arch13 and gf-arch20, ADR-0007 gf-arch20). Every refusal compares
// the book before and after (file hashes, ledger, HEAD; NFR-10) and pins the exact
// errors[] length. Files are made at runtime from exact bytes; no fixtures.
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import { canonicalJson } from "../../src/core/model/canonical.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import {
  GATED_ID,
  gatedCommand,
  ungatedCommand,
} from "../helpers/approval-commands.js";
import {
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../helpers/book.js";

const REGISTRY = [...DEFAULT_COMMANDS, gatedCommand, ungatedCommand];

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
    raw: result,
  };
}

/** A work dir holding `name` with exactly `bytes`. */
function fileIn(dir: string, name: string, bytes: Uint8Array | string): void {
  writeFileSync(path.join(dir, name), bytes);
}

const codes = (body: Envelope) =>
  body.errors.map((e) => ({ code: e.code, field: e.field }));

function expectNoWhere(p: ProblemOut): void {
  expect(p).not.toHaveProperty("file");
  expect(p).not.toHaveProperty("line");
}

describe("criterion 1: a gated apply without an approval", () => {
  it("exits 2 with exactly APPROVAL_REQUIRED and the book is byte-identical", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const { code, body } = await runJson(["test", "gated", "--book", root]);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]?.code).toBe("APPROVAL_REQUIRED");
    expect(body.errors[0]).not.toHaveProperty("field");
    expectNoWhere(body.errors[0] as ProblemOut);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 2: a gated apply with --approval", () => {
  it("records the instruction verbatim, the sorted items and mode chat, under the entry hash", async () => {
    const root = makeBook();
    const instruction = "yes, set that policy";
    const { code, body } = await runJson([
      "test",
      "gated",
      "--approval",
      instruction,
      "--book",
      root,
    ]);
    expect(code).toBe(0);
    expect(body.ok).toBe(true);
    const entries = ledger(root);
    expect(entries).toHaveLength(2);
    const entry = entries[1] ?? {};
    expect(entry.approval).toEqual({
      instruction,
      items: [
        { kind: "instruments", id: GATED_ID },
        { kind: "policy", id: GATED_ID },
      ],
      mode: "chat",
    });
    const { hash, ...rest } = entry;
    expect(hash).toBe(bareSha256(canonicalJson(rest)));
    // The ledger line is canonical JSON with the field inside it.
    const lines = readFileSync(
      path.join(root, ".capdesk/ledger.jsonl"),
      "utf8",
    ).split("\n");
    expect(lines[1]).toBe(canonicalJson(entry));
  });

  it("shows the stored instruction nowhere: not on stdout or stderr, in JSON or text mode (Security R-b)", async () => {
    const root = makeBook();
    const instruction = "ZQXJ owner words";
    const json = await run(
      ["test", "gated", "--approval", instruction, "--book", root, "--json"],
      ioAt("/"),
      REGISTRY,
    );
    const text = await run(
      ["test", "gated", "--approval", instruction, "--book", root],
      ioAt("/"),
      REGISTRY,
    );
    for (const r of [json, text]) {
      expect(r.code).toBe(0);
      expect(r.stdout).not.toContain("ZQXJ");
      expect(r.stderr).not.toContain("ZQXJ");
    }
  });
});

describe("criterion 3: --approval where it does not apply", () => {
  it("on a command that is not gated: APPROVAL_NOT_APPLICABLE, nothing written", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const { code, body } = await runJson([
      "test",
      "ungated",
      "--approval",
      "x",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval" },
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("on a gated command's --dry-run: APPROVAL_NOT_APPLICABLE, nothing written", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const { code, body } = await runJson([
      "test",
      "gated",
      "--dry-run",
      "--approval",
      "x",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval" },
    ]);
    expectNoWhere(body.errors[0] as ProblemOut);
    expect(body.errors[0]?.hint).toBe(
      "run it without the approval; on a dry run, pass the approval on the apply",
    );
    expect(snapshot(root)).toEqual(before);
  });

  it("on init, which is not gated: APPROVAL_NOT_APPLICABLE and no book is made", async () => {
    const dir = tempDir();
    const before = snapshot(dir);
    const { code, body } = await runJson([
      "init",
      "--approval",
      "x",
      "--book",
      dir,
    ]);
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval" },
    ]);
    expect(snapshot(dir)).toEqual(before);
  });
});

describe("criterion 4: approval_mode other than chat", () => {
  function terminalBook(): string {
    const root = makeBook();
    writeFileSync(
      path.join(root, ".capdesk/config.yaml"),
      stringifyBook({
        schema: 1,
        approval_mode: "terminal",
        dispatch: "auto",
        git: { autocommit: true },
      }),
    );
    // CAP-009 class A: the hand edit is recorded, so step 2a passes and the
    // config check under test runs.
    recordHandEdit(root, ".capdesk/config.yaml");
    return root;
  }
  const expected = {
    code: "APPROVAL_MODE_UNSUPPORTED",
    message: expect.any(String) as string,
    file: ".capdesk/config.yaml",
    field: "approval_mode",
    hint: "allowed: chat",
  };

  it("a command that reads the config exits 2 with APPROVAL_MODE_UNSUPPORTED", async () => {
    const root = terminalBook();
    const { code, body } = await runJson(["test", "ungated", "--book", root]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([expected]);
  });

  it("a gated write with an approval exits 2 with APPROVAL_MODE_UNSUPPORTED, book unchanged", async () => {
    const root = terminalBook();
    const before = snapshot(root);
    const { code, body } = await runJson([
      "test",
      "gated",
      "--approval",
      "x",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([expected]);
    expect(snapshot(root)).toEqual(before);
  });

  it("a gated write without an approval: the config check comes first, so only APPROVAL_MODE_UNSUPPORTED", async () => {
    const root = terminalBook();
    const before = snapshot(root);
    const { code, body } = await runJson(["test", "gated", "--book", root]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([expected]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 6: the approval check comes before the change set is validated", () => {
  it("without --approval: exactly APPROVAL_REQUIRED, no validation error; with it: the validation error only", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const first = await runJson(["test", "gated", "--invalid", "--book", root]);
    expect(first.code).toBe(2);
    expect(first.body.errors.map((e) => e.code)).toEqual(["APPROVAL_REQUIRED"]);
    expect(snapshot(root)).toEqual(before);

    const second = await runJson([
      "test",
      "gated",
      "--invalid",
      "--approval",
      "yes",
      "--book",
      root,
    ]);
    expect(second.code).toBe(2);
    const got = second.body.errors.map((e) => e.code);
    expect(got).toContain("PATH_REFUSED");
    expect(got).not.toContain("APPROVAL_REQUIRED");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 7: --approval-file through the shared reader", () => {
  it.each([
    [
      "a file of 1048577 bytes",
      (dir: string) =>
        fileIn(dir, "big.txt", new Uint8Array(1048577).fill(0x61)),
      "big.txt",
      "INPUT_FILE_TOO_LARGE",
    ],
    ["a missing path", () => undefined, "missing.txt", "INPUT_FILE_UNREADABLE"],
    [
      "a folder",
      (dir: string) => mkdirSync(path.join(dir, "folder")),
      "folder",
      "INPUT_FILE_NOT_REGULAR",
    ],
  ])(
    "%s: exactly 1 error, no APPROVAL_REQUIRED, book unchanged",
    async (_, make, given, want) => {
      const root = makeBook();
      const work = tempDir();
      make(work);
      const before = snapshot(root);
      const { code, body } = await runJson(
        ["test", "gated", "--approval-file", given, "--book", root],
        work,
      );
      expect(code).toBe(2);
      expect(body.errors).toHaveLength(1);
      const [error] = body.errors;
      expect(error?.code).toBe(want);
      expect(error?.file).toBe(given);
      expect(error).not.toHaveProperty("line");
      expect(error).not.toHaveProperty("field");
      if (want === "INPUT_FILE_TOO_LARGE")
        expect(error?.hint).toContain("1048576");
      if (want === "INPUT_FILE_UNREADABLE")
        expect(error?.message).toContain("ENOENT");
      expect(snapshot(root)).toEqual(before);
    },
  );

  it("a symlink to a regular approval file records the file's text verbatim", async () => {
    const root = makeBook();
    const work = tempDir();
    const text = "yes, set that policy\nand the instruments\n";
    fileIn(work, "real.txt", text);
    symlinkSync(path.join(work, "real.txt"), path.join(work, "link.txt"));
    const { code } = await runJson(
      ["test", "gated", "--approval-file", "link.txt", "--book", root],
      work,
    );
    expect(code).toBe(0);
    expect(ledger(root).at(-1)?.approval).toEqual({
      instruction: text,
      items: [
        { kind: "instruments", id: GATED_ID },
        { kind: "policy", id: GATED_ID },
      ],
      mode: "chat",
    });
  });
});

describe("criteria 9 to 12 and 17: step 1 approval checks", () => {
  it("criterion 9: not gated, outside any book: APPROVAL_NOT_APPLICABLE and no NOT_A_BOOK", async () => {
    const dir = tempDir();
    const before = snapshot(dir);
    const { code, body } = await runJson([
      "test",
      "ungated",
      "--approval",
      "x",
      "--book",
      dir,
    ]);
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval" },
    ]);
    expectNoWhere(body.errors[0] as ProblemOut);
    expect(snapshot(dir)).toEqual(before);
  });

  it("criterion 10: --dry-run with a missing --approval-file: APPROVAL_NOT_APPLICABLE, no INPUT_FILE_*", async () => {
    const root = makeBook();
    const work = tempDir();
    const before = snapshot(root);
    const { code, body } = await runJson(
      [
        "test",
        "gated",
        "--dry-run",
        "--approval-file",
        "missing.txt",
        "--book",
        root,
      ],
      work,
    );
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval-file" },
    ]);
    expectNoWhere(body.errors[0] as ProblemOut);
    expect(snapshot(root)).toEqual(before);
  });

  it("criterion 10 (FIFO-free variant): a folder on a dry run is never opened either", async () => {
    const root = makeBook();
    const work = tempDir();
    mkdirSync(path.join(work, "folder"));
    const { body } = await runJson(
      [
        "test",
        "gated",
        "--dry-run",
        "--approval-file",
        "folder",
        "--book",
        root,
      ],
      work,
    );
    expect(codes(body)).toEqual([
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval-file" },
    ]);
  });

  it("criterion 11: --as-of then the approval error, in that order", async () => {
    const root = makeBook();
    const { code, body } = await runJson([
      "test",
      "ungated",
      "--as-of",
      "2026-01-01",
      "--approval",
      "x",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "FLAG_NOT_APPLICABLE", field: "as-of" },
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval" },
    ]);
  });

  it("criterion 11 (with --profile): --as-of, then --profile, then the approval error", async () => {
    const root = makeBook();
    const { body } = await runJson([
      "test",
      "ungated",
      "--approval",
      "x",
      "--profile",
      "monitor",
      "--as-of",
      "2026-01-01",
      "--book",
      root,
    ]);
    expect(codes(body)).toEqual([
      { code: "FLAG_NOT_APPLICABLE", field: "as-of" },
      { code: "PROFILE_INVALID", field: "profile" },
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval" },
    ]);
  });

  it('criterion 12: --approval "" is FLAG_VALUE_INVALID only', async () => {
    const root = makeBook();
    const { code, body } = await runJson([
      "test",
      "ungated",
      "--approval",
      "",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "FLAG_VALUE_INVALID", field: "approval" },
    ]);
  });

  it("criterion 17: not gated, both flags: one APPROVAL_NOT_APPLICABLE for the first, no FLAG_NOT_APPLICABLE", async () => {
    const root = makeBook();
    const { code, body } = await runJson([
      "test",
      "ungated",
      "--approval",
      "x",
      "--approval-file",
      "a.txt",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval" },
    ]);
  });

  it("criterion 17 (reversed): the first token's flag names the field", async () => {
    const root = makeBook();
    const { body } = await runJson([
      "test",
      "ungated",
      "--approval-file",
      "a.txt",
      "--approval",
      "x",
      "--book",
      root,
    ]);
    expect(codes(body)).toEqual([
      { code: "APPROVAL_NOT_APPLICABLE", field: "approval-file" },
    ]);
  });
});

describe("criterion 13: an unusable --approval-file", () => {
  it.each([
    ["0 bytes", []],
    ["20 09 0D 0A", [0x20, 0x09, 0x0d, 0x0a]],
    ["EF BB BF", [0xef, 0xbb, 0xbf]],
    ["ZQXJ FF", [0x5a, 0x51, 0x58, 0x4a, 0xff]],
    ["ZQXJ ED A0 80", [0x5a, 0x51, 0x58, 0x4a, 0xed, 0xa0, 0x80]],
  ])(
    "%s: exactly APPROVAL_REQUIRED with file as given, book unchanged",
    async (_, bytes) => {
      const root = makeBook();
      const work = tempDir();
      fileIn(work, "approval.txt", new Uint8Array(bytes));
      const before = snapshot(root);
      const { code, body } = await runJson(
        ["test", "gated", "--approval-file", "approval.txt", "--book", root],
        work,
      );
      expect(code).toBe(2);
      expect(body.errors).toHaveLength(1);
      const [error] = body.errors;
      expect(error?.code).toBe("APPROVAL_REQUIRED");
      expect(error?.file).toBe("approval.txt");
      expect(error).not.toHaveProperty("line");
      expect(error).not.toHaveProperty("field");
      expect(error?.message).not.toContain("ZQXJ");
      expect(snapshot(root)).toEqual(before);
    },
  );
});

describe("criterion 14: a blank --approval", () => {
  it('--approval " ": exactly APPROVAL_REQUIRED with field approval, book unchanged', async () => {
    const root = makeBook();
    const before = snapshot(root);
    const { code, body } = await runJson([
      "test",
      "gated",
      "--approval",
      " ",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "APPROVAL_REQUIRED", field: "approval" },
    ]);
    expectNoWhere(body.errors[0] as ProblemOut);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 15: the instruction is stored verbatim", () => {
  it("two leading spaces and CR LF are kept", async () => {
    const root = makeBook();
    const work = tempDir();
    const text = "  yes, set that policy\r\n";
    fileIn(work, "approval.txt", text);
    const { code } = await runJson(
      ["test", "gated", "--approval-file", "approval.txt", "--book", root],
      work,
    );
    expect(code).toBe(0);
    const approval = ledger(root).at(-1)?.approval as { instruction: string };
    expect(approval.instruction).toBe(text);
  });
});

describe("criterion 16: two approvals on a gated apply", () => {
  it("--approval and a missing --approval-file: FLAG_NOT_APPLICABLE for the second, no file read", async () => {
    const root = makeBook();
    const work = tempDir();
    const before = snapshot(root);
    const { code, body } = await runJson(
      [
        "test",
        "gated",
        "--approval",
        "x",
        "--approval-file",
        "missing.txt",
        "--book",
        root,
      ],
      work,
    );
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "FLAG_NOT_APPLICABLE", field: "approval-file" },
    ]);
    expectNoWhere(body.errors[0] as ProblemOut);
    expect(body.errors[0]?.hint).toBe("pass the approval once");
    expect(snapshot(root)).toEqual(before);
  });

  it("--approval given twice: FLAG_NOT_APPLICABLE for approval, no ledger entry", async () => {
    const root = makeBook();
    const lines = ledger(root).length;
    const { code, body } = await runJson([
      "test",
      "gated",
      "--approval",
      "a",
      "--approval",
      "b",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(codes(body)).toEqual([
      { code: "FLAG_NOT_APPLICABLE", field: "approval" },
    ]);
    expect(ledger(root)).toHaveLength(lines);
  });
});

describe("CAP-065 T4 containment: an LF in the --approval-file path", () => {
  const forged = (dir: string) => `${dir}/a\ncapdesk: OK: forged`;

  it("text mode: exactly 1 capdesk: line (INPUT_FILE_UNREADABLE), no forged line", async () => {
    const root = makeBook();
    const dir = tempDir();
    const before = snapshot(root);
    const r = await run(
      ["test", "gated", "--approval-file", forged(dir), "--book", root],
      ioAt("/"),
      REGISTRY,
    );
    expect(r.code).toBe(2);
    const lines = r.stderr.split("\n");
    const problems = lines.filter((l) => l.startsWith("capdesk:"));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^capdesk: INPUT_FILE_UNREADABLE: /);
    expect(lines.filter((l) => l.startsWith("capdesk: OK: forged"))).toEqual(
      [],
    );
    expect(snapshot(root)).toEqual(before);
  });

  it("--json: 0 capdesk: lines on stderr", async () => {
    const root = makeBook();
    const dir = tempDir();
    const r = await run(
      [
        "test",
        "gated",
        "--approval-file",
        forged(dir),
        "--book",
        root,
        "--json",
      ],
      ioAt("/"),
      REGISTRY,
    );
    expect(r.code).toBe(2);
    expect(
      r.stderr.split("\n").filter((l) => l.startsWith("capdesk:")),
    ).toEqual([]);
    const body = JSON.parse(r.stdout) as Envelope;
    expect(body.errors.map((e) => e.code)).toEqual(["INPUT_FILE_UNREADABLE"]);
    expect(body.errors[0]?.file).toBe(forged(dir));
  });
});

describe("--help lists the approval flags", () => {
  it("names --approval and --approval-file", async () => {
    const r = await run(["--help"], ioAt("/"), REGISTRY);
    expect(r.stdout).toContain("--approval <text>");
    expect(r.stdout).toContain("--approval-file <f>");
  });
});
