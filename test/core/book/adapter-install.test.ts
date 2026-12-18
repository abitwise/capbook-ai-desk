// CAP-041 T6 and T7 through the library, with fixture kits: criterion 9 and the
// ADR-0036 decision 5 cases of the ticket's Test notes. Every refusal asserts the
// book's file hashes, ledger, HEAD and commit count unchanged. Synthetic data only.
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  adapterGenerate,
  readKit,
  type KitRead,
} from "../../../src/core/adapters/command.js";
import { doctor } from "../../../src/core/book/doctor.js";
import { INSTALL_FILE } from "../../../src/core/book/install.js";
import {
  commitCount,
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../../helpers/book.js";
import { failingHook, sha256Hex, testWrite } from "../../helpers/doctor.js";

const KIT_DIR = fileURLToPath(new URL("../../../kit/", import.meta.url));
const BEGIN = "<!-- capdesk:begin adapter -->";
const END = "<!-- capdesk:end adapter -->";

const shipped = readKit(KIT_DIR);
if (!shipped.ok) throw new Error("the shipped kit is not readable");
const KIT = shipped.kit;

/** The shipped kit with `changes` put over it; null leaves a file out. */
function kitWith(changes: Record<string, string | null>): KitRead {
  const kit = new Map(KIT);
  for (const [p, text] of Object.entries(changes)) {
    if (text === null) kit.delete(p);
    else kit.set(p, text);
  }
  return { ok: true, kit };
}

function generate(root: string, kit: KitRead = shipped, version = "1.0.0") {
  const r = adapterGenerate(
    root,
    "2026-11-28",
    {
      command: "adapter generate",
      profile: "interactive",
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    { harness: "claude-code", coreVersion: version, kit: () => kit },
  );
  return r;
}

function generated(kit: KitRead = shipped): string {
  const root = makeBook();
  expect(generate(root, kit).errors).toEqual([]);
  return root;
}

/** Runs a generate that must refuse with nothing changed; returns `code file message`. */
function refused(root: string, kit?: KitRead): string[] {
  const was = snapshot(root);
  const r = generate(root, kit);
  expect(r.ok).toBe(false);
  expect(r.data).toEqual({});
  expect(snapshot(root)).toEqual(was);
  return r.errors.map((e) => `${e.code} ${e.file ?? ""}: ${e.message}`);
}

const put = (root: string, rel: string, text: string) => {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), text);
};
const text = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");
const listed = (root: string) =>
  (
    JSON.parse(text(root, INSTALL_FILE)) as {
      files: { path: string; sha256: string }[];
    }
  ).files;

const BAD_MARKERS =
  "the adapter markers are not one begin line followed by one end line";
const NOT_OURS = "the file is present and was not written by capdesk";
const CHANGED = "the file was changed since capdesk wrote it";

describe("criterion 9: every generated path goes through pathProblems", () => {
  it("a kit holding ../escape.md gives PATH_REFUSED and nothing is written", () => {
    const root = makeBook();
    expect(refused(root, kitWith({ "../escape.md": "x\n" }))).toEqual([
      "PATH_REFUSED .capdesk/kit/../escape.md: path refused: empty, '.' or '..' segment",
    ]);
    expect(existsSync(path.join(root, INSTALL_FILE))).toBe(false);
    expect(existsSync(path.join(root, "AGENTS.md"))).toBe(false);
  });

  it("a symbolic link at a generated path is PATH_REFUSED and its target is untouched", () => {
    const root = makeBook();
    const outside = path.join(tempDir(), "owner.md");
    writeFileSync(outside, "owner\n");
    symlinkSync(outside, path.join(root, "AGENTS.md"));
    expect(refused(root)).toEqual([
      "PATH_REFUSED AGENTS.md: path refused: symbolic link on the path",
    ]);
    expect(readFileSync(outside, "utf8")).toBe("owner\n");
  });
});

describe("listed paths the new file set no longer holds", () => {
  const OLD = ".capdesk/kit/extra.md";
  const withExtra = kitWith({ "extra.md": "extra\n" });

  it("unchanged: removed, and out of the record", () => {
    const root = generated(withExtra);
    expect(listed(root).map((f) => f.path)).toContain(OLD);
    const r = generate(root);
    expect(r.errors).toEqual([]);
    expect(r.data).toEqual({
      harness: "claude-code",
      written: [INSTALL_FILE],
      removed: [OLD],
    });
    expect(existsSync(path.join(root, OLD))).toBe(false);
    expect(listed(root).map((f) => f.path)).not.toContain(OLD);
    expect(doctor(root).errors).toEqual([]);
  });

  it("changed: refused", () => {
    const root = generated(withExtra);
    put(root, OLD, "owner\n");
    expect(refused(root)).toEqual([`ADAPTER_FILE_CONFLICT ${OLD}: ${CHANGED}`]);
  });

  it("absent: dropped from the record", () => {
    const root = generated(withExtra);
    rmSync(path.join(root, OLD));
    expect(generate(root).data).toMatchObject({ removed: [] });
    expect(listed(root).map((f) => f.path)).not.toContain(OLD);
  });
});

describe("a changed kit", () => {
  it("rewrites an unchanged listed file, with one ledger entry and one commit", () => {
    const root = generated();
    const [entries, commits] = [ledger(root).length, commitCount(root)];
    const r = generate(root, kitWith({ "charter.md": "# new\n" }), "1.0.1");
    expect(r.data).toEqual({
      harness: "claude-code",
      written: [INSTALL_FILE, ".capdesk/kit/charter.md"],
      removed: [],
    });
    expect(text(root, ".capdesk/kit/charter.md")).toBe("# new\n");
    expect(ledger(root)).toHaveLength(entries + 1);
    expect(commitCount(root)).toBe(commits + 1);
    expect(doctor(root).errors).toEqual([]);
  });
});

describe("the marker rule", () => {
  it.each(["AGENTS.md", "CLAUDE.md"])("%s: refused marker states", (file) => {
    for (const bad of [
      `${BEGIN}\nx\n`,
      `x\n${END}\n`,
      `${BEGIN}\n${END}\n${BEGIN}\n${END}\n`,
      `${END}\nx\n${BEGIN}\n`,
    ]) {
      const root = makeBook();
      put(root, file, bad);
      expect(refused(root)).toEqual([
        `ADAPTER_FILE_CONFLICT ${file}: ${BAD_MARKERS}`,
      ]);
    }
  });

  const SECTION = `${BEGIN}\n@AGENTS.md\n${END}`;
  it.each([
    ["no marker", "mine\n", `mine\n${SECTION}\n`],
    ["no LF at the end", "mine", `mine\n${SECTION}\n`],
    ["an empty file", "", `${SECTION}\n`],
    [
      "a section between owner text",
      `top\n${BEGIN}\nold\n${END}\nend`,
      `top\n${SECTION}\nend`,
    ],
    [
      "CRLF lines and markers",
      `top\r\n${BEGIN}\r\nold\r\n${END}\r\nend\r\n`,
      `top\r\n${SECTION}\nend\r\n`,
    ],
    ["an end marker at the end of the file", `${BEGIN}\n${END}`, SECTION],
    [
      "a marker inside a line is owner text",
      `see ${BEGIN}\n`,
      `see ${BEGIN}\n${SECTION}\n`,
    ],
  ])("CLAUDE.md with %s, and a second run changes nothing", (_, old, want) => {
    const root = makeBook();
    put(root, "CLAUDE.md", old);
    expect(generate(root).errors).toEqual([]);
    expect(text(root, "CLAUDE.md")).toBe(want);
    const was = snapshot(root);
    expect(generate(root).data).toMatchObject({ written: [], removed: [] });
    expect(snapshot(root)).toEqual(was);
  });

  it("keeps owner bytes that are not UTF-8", () => {
    const root = makeBook();
    const mine = Buffer.from([0x61, 0xff, 0x80, 0x00, 0x0a]);
    writeFileSync(path.join(root, "AGENTS.md"), mine);
    expect(generate(root).errors).toEqual([]);
    const now = readFileSync(path.join(root, "AGENTS.md"));
    expect(now.subarray(0, mine.length).equals(mine)).toBe(true);
  });

  it("owner text added after a generate is kept and its hash recorded again", () => {
    const root = generated();
    for (const file of ["AGENTS.md", "CLAUDE.md"])
      put(root, file, `${text(root, file)}mine\n`);
    expect(doctor(root).errors.length).toBeGreaterThan(0);
    const agents = text(root, "AGENTS.md");
    expect(generate(root).errors).toEqual([]);
    expect(text(root, "AGENTS.md")).toBe(agents);
    expect(text(root, "CLAUDE.md")).toBe(`@AGENTS.md\nmine\n${SECTION}\n`);
    expect(doctor(root).errors).toEqual([]);
  });

  it("a marker file over 65536 bytes is a conflict", () => {
    const root = makeBook();
    put(root, "AGENTS.md", "x".repeat(65537));
    expect(refused(root)).toEqual([
      "ADAPTER_FILE_CONFLICT AGENTS.md: the file is larger than 65536 bytes",
    ]);
  });

  it.each(["AGENTS.md", "CLAUDE.md"])(
    "%s: the result may be 65536 bytes, and not one more",
    (file) => {
      const probe = makeBook();
      put(probe, file, "x\n");
      expect(generate(probe).errors).toEqual([]);
      const section = readFileSync(path.join(probe, file)).length - 2;

      const root = makeBook();
      put(root, file, `${"x".repeat(65536 - section - 1)}\n`);
      expect(generate(root).errors).toEqual([]);
      expect(readFileSync(path.join(root, file))).toHaveLength(65536);
      const was = snapshot(root);
      expect(generate(root).data).toMatchObject({ written: [], removed: [] });
      expect(snapshot(root)).toEqual(was);

      const over = makeBook();
      put(over, file, `${"x".repeat(65536 - section)}\n`);
      expect(refused(over)).toEqual([
        `ADAPTER_FILE_CONFLICT ${file}: the file with the adapter section would be larger than 65536 bytes`,
      ]);
      expect(generate(over).errors[0]?.hint).toBe(
        "move the file out of the book and run the command again",
      );
    },
  );
});

describe("other present paths", () => {
  it("two conflicts, one a directory, are sorted by code unit with no field", () => {
    const root = makeBook();
    put(root, ".claude/settings.json", "{}\n");
    mkdirSync(path.join(root, ".capdesk/kit/charter.md"), { recursive: true });
    expect(refused(root)).toEqual([
      "ADAPTER_FILE_CONFLICT .capdesk/kit/charter.md: the path is not a regular file",
      `ADAPTER_FILE_CONFLICT .claude/settings.json: ${NOT_OURS}`,
    ]);
    for (const e of generate(root).errors) {
      expect(e).not.toHaveProperty("field");
      expect(e.hint).toBe(
        "move the file out of the book and run the command again",
      );
    }
  });

  it("a file that cannot be read names its errno", () => {
    const root = makeBook();
    put(root, "AGENTS.md", "mine\n");
    chmodSync(path.join(root, "AGENTS.md"), 0o000);
    const errors = generate(root).errors;
    chmodSync(path.join(root, "AGENTS.md"), 0o600);
    expect(errors.map((e) => e.message)).toEqual([
      "the file cannot be read (EACCES)",
    ]);
  });
});

describe("the install record is trusted only as the ledger holds it", () => {
  const RECORD = `ADAPTER_FILE_CONFLICT ${INSTALL_FILE}: the install record is not a valid record written by capdesk`;
  function recordRefused(root: string): void {
    expect(refused(root)).toEqual([RECORD]);
    expect(generate(root).errors[0]?.hint).toBe(
      "move the file out of the book, or restore it from git if it was changed, and run the command again",
    );
  }
  /** The record with strategy.md added to the list, with its current hash. */
  function withStrategy(root: string): string {
    const record = JSON.parse(text(root, INSTALL_FILE)) as {
      files: { path: string; sha256: string }[];
    };
    record.files.push({
      path: "strategy.md",
      sha256: sha256Hex(text(root, "strategy.md")),
    });
    record.files.sort((a, b) => (a.path < b.path ? -1 : 1));
    return `${JSON.stringify(record, null, 2)}\n`;
  }

  it("a hand-edited record that still parses is the one conflict; strategy.md stays", () => {
    const root = generated();
    testWrite(root, { "strategy.md": "# mine\n" });
    put(root, INSTALL_FILE, withStrategy(root));
    recordRefused(root);
    expect(text(root, "strategy.md")).toBe("# mine\n");
  });

  it("a ledgered record listing a ledgered path: a conflict on that path", () => {
    const root = generated();
    testWrite(root, { "strategy.md": "# mine\n" });
    put(root, INSTALL_FILE, withStrategy(root));
    recordHandEdit(root, INSTALL_FILE);
    expect(refused(root)).toEqual([
      "ADAPTER_FILE_CONFLICT strategy.md: the path is recorded in the book's ledger",
    ]);
  });

  it("a ledgered record listing a path outside the book: PATH_REFUSED", () => {
    const root = makeBook();
    testWrite(root, {
      [INSTALL_FILE]: JSON.stringify({
        files: [{ path: "../x", sha256: "a".repeat(64) }],
      }),
    });
    expect(refused(root)).toEqual([
      "PATH_REFUSED ../x: path refused: empty, '.' or '..' segment",
    ]);
  });

  it("an unledgered record is refused", () => {
    const root = makeBook();
    put(root, INSTALL_FILE, '{"files":[]}');
    recordRefused(root);
  });

  it("a deleted record lists nothing: each file still there is a conflict, and moving them out is the way on", () => {
    const root = generated();
    const paths = listed(root)
      .map((f) => f.path)
      .filter((p) => p !== "AGENTS.md" && p !== "CLAUDE.md");
    rmSync(path.join(root, INSTALL_FILE));
    expect(refused(root)).toEqual(
      paths.map((p) => `ADAPTER_FILE_CONFLICT ${p}: ${NOT_OURS}`),
    );
    for (const p of paths) rmSync(path.join(root, p));
    const entries = ledger(root).length;
    expect(generate(root).errors).toEqual([]);
    expect(ledger(root)).toHaveLength(entries + 1);
    expect(doctor(root).errors).toEqual([]);
  });

  it("a record the reader refuses is refused even when the ledger holds it; deleting it is the way on", () => {
    const root = makeBook();
    testWrite(root, { [INSTALL_FILE]: '{"files":[],"kit_version":5}' });
    recordRefused(root);
    rmSync(path.join(root, INSTALL_FILE));
    expect(generate(root).errors).toEqual([]);
    expect(doctor(root).errors).toEqual([]);
  });
});

describe("KIT_INVALID", () => {
  const INVALID = {
    code: "KIT_INVALID",
    message: "the kit shipped with capdesk is not valid",
    hint: "reinstall capdesk; nothing was written",
  };

  it("a kit the generator refuses names the file and key, not the reason", () => {
    const root = makeBook();
    const role = KIT.get("roles/bookkeeper.md") ?? "";
    const bad = kitWith({
      "roles/bookkeeper.md": role.replace(/^name: .*$/m, 'name: "other"'),
    });
    const was = snapshot(root);
    const r = generate(root, bad);
    expect(r.errors).toEqual([
      { ...INVALID, file: "kit/roles/bookkeeper.md", field: "name" },
    ]);
    expect(snapshot(root)).toEqual(was);
  });

  it.each([
    ["not UTF-8", (f: string) => writeFileSync(f, Buffer.from([0xff]))],
    ["over 65536 bytes", (f: string) => writeFileSync(f, "x".repeat(65537))],
    ["a symbolic link", (f: string) => symlinkSync("/dev/null", f)],
  ])("a kit file that is %s is refused", (_, make) => {
    const dir = tempDir();
    writeFileSync(path.join(dir, "a.md"), "a\n");
    make(path.join(dir, "bad.md"));
    const root = makeBook();
    const was = snapshot(root);
    expect(generate(root, readKit(dir)).errors).toEqual([
      { ...INVALID, file: "kit/bad.md" },
    ]);
    expect(snapshot(root)).toEqual(was);
  });

  it("a missing or empty kit is refused, so an installed kit is never removed", () => {
    const root = generated();
    const was = snapshot(root);
    for (const dir of [tempDir(), path.join(tempDir(), "gone")]) {
      expect(generate(root, readKit(dir)).errors).toEqual([
        { ...INVALID, file: "kit" },
      ]);
    }
    expect(snapshot(root)).toEqual(was);
  });
});

describe("a failed commit", () => {
  it("is GIT_FAILED with every file installed, so the next run finds nothing to do", () => {
    const root = makeBook();
    failingHook(root);
    expect(generate(root).errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
    for (const f of listed(root))
      expect(sha256Hex(text(root, f.path))).toBe(f.sha256);
    expect(generate(root).data).toMatchObject({ written: [], removed: [] });
  });
});
