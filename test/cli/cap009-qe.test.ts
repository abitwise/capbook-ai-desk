// CAP-009 QE (subtask cap-009-qe): gaps found while breaking `ledger adopt`,
// step 2a and the read hook. Each test names the claim it pins. Synthetic temp
// books only; in-process through run().
import {
  mkdirSync,
  readFileSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import {
  ADOPT_ROWS,
  NOTHING_TO_ADOPT_TEXT,
} from "../../src/core/book/adopt.js";
import { doctor } from "../../src/core/book/doctor.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { fail, succeed } from "../../src/core/result.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import {
  commitCount,
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import { brief, testWrite, type Problem } from "../helpers/doctor.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const CONFIG = ".capdesk/config.yaml";
const APPROVAL = "adopt the owner's edits";

/** The CAP-007 criterion 3 test write: one new file, `w.txt`. */
const writeCommand: CommandSpec = {
  name: "test write",
  summary: "Test command that writes 1 file",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => {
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
      () => new Map([["w.txt", new TextEncoder().encode("w\n")]]),
    );
    return result.ok
      ? succeed(
          "test write",
          args.asOf,
          { seq: result.entry.seq },
          result.warnings,
        )
      : {
          ...fail("test write", args.asOf, result.errors),
          warnings: result.warnings,
        };
  },
  text: () => "written\n",
};
const REGISTRY = [...DEFAULT_COMMANDS, writeCommand];

interface Body {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

async function adopt(root: string, paths: string[], extra: string[] = []) {
  const r = await run(
    [
      "ledger",
      "adopt",
      ...paths,
      "--approval",
      APPROVAL,
      "--book",
      root,
      "--json",
      ...extra,
    ],
    io,
  );
  return { code: r.code, body: JSON.parse(r.stdout) as Body, raw: r };
}

async function write(root: string, json = true) {
  return run(
    ["test", "write", "--book", root, ...(json ? ["--json"] : [])],
    io,
    REGISTRY,
  );
}

function editStrategy(root: string, text: string): void {
  testWrite(root, { "strategy.md": "# strategy\n" });
  writeFileSync(path.join(root, "strategy.md"), text);
}

function config(dispatch: string): string {
  return stringifyBook({
    schema: 1,
    approval_mode: "chat",
    dispatch,
    git: { autocommit: true },
  });
}

describe("QE: adopt records only the adopted paths, never another pending edit", () => {
  it("strategy.md adopted while instruments.yaml is hand-edited, positions/x.yaml untracked and export.csv in the root: the commit holds only the ledger and strategy.md; the other edits stay pending", async () => {
    const root = makeBook();
    editStrategy(root, "# edited by hand\n");
    writeFileSync(path.join(root, "instruments.yaml"), "- id: HAND\n");
    writeFileSync(path.join(root, "positions/x.yaml"), "x: 1\n");
    writeFileSync(path.join(root, "export.csv"), "a,b\n");
    const head = git(root, "rev-parse", "HEAD").trim();
    const got = await adopt(root, ["strategy.md"]);
    expect(got.code).toBe(0);
    expect(got.body.data).toMatchObject({ adopted: ["strategy.md"] });
    expect(ledger(root).at(-1)).toMatchObject({
      command: "ledger adopt",
      files: [{ path: "strategy.md" }],
    });
    // The adopt commit stages exactly the ledger and the adopted path.
    const changed = git(root, "diff", "--name-only", head, "HEAD")
      .split("\n")
      .filter((l) => l !== "")
      .sort();
    expect(changed).toEqual([".capdesk/ledger.jsonl", "strategy.md"]);
    // The other edits are still pending, and still block a write.
    expect(brief(doctor(root).errors)).toEqual([
      "FILE_UNTRACKED export.csv",
      "FILE_MODIFIED instruments.yaml",
      "FILE_UNTRACKED positions/x.yaml",
    ]);
    const w = await write(root);
    expect(w.code).toBe(2);
    const body = JSON.parse(w.stdout) as Body;
    expect(brief(body.errors)).toEqual([
      "FILE_MODIFIED instruments.yaml",
      "FILE_UNTRACKED positions/x.yaml",
    ]);
  });
});

describe("QE: the owner's loop, refused write -> adopt -> write", () => {
  it("a write refused on OWNER_EDIT succeeds after strategy.md is adopted", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    const refused = await write(root);
    expect(refused.code).toBe(2);
    expect((await adopt(root, ["strategy.md"])).code).toBe(0);
    const n = ledger(root).length;
    const again = await write(root);
    expect(again.code).toBe(0);
    expect((JSON.parse(again.stdout) as Body).warnings).toEqual([]);
    expect(ledger(root)).toHaveLength(n + 1);
  });

  it("a write refused on the config hand edit succeeds after the corrected config is adopted, and uses it", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, CONFIG), config("role-load"));
    expect((await write(root)).code).toBe(2);
    expect((await adopt(root, [CONFIG])).code).toBe(0);
    expect((await write(root)).code).toBe(0);
    expect(doctor(root).errors).toEqual([]);
  });
});

describe("QE: adopt's order, beyond criterion 20", () => {
  it("a broken chain and an invalid config: exactly CHAIN_BROKEN (the scan before the config check)", async () => {
    const root = makeBook();
    testWrite(root, { "a.txt": "a\n" });
    testWrite(root, { "b.txt": "b\n" });
    const file = path.join(root, ".capdesk/ledger.jsonl");
    const lines = readFileSync(file, "utf8").split("\n");
    writeFileSync(file, [...lines.slice(0, 2), ...lines.slice(3)].join("\n"));
    writeFileSync(path.join(root, CONFIG), config("always"));
    const before = snapshot(root);
    const got = await adopt(root, [CONFIG]);
    expect(got.code).toBe(2);
    expect(brief(got.body.errors)).toEqual([
      "CHAIN_BROKEN .capdesk/ledger.jsonl:3",
    ]);
    expect(got.body.warnings).toEqual([]);
    expect(snapshot(root)).toEqual(before);
  });

  it("--as-of is FLAG_NOT_APPLICABLE before the book is opened", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    const before = snapshot(root);
    const got = await adopt(root, ["strategy.md"], ["--as-of", "2026-11-28"]);
    expect(got.code).toBe(2);
    expect(got.body.errors.map((e) => e.code)).toEqual(["FLAG_NOT_APPLICABLE"]);
    expect(snapshot(root)).toEqual(before);
  });

  it("a held lock: BOOK_LOCKED, exit 1, nothing adopted", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    writeFileSync(
      path.join(root, ".capdesk/lock"),
      `{"host":"${HOST}","pid":${String(process.ppid)}}\n`,
    );
    const before = snapshot(root);
    const got = await adopt(root, ["strategy.md"]);
    expect(got.code).toBe(1);
    expect(got.body.errors.map((e) => e.code)).toEqual(["BOOK_LOCKED"]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("QE: the config is never followed through a link", () => {
  it("the config swapped for a symlink to a valid outside config: adopting it is refused at the config check, the outside file untouched", async () => {
    const root = makeBook();
    const outside = path.join(tempDir(), "config.yaml");
    writeFileSync(outside, config("role-load"));
    unlinkSync(path.join(root, CONFIG));
    symlinkSync(outside, path.join(root, CONFIG));
    const before = snapshot(root);
    const got = await adopt(root, [CONFIG]);
    expect(got.code).toBe(2);
    expect(got.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["CONFIG_INVALID", CONFIG],
    ]);
    expect(ledger(root).some((e) => e.command === "ledger adopt")).toBe(false);
    expect(snapshot(root)).toEqual(before);
    expect(readFileSync(outside, "utf8")).toBe(config("role-load"));
  });
});

describe("QE: refusal text holds no book root and no raw control character", () => {
  it("an absolute path and a path holding ESC and LF: NOTHING_TO_ADOPT with the fixed text; the text-mode stderr escapes them", async () => {
    const root = makeBook();
    const odd = "a\u001b[31mb\nc";
    const abs = path.join(root, "strategy.md");
    const before = snapshot(root);
    const got = await adopt(root, [abs, odd]);
    expect(got.code).toBe(2);
    for (const e of got.body.errors) {
      expect(e.code).toBe("NOTHING_TO_ADOPT");
      expect(e.message).toBe(
        "there is no pending change at this path to adopt",
      );
      expect(e.hint).toBe("run capdesk doctor to list the pending changes");
    }
    expect(got.body.errors.map((e) => e.file).sort()).toEqual(
      [abs, odd].sort(),
    );
    const text = await run(
      ["ledger", "adopt", odd, "--approval", APPROVAL, "--book", root],
      io,
    );
    expect(text.code).toBe(2);
    expect(text.stderr).not.toContain("\u001b");
    expect(text.stderr).toContain("(file: a\\x1b[31mb\\x0ac)");
    expect(text.stderr.split("\n")).toHaveLength(3);
    expect(snapshot(root)).toEqual(before);
  });

  it("a write refused at step 2a: no message, hint or line of output holds the book root, text or --json", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    mkdirSync(path.join(root, "reports"), { recursive: true });
    writeFileSync(path.join(root, "reports/r.md"), "# r\n");
    unlinkSync(path.join(root, "unknowns.yaml"));
    for (const json of [true, false]) {
      const r = await write(root, json);
      expect(r.code).toBe(2);
      expect(r.stdout + r.stderr).not.toContain(root);
    }
    const read = await run(["positions", "diff", "--book", root, "--json"], io);
    expect(read.stdout + read.stderr).not.toContain(root);
    expect(
      (JSON.parse(read.stdout) as Body).warnings.map((w) => w.code),
    ).toContain("OUT_OF_BAND_PENDING");
  });
});

describe("QE: adopt counts one entry and one commit for many paths", () => {
  it("strategy.md and the config adopted together: 1 entry, 1 commit, 2 items", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    writeFileSync(path.join(root, CONFIG), config("role-load"));
    const n = ledger(root).length;
    const commits = commitCount(root);
    const got = await adopt(root, ["strategy.md", CONFIG, "strategy.md"]);
    expect(got.code).toBe(0);
    expect(got.body.data).toEqual({
      seq: n + 1,
      adopted: [CONFIG, "strategy.md"],
    });
    expect(ledger(root)).toHaveLength(n + 1);
    expect(commitCount(root)).toBe(commits + 1);
  });
});

describe("QE: docs/commands.md carries the adopt rows as the code gives them", () => {
  it("each of the 12 NOT_ADOPTABLE rows and NOTHING_TO_ADOPT, message and hint, appears in the ledger adopt table", () => {
    const docs = readFileSync(
      path.resolve(import.meta.dirname, "../../docs/commands.md"),
      "utf8",
    );
    const start = docs.indexOf("### `ledger adopt <path>...`");
    const end = docs.indexOf("\n### ", start + 1);
    expect(start).toBeGreaterThan(-1);
    const section = docs.slice(start, end === -1 ? undefined : end);
    const rows = Object.values(ADOPT_ROWS);
    expect(rows).toHaveLength(12);
    for (const row of [NOTHING_TO_ADOPT_TEXT, ...rows]) {
      const line = section
        .split("\n")
        .find((l) => l.includes(`| \`${row.message}\``));
      expect(line, row.message).toBeDefined();
      expect(line).toContain(`| \`${row.hint}\``);
    }
  });
});
