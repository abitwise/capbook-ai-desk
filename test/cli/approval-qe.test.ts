// QE break tests for CAP-012 (subtask cap-012-qe): owner approval records on
// gated writes, through run(). Each case tries to break one rule the ticket,
// ADR-0012 and ADR-0026 gf-arch20 state: one error per refusal, 0 bytes changed,
// the instruction stored verbatim in exactly one ledger entry under its hash,
// never shown on stdout or stderr (Security R-b), and the step 1 / step 3 order.
// Files and FIFOs are made at runtime; invisible code points are built with
// String.fromCodePoint, never typed raw.
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import { canonicalJson } from "../../src/core/model/canonical.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { unapprovedEntries } from "../helpers/ledger-replay.js";
import type { LedgerEntry } from "../../src/core/book/ledger.js";
import { gatedCommand, ungatedCommand } from "../helpers/approval-commands.js";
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
  const r = await run([...argv, "--json"], ioAt(cwd), REGISTRY);
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope, raw: r };
}

const codeField = (body: Envelope) =>
  body.errors.map((e) => ({ code: e.code, field: e.field, file: e.file }));

/** Asserts exit 2, exactly the given errors (code, field, file), and 0 bytes changed. */
async function refuses(
  root: string,
  argv: string[],
  expected: { code: string; field?: string; file?: string }[],
  cwd = "/",
): Promise<Envelope> {
  const before = snapshot(root);
  const { code, body } = await runJson(argv, cwd);
  expect(code).toBe(2);
  expect(codeField(body)).toEqual(expected);
  expect(snapshot(root)).toEqual(before);
  return body;
}

const ledgerText = (root: string) =>
  readFileSync(path.join(root, ".capdesk/ledger.jsonl"), "utf8");

describe("QE: --approval-file through the CAP-057 reader on a gated apply", () => {
  it("a FIFO is refused as INPUT_FILE_NOT_REGULAR without blocking, book unchanged", async () => {
    const root = makeBook();
    const dir = tempDir();
    const fifo = path.join(dir, "fifo");
    execFileSync("mkfifo", [fifo]);
    await refuses(
      root,
      ["test", "gated", "--approval-file", fifo, "--book", root],
      [{ code: "INPUT_FILE_NOT_REGULAR", field: undefined, file: fifo }],
    );
  });

  it("/dev/zero is refused as INPUT_FILE_NOT_REGULAR", async () => {
    const root = makeBook();
    await refuses(
      root,
      ["test", "gated", "--approval-file", "/dev/zero", "--book", root],
      [{ code: "INPUT_FILE_NOT_REGULAR", field: undefined, file: "/dev/zero" }],
    );
  });

  it("a path through a regular file is INPUT_FILE_UNREADABLE with ENOTDIR", async () => {
    const root = makeBook();
    const dir = tempDir();
    writeFileSync(path.join(dir, "a"), "yes");
    const given = path.join(dir, "a", "b");
    const body = await refuses(
      root,
      ["test", "gated", "--approval-file", given, "--book", root],
      [{ code: "INPUT_FILE_UNREADABLE", field: undefined, file: given }],
    );
    expect(body.errors[0]?.message).toContain("ENOTDIR");
    expect(body.errors[0]?.message).not.toContain(dir);
  });

  it("a symlink loop is INPUT_FILE_UNREADABLE with ELOOP", async () => {
    const root = makeBook();
    const dir = tempDir();
    const loop = path.join(dir, "loop");
    symlinkSync(loop, loop);
    const body = await refuses(
      root,
      ["test", "gated", "--approval-file", loop, "--book", root],
      [{ code: "INPUT_FILE_UNREADABLE", field: undefined, file: loop }],
    );
    expect(body.errors[0]?.message).toContain("ELOOP");
  });

  it("a dangling symlink is INPUT_FILE_UNREADABLE with ENOENT", async () => {
    const root = makeBook();
    const dir = tempDir();
    const link = path.join(dir, "dangling");
    symlinkSync(path.join(dir, "nowhere"), link);
    const body = await refuses(
      root,
      ["test", "gated", "--approval-file", link, "--book", root],
      [{ code: "INPUT_FILE_UNREADABLE", field: undefined, file: link }],
    );
    expect(body.errors[0]?.message).toContain("ENOENT");
  });

  it("a symlink to a folder is INPUT_FILE_NOT_REGULAR", async () => {
    const root = makeBook();
    const dir = tempDir();
    mkdirSync(path.join(dir, "folder"));
    const link = path.join(dir, "to-folder");
    symlinkSync(path.join(dir, "folder"), link);
    await refuses(
      root,
      ["test", "gated", "--approval-file", link, "--book", root],
      [{ code: "INPUT_FILE_NOT_REGULAR", field: undefined, file: link }],
    );
  });

  it(
    "exactly 1048576 bytes of valid UTF-8 is accepted and stored verbatim",
    { timeout: 30_000 },
    async () => {
      const root = makeBook();
      const dir = tempDir();
      const text = `${"y".repeat(1048576 - 2)}\r\n`;
      writeFileSync(path.join(dir, "big.txt"), text);
      const { code } = await runJson([
        "test",
        "gated",
        "--approval-file",
        path.join(dir, "big.txt"),
        "--book",
        root,
      ]);
      expect(code).toBe(0);
      const entry = ledger(root)[1] as unknown as LedgerEntry;
      expect(entry.approval?.instruction).toBe(text);
      expect(entry.approval?.instruction).toHaveLength(1048576);
    },
  );

  it("a relative --approval-file resolves against the working directory, not --book, and file keeps the argument as given", async () => {
    const root = makeBook();
    const cwd = tempDir();
    writeFileSync(path.join(cwd, "ok.txt"), "approved from cwd");
    writeFileSync(path.join(root, "ok.txt"), "approved from the book");
    const { code } = await runJson(
      ["test", "gated", "--approval-file", "ok.txt", "--book", root],
      cwd,
    );
    expect(code).toBe(0);
    const entry = ledger(root).at(-1) as unknown as LedgerEntry;
    expect(entry.approval?.instruction).toBe("approved from cwd");

    const other = makeBook();
    await refuses(
      other,
      ["test", "gated", "--approval-file", "./missing.txt", "--book", other],
      [
        {
          code: "INPUT_FILE_UNREADABLE",
          field: undefined,
          file: "./missing.txt",
        },
      ],
      cwd,
    );
  });

  it("the inline forms --approval=<text> and --approval-file=<path> are taken like the spaced forms", async () => {
    const root = makeBook();
    const dir = tempDir();
    writeFileSync(path.join(dir, "a.txt"), "inline file");
    expect(
      (
        await runJson([
          "test",
          "gated",
          "--approval=-starts with a dash",
          "--book",
          root,
        ])
      ).code,
    ).toBe(0);
    expect(
      (
        await runJson([
          "test",
          "gated",
          `--approval-file=${path.join(dir, "a.txt")}`,
          "--book",
          root,
        ])
      ).code,
    ).toBe(0);
    const entries = ledger(root) as unknown as LedgerEntry[];
    expect(entries.map((e) => e.approval?.instruction)).toEqual([
      undefined,
      "-starts with a dash",
      "inline file",
    ]);
  });
});

describe("QE: unusable instructions are no approval (ADR-0012 gf-arch20 ruling 2)", () => {
  const bom = String.fromCodePoint(0xfeff);

  it("--approval holding only U+FEFF and the six ASCII blanks is APPROVAL_REQUIRED with field approval", async () => {
    const root = makeBook();
    const blank = `${bom}\t\n\u000b\f\r `;
    const body = await refuses(
      root,
      ["test", "gated", "--approval", blank, "--book", root],
      [{ code: "APPROVAL_REQUIRED", field: "approval", file: undefined }],
    );
    expect(body.errors[0]).not.toHaveProperty("line");
  });

  it("a file of only LF bytes is APPROVAL_REQUIRED with file as given", async () => {
    const root = makeBook();
    const dir = tempDir();
    const given = path.join(dir, "lf.txt");
    writeFileSync(given, "\n\n\n");
    await refuses(
      root,
      ["test", "gated", "--approval-file", given, "--book", root],
      [{ code: "APPROVAL_REQUIRED", field: undefined, file: given }],
    );
  });

  it("a lone UTF-8 continuation byte and an overlong encoding fail the fatal decode", async () => {
    for (const bytes of [
      [0x5a, 0x51, 0x58, 0x4a, 0x80],
      [0x5a, 0x51, 0x58, 0x4a, 0xc0, 0xaf],
      [0x5a, 0x51, 0x58, 0x4a, 0xe2, 0x82],
    ]) {
      const root = makeBook();
      const dir = tempDir();
      const given = path.join(dir, "bad.txt");
      writeFileSync(given, Uint8Array.from(bytes));
      const body = await refuses(
        root,
        ["test", "gated", "--approval-file", given, "--book", root],
        [{ code: "APPROVAL_REQUIRED", field: undefined, file: given }],
      );
      expect(body.errors[0]?.message).not.toContain("ZQXJ");
      expect(body.errors[0]?.hint).toContain("UTF-8");
    }
  });

  it("U+00A0, U+0085 and U+2028 alone count as text, not blank, and are stored verbatim", async () => {
    for (const cp of [0xa0, 0x85, 0x2028]) {
      const root = makeBook();
      const text = String.fromCodePoint(cp);
      const { code } = await runJson([
        "test",
        "gated",
        "--approval",
        text,
        "--book",
        root,
      ]);
      expect(code).toBe(0);
      const entry = ledger(root)[1] as unknown as LedgerEntry;
      expect(entry.approval?.instruction).toBe(text);
    }
  });

  it("a file starting with a UTF-8 BOM keeps U+FEFF in the stored instruction", async () => {
    const root = makeBook();
    const dir = tempDir();
    const given = path.join(dir, "bom.txt");
    writeFileSync(given, Uint8Array.from([0xef, 0xbb, 0xbf, 0x79, 0x65, 0x73]));
    const { code } = await runJson([
      "test",
      "gated",
      "--approval-file",
      given,
      "--book",
      root,
    ]);
    expect(code).toBe(0);
    const entry = ledger(root)[1] as unknown as LedgerEntry;
    expect(entry.approval?.instruction).toBe(`${bom}yes`);
  });

  it("the blank test runs after the decode: a blank prefix with an invalid byte is the UTF-8 fault", async () => {
    const root = makeBook();
    const dir = tempDir();
    const given = path.join(dir, "blank-bad.txt");
    writeFileSync(given, Uint8Array.from([0x20, 0x20, 0xff]));
    const body = await refuses(
      root,
      ["test", "gated", "--approval-file", given, "--book", root],
      [{ code: "APPROVAL_REQUIRED", field: undefined, file: given }],
    );
    expect(body.errors[0]?.hint).toBe("save the approval file as UTF-8");
  });
});

describe("QE: two or more approvals", () => {
  it("three tokens on a gated apply: exactly 1 FLAG_NOT_APPLICABLE naming the second token's flag", async () => {
    const root = makeBook();
    await refuses(
      root,
      [
        "test",
        "gated",
        "--approval",
        "a",
        "--approval-file",
        "/nonexistent/x",
        "--approval",
        "b",
        "--book",
        root,
      ],
      [
        {
          code: "FLAG_NOT_APPLICABLE",
          field: "approval-file",
          file: undefined,
        },
      ],
    );
  });

  it("--approval-file twice on a gated apply: FLAG_NOT_APPLICABLE for approval-file, neither file opened", async () => {
    const root = makeBook();
    const dir = tempDir();
    const fifo = path.join(dir, "fifo");
    execFileSync("mkfifo", [fifo]);
    const body = await refuses(
      root,
      [
        "test",
        "gated",
        "--approval-file",
        fifo,
        "--approval-file",
        fifo,
        "--book",
        root,
      ],
      [
        {
          code: "FLAG_NOT_APPLICABLE",
          field: "approval-file",
          file: undefined,
        },
      ],
    );
    expect(body.errors[0]?.hint).toBe("pass the approval once");
  });

  it("two approvals on a dry run: one APPROVAL_NOT_APPLICABLE naming the first token, no FLAG_NOT_APPLICABLE", async () => {
    const root = makeBook();
    await refuses(
      root,
      [
        "test",
        "gated",
        "--dry-run",
        "--approval-file",
        "/nonexistent/x",
        "--approval",
        "b",
        "--book",
        root,
      ],
      [
        {
          code: "APPROVAL_NOT_APPLICABLE",
          field: "approval-file",
          file: undefined,
        },
      ],
    );
  });

  it("an empty first approval and a second one: stage 2 wins with FLAG_VALUE_INVALID only", async () => {
    const root = makeBook();
    await refuses(
      root,
      ["test", "gated", "--approval", "", "--approval", "b", "--book", root],
      [{ code: "FLAG_VALUE_INVALID", field: "approval", file: undefined }],
    );
  });

  it("an empty --approval-file value is FLAG_VALUE_INVALID, never a read of the working directory", async () => {
    const root = makeBook();
    await refuses(
      root,
      ["test", "gated", "--approval-file", "", "--book", root],
      [{ code: "FLAG_VALUE_INVALID", field: "approval-file", file: undefined }],
      root,
    );
  });
});

describe("QE: approval on a command that is not gated or on a dry run", () => {
  it("a FIFO --approval-file on a dry run is never opened: APPROVAL_NOT_APPLICABLE", async () => {
    const root = makeBook();
    const dir = tempDir();
    const fifo = path.join(dir, "fifo");
    execFileSync("mkfifo", [fifo]);
    await refuses(
      root,
      ["test", "gated", "--dry-run", "--approval-file", fifo, "--book", root],
      [
        {
          code: "APPROVAL_NOT_APPLICABLE",
          field: "approval-file",
          file: undefined,
        },
      ],
    );
  });

  it("--version and the bare help both refuse an approval with APPROVAL_NOT_APPLICABLE", async () => {
    for (const argv of [
      ["--version", "--approval", "x"],
      ["--approval", "x"],
      ["--help", "--approval-file", "x"],
    ]) {
      const { code, body } = await runJson(argv);
      expect(code).toBe(2);
      expect(body.errors.map((e) => e.code)).toEqual([
        "APPROVAL_NOT_APPLICABLE",
      ]);
    }
  });

  it("init with an approval in an empty directory makes no book", async () => {
    const dir = tempDir();
    const before = snapshot(dir);
    const { code, body } = await runJson([
      "init",
      "--book",
      dir,
      "--approval-file",
      "/nonexistent",
    ]);
    expect(code).toBe(2);
    expect(codeField(body)).toEqual([
      {
        code: "APPROVAL_NOT_APPLICABLE",
        field: "approval-file",
        file: undefined,
      },
    ]);
    expect(snapshot(dir)).toEqual(before);
  });

  it("approval tokens after -- are positionals, not approvals", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const r = await run(
      ["test", "gated", "--book", root, "--json", "--", "--approval", "x"],
      ioAt("/"),
      REGISTRY,
    );
    expect(r.code).toBe(2);
    const body = JSON.parse(r.stdout) as Envelope;
    expect(body.errors.map((e) => e.code)).toEqual(["ARGUMENT_UNEXPECTED"]);
    expect(r.stdout).not.toContain("APPROVAL");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("QE: error order with other flags and book checks", () => {
  it("an unknown flag beats the approval check: FLAG_UNKNOWN only", async () => {
    const root = makeBook();
    await refuses(
      root,
      ["test", "ungated", "--approval", "x", "--nope", "--book", root],
      [{ code: "FLAG_UNKNOWN", field: "nope", file: undefined }],
    );
  });

  it("an unexpected argument beats the approval check", async () => {
    const root = makeBook();
    const body = await refuses(
      root,
      ["test", "ungated", "extra", "--approval", "x", "--book", root],
      [{ code: "ARGUMENT_UNEXPECTED", field: undefined, file: undefined }],
    );
    expect(body.errors).toHaveLength(1);
  });

  it("an invalid --profile on a gated apply with one approval: PROFILE_INVALID only", async () => {
    const root = makeBook();
    await refuses(
      root,
      [
        "test",
        "gated",
        "--profile",
        "monitor",
        "--approval",
        "x",
        "--book",
        root,
      ],
      [{ code: "PROFILE_INVALID", field: "profile", file: undefined }],
    );
  });

  it("an invalid --profile and two approvals on a gated apply: PROFILE_INVALID, then FLAG_NOT_APPLICABLE", async () => {
    const root = makeBook();
    await refuses(
      root,
      [
        "test",
        "gated",
        "--approval",
        "a",
        "--profile",
        "monitor",
        "--approval",
        "b",
        "--book",
        root,
      ],
      [
        { code: "PROFILE_INVALID", field: "profile", file: undefined },
        { code: "FLAG_NOT_APPLICABLE", field: "approval", file: undefined },
      ],
    );
  });

  it("--as-of on the gated command, which does not take it, then two approvals: both globals errors in order", async () => {
    const root = makeBook();
    await refuses(
      root,
      [
        "test",
        "gated",
        "--approval",
        "a",
        "--approval",
        "b",
        "--as-of",
        "2026-01-01",
        "--book",
        root,
      ],
      [
        { code: "FLAG_NOT_APPLICABLE", field: "as-of", file: undefined },
        { code: "FLAG_NOT_APPLICABLE", field: "approval", file: undefined },
      ],
    );
  });

  it("a gated apply outside a book with a missing --approval-file: NOT_A_BOOK only, the file never read", async () => {
    const dir = tempDir();
    await refuses(
      dir,
      ["test", "gated", "--approval-file", "/nonexistent/x", "--book", dir],
      [{ code: "NOT_A_BOOK", field: undefined, file: undefined }],
    );
  });

  it("readonly on a gated apply: PROFILE_DENIED, with or without an approval, and no APPROVAL_REQUIRED", async () => {
    const root = makeBook();
    for (const extra of [[], ["--approval-file", "/nonexistent/x"]]) {
      const body = await refuses(
        root,
        ["test", "gated", "--profile", "readonly", ...extra, "--book", root],
        [{ code: "PROFILE_DENIED", field: "profile", file: undefined }],
      );
      expect(body.errors).toHaveLength(1);
    }
  });

  it("a held lock on a gated apply with an unusable approval: BOOK_LOCKED only, exit 1", async () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, ".capdesk/lock"),
      `{"host":"${HOST}","pid":${String(process.pid)}}\n`,
    );
    const before = snapshot(root);
    const { code, body } = await runJson([
      "test",
      "gated",
      "--approval",
      " ",
      "--book",
      root,
    ]);
    expect(code).toBe(1);
    expect(body.errors.map((e) => e.code)).toEqual(["BOOK_LOCKED"]);
    expect(snapshot(root)).toEqual(before);
  });

  it("an invalid config with an unreadable approval file: the config errors only", async () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, ".capdesk/config.yaml"),
      stringifyBook({
        schema: 1,
        approval_mode: "terminal",
        dispatch: "bogus",
        git: { autocommit: true },
      }),
    );
    // CAP-009 class A: the hand edit is recorded, so step 2a passes and the
    // config check under test runs.
    recordHandEdit(root, ".capdesk/config.yaml");
    await refuses(
      root,
      ["test", "gated", "--approval-file", "/nonexistent/x", "--book", root],
      [
        {
          code: "APPROVAL_MODE_UNSUPPORTED",
          field: "approval_mode",
          file: ".capdesk/config.yaml",
        },
        {
          code: "DISPATCH_SETTING_INVALID",
          field: "dispatch",
          file: ".capdesk/config.yaml",
        },
      ],
    );
  });
});

describe("QE: approval_mode gets its own code", () => {
  function bookWith(mode: unknown): string {
    const root = makeBook();
    const config: Record<string, unknown> = {
      schema: 1,
      dispatch: "auto",
      git: { autocommit: true },
    };
    if (mode !== undefined) config.approval_mode = mode;
    writeFileSync(
      path.join(root, ".capdesk/config.yaml"),
      stringifyBook(config),
    );
    return root;
  }

  it("CHAT, a trailing space, a number and null are each APPROVAL_MODE_UNSUPPORTED, and the message never holds the value", async () => {
    for (const mode of ["CHAT", "chat ", 5, null, "ZQXJ"]) {
      const root = bookWith(mode);
      const body = await refuses(
        root,
        ["test", "ungated", "--book", root],
        [
          {
            code: "APPROVAL_MODE_UNSUPPORTED",
            field: "approval_mode",
            file: ".capdesk/config.yaml",
          },
        ],
      );
      expect(body.errors[0]?.hint).toBe("allowed: chat");
      expect(JSON.stringify(body)).not.toContain("ZQXJ");
    }
  });

  it("a missing approval_mode stays CONFIG_INVALID", async () => {
    const root = bookWith(undefined);
    await refuses(
      root,
      ["test", "ungated", "--book", root],
      [
        {
          code: "CONFIG_INVALID",
          field: "approval_mode",
          file: ".capdesk/config.yaml",
        },
      ],
    );
  });
});

describe("QE: the ledger field and its hash", () => {
  it("a gated apply adds exactly one ledger line, the only one carrying approval", async () => {
    const root = makeBook();
    const linesBefore = ledgerText(root)
      .split("\n")
      .filter((l) => l !== "");
    expect(linesBefore).toHaveLength(1);
    expect(linesBefore[0]).not.toContain('"approval"');
    const { code } = await runJson([
      "test",
      "gated",
      "--approval",
      "approve both files",
      "--book",
      root,
    ]);
    expect(code).toBe(0);
    const lines = ledgerText(root)
      .split("\n")
      .filter((l) => l !== "");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(linesBefore[0]);
    expect(lines.filter((l) => l.includes('"approval":'))).toHaveLength(1);
    expect(lines[1]?.split('"approval":')).toHaveLength(2);
  });

  it("two gated applies chain: each entry holds its own approval, prev links and hashes recompute", async () => {
    const root = makeBook();
    for (const words of ["first owner words", "second owner words"]) {
      expect(
        (await runJson(["test", "gated", "--approval", words, "--book", root]))
          .code,
      ).toBe(0);
    }
    const entries = ledger(root) as unknown as LedgerEntry[];
    expect(entries).toHaveLength(3);
    expect(entries.map((e) => e.approval?.instruction)).toEqual([
      undefined,
      "first owner words",
      "second owner words",
    ]);
    for (const [i, entry] of entries.entries()) {
      const { hash, ...rest } = entry;
      expect(hash).toBe(bareSha256(canonicalJson(rest)));
      if (i > 0) expect(entry.prev).toBe(entries[i - 1]?.hash);
    }
    expect(unapprovedEntries(entries)).toEqual([]);
    expect(Object.hasOwn(entries[0] ?? {}, "approval")).toBe(false);
  });

  it("changing the instruction, an item id, an item kind or the mode breaks the stored hash", async () => {
    const root = makeBook();
    await runJson(["test", "gated", "--approval", "abc", "--book", root]);
    const entry = ledger(root)[1] as unknown as LedgerEntry;
    const approval = entry.approval;
    expect(approval).toBeDefined();
    if (approval === undefined) return;
    const { hash, ...rest } = entry;
    const firstItem = approval.items[0];
    expect(firstItem).toBeDefined();
    if (firstItem === undefined) return;
    const variants = [
      { ...approval, instruction: "abd" },
      { ...approval, instruction: "abc " },
      { ...approval, mode: "terminal" },
      {
        ...approval,
        items: [
          { ...firstItem, id: `${firstItem.id}0` },
          ...approval.items.slice(1),
        ],
      },
      {
        ...approval,
        items: [{ ...firstItem, kind: "adopt" }, ...approval.items.slice(1)],
      },
      { ...approval, items: [...approval.items].reverse() },
    ];
    for (const v of variants) {
      expect(bareSha256(canonicalJson({ ...rest, approval: v }))).not.toBe(
        hash,
      );
    }
    const { approval: _dropped, ...withoutApproval } = rest;
    expect(_dropped).toEqual(approval);
    expect(bareSha256(canonicalJson(withoutApproval))).not.toBe(hash);
  });

  it("a refused gated apply leaves the ledger byte-identical, including after an accepted one", async () => {
    const root = makeBook();
    await runJson(["test", "gated", "--approval", "ok", "--book", root]);
    const before = ledgerText(root);
    await refuses(
      root,
      ["test", "gated", "--approval", " ", "--book", root],
      [{ code: "APPROVAL_REQUIRED", field: "approval", file: undefined }],
    );
    const invalid = await runJson([
      "test",
      "gated",
      "--invalid",
      "--approval",
      "ok",
      "--book",
      root,
    ]);
    expect(invalid.code).toBe(2);
    expect(invalid.body.errors.map((e) => e.code)).toContain("PATH_REFUSED");
    expect(ledgerText(root)).toBe(before);
  });
});

describe("QE: determinism", () => {
  it("the same argv on two fresh books gives byte-identical ledgers, files and stdout", async () => {
    const instruction = `  owner ${String.fromCodePoint(0x00e9)} words\r\n`;
    const outs: string[] = [];
    const ledgers: string[] = [];
    const files: Record<string, string>[] = [];
    for (let i = 0; i < 2; i++) {
      const root = makeBook();
      const r = await run(
        ["test", "gated", "--approval", instruction, "--book", root, "--json"],
        ioAt("/"),
        REGISTRY,
      );
      expect(r.code).toBe(0);
      outs.push(r.stdout + r.stderr);
      ledgers.push(ledgerText(root));
      files.push(snapshot(root).files);
    }
    expect(outs[1]).toBe(outs[0]);
    expect(ledgers[1]).toBe(ledgers[0]);
    expect(files[1]).toEqual(files[0]);
  });
});

describe("QE: Security R-b, the stored instruction is never shown", () => {
  const forged = [
    "ZQXJ",
    "\ncapdesk: OK: forged\n",
    String.fromCodePoint(0x1b),
    "[31m",
    String.fromCodePoint(0x202e),
    String.fromCodePoint(0x200b),
    "\t\r\n",
  ].join("");

  it("a hostile instruction lands verbatim in the ledger and nowhere on stdout or stderr, in text and JSON, from both flags", async () => {
    const dir = tempDir();
    writeFileSync(path.join(dir, "hostile.txt"), forged);
    for (const flag of [
      ["--approval", forged],
      ["--approval-file", path.join(dir, "hostile.txt")],
    ]) {
      for (const json of [true, false]) {
        const root = makeBook();
        const r = await run(
          [
            "test",
            "gated",
            ...flag,
            "--book",
            root,
            ...(json ? ["--json"] : []),
          ],
          ioAt("/"),
          REGISTRY,
        );
        expect(r.code).toBe(0);
        for (const out of [r.stdout, r.stderr]) {
          expect(out).not.toContain("ZQXJ");
          expect(out).not.toContain("forged");
          expect(out).not.toContain(String.fromCodePoint(0x1b));
          expect(out).not.toContain(String.fromCodePoint(0x202e));
        }
        const entry = ledger(root)[1] as unknown as LedgerEntry;
        expect(entry.approval?.instruction).toBe(forged);
      }
    }
  });

  it("refusals after the instruction is read never echo it: a later validation error holds no instruction text", async () => {
    for (const json of [true, false]) {
      const root = makeBook();
      const r = await run(
        [
          "test",
          "gated",
          "--invalid",
          "--approval",
          forged,
          "--book",
          root,
          ...(json ? ["--json"] : []),
        ],
        ioAt("/"),
        REGISTRY,
      );
      expect(r.code).toBe(2);
      for (const out of [r.stdout, r.stderr]) {
        expect(out).not.toContain("ZQXJ");
        expect(out).not.toContain("forged");
      }
    }
  });

  it("every step 1 refusal with an approval holds no instruction text, in text and JSON", async () => {
    const root = makeBook();
    const cases = [
      ["test", "ungated", "--approval", forged, "--book", root],
      ["test", "gated", "--dry-run", "--approval", forged, "--book", root],
      [
        "test",
        "gated",
        "--approval",
        forged,
        "--approval",
        forged,
        "--book",
        root,
      ],
      ["test", "gated", "--approval", forged, "--nope", "--book", root],
    ];
    for (const argv of cases) {
      for (const json of [true, false]) {
        const r = await run(
          [...argv, ...(json ? ["--json"] : [])],
          ioAt("/"),
          REGISTRY,
        );
        expect(r.code).toBe(2);
        for (const out of [r.stdout, r.stderr]) {
          expect(out).not.toContain("ZQXJ");
          expect(out).not.toContain("forged");
        }
      }
    }
  });

  it("text mode escapes a control character in the --approval-file name of an APPROVAL_REQUIRED refusal", async () => {
    const root = makeBook();
    const dir = tempDir();
    const name = `empty${String.fromCodePoint(0x1b)}[31m\ncapdesk: OK: forged`;
    writeFileSync(path.join(dir, name), "");
    const before = snapshot(root);
    const r = await run(
      [
        "test",
        "gated",
        "--approval-file",
        path.join(dir, name),
        "--book",
        root,
      ],
      ioAt("/"),
      REGISTRY,
    );
    expect(r.code).toBe(2);
    expect(r.stderr).not.toContain(String.fromCodePoint(0x1b));
    const lines = r.stderr.split("\n");
    expect(lines.filter((l) => l.startsWith("capdesk:"))).toHaveLength(1);
    expect(lines[0]).toMatch(/^capdesk: APPROVAL_REQUIRED: /);
    expect(lines.filter((l) => l.startsWith("capdesk: OK"))).toEqual([]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("QE: unreadable approval file permissions", () => {
  it("a chmod 000 file is INPUT_FILE_UNREADABLE with EACCES for a non-root user, or is read when running as root", async () => {
    const root = makeBook();
    const dir = tempDir();
    const given = path.join(dir, "locked.txt");
    writeFileSync(given, "owner words");
    chmodSync(given, 0o000);
    const before = snapshot(root);
    const { code, body } = await runJson([
      "test",
      "gated",
      "--approval-file",
      given,
      "--book",
      root,
    ]);
    chmodSync(given, 0o600);
    const isRoot = process.getuid?.() === 0;
    if (isRoot) {
      expect(code).toBe(0);
    } else {
      expect(code).toBe(2);
      expect(codeField(body)).toEqual([
        { code: "INPUT_FILE_UNREADABLE", field: undefined, file: given },
      ]);
      expect(body.errors[0]?.message).toContain("EACCES");
      expect(snapshot(root)).toEqual(before);
    }
  });
});
