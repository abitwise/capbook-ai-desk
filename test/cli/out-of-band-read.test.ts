// CAP-009 C2-T5: the read-side hook (ADR-0011 "Read commands", gf-arch52 Q1).
// Every `opensBook && !mutates && !diagnoses` command runs the step 2a scan in
// the book gate, after NOT_A_BOOK and before the config check: each blocking
// finding is one OUT_OF_BAND_PENDING warning, `<CODE>: <message>`, the finding's
// file, line (only when it has one) and hint, in scan order, no cap. A config
// refusal keeps them with data {}; scan warnings come before the command's own.
// Criteria 10 and 11, the registry iteration and NFR-14. `positions diff`
// (CAP-062) is the one registered read so far; a test read with its own warning
// joins through run()'s registry argument.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { doctor } from "../../src/core/book/doctor.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { succeed } from "../../src/core/result.js";
import { HOST, makeBook, NOW, snapshot } from "../helpers/book.js";
import { bookA, testWrite, type Problem } from "../helpers/doctor.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const MARKER = "ZZMARKER-c09b-read";
const OWN = { code: "NO_CHANGE", message: "the read's own warning" };

/** A test read: answers 42 and adds one warning of its own. */
const testRead: CommandSpec = {
  name: "test read",
  summary: "Test command that reads the book",
  takesAsOf: false,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) =>
    succeed("test read", args.asOf, { figures: 42 }, [
      OWN as Problem & { code: "NO_CHANGE" },
    ]),
  text: () => "read\n",
};

const REGISTRY = [...DEFAULT_COMMANDS, testRead];
const READS = REGISTRY.filter((s) => s.opensBook && !s.mutates && !s.diagnoses);

interface Body {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

async function read(root: string, name = "test read", positionals = 0) {
  const r = await run(
    [
      ...name.split(" "),
      ...Array<string>(positionals).fill("x"),
      "--book",
      root,
      "--json",
    ],
    io,
    REGISTRY,
  );
  return { code: r.code, body: JSON.parse(r.stdout) as Body, raw: r };
}

function editStrategy(root: string, text: string): void {
  testWrite(root, { "strategy.md": "# strategy\n" });
  writeFileSync(path.join(root, "strategy.md"), text);
}

/** doctor's own FILE_MODIFIED message for `file`. */
function modified(root: string, file: string): string {
  const found = doctor(root).errors.find(
    (e) => e.code === "FILE_MODIFIED" && e.file === file,
  );
  if (found === undefined) throw new Error("no FILE_MODIFIED finding");
  return found.message;
}

const OWNER_EDIT_WARNING = {
  code: "OUT_OF_BAND_PENDING",
  message: "OWNER_EDIT: strategy.md was edited outside the core",
  file: "strategy.md",
  hint: "record the edit with capdesk ledger adopt",
};

describe("criterion 10: a config refusal keeps the scan warnings", () => {
  it("an unknown key harness: exit 2, CONFIG_INVALID harness, exactly 1 FILE_MODIFIED warning, data {}, book unchanged", async () => {
    const root = makeBook();
    const file = path.join(root, ".capdesk/config.yaml");
    writeFileSync(
      file,
      stringifyBook({
        schema: 1,
        approval_mode: "chat",
        dispatch: "auto",
        git: { autocommit: true },
        harness: "x",
      }),
    );
    const before = snapshot(root);
    const got = await read(root);
    expect(got.code).toBe(2);
    expect(got.body.errors).toEqual([
      expect.objectContaining({ code: "CONFIG_INVALID", field: "harness" }),
    ]);
    expect(got.body.warnings).toHaveLength(1);
    const [w] = got.body.warnings;
    expect(w?.code).toBe("OUT_OF_BAND_PENDING");
    expect(w?.message.startsWith("FILE_MODIFIED: ")).toBe(true);
    expect(w).toEqual({
      code: "OUT_OF_BAND_PENDING",
      message: `FILE_MODIFIED: ${modified(root, ".capdesk/config.yaml")}`,
      file: ".capdesk/config.yaml",
      hint: "restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt",
    });
    expect(w).not.toHaveProperty("line");
    expect(w).not.toHaveProperty("field");
    expect(got.body.data).toEqual({});
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 11: a read with a pending edit still answers", () => {
  it("strategy.md edited, valid config: exit 0, the answer, exactly 1 scan warning before the read's own", async () => {
    const root = makeBook();
    editStrategy(root, `# edited ${MARKER}\n`);
    const before = snapshot(root);
    const got = await read(root);
    expect(got.code).toBe(0);
    expect(got.body.data).toEqual({ figures: 42 });
    expect(got.body.warnings).toEqual([OWNER_EDIT_WARNING, OWN]);
    expect(snapshot(root)).toEqual(before);
    expect(got.raw.stdout + got.raw.stderr).not.toContain(MARKER);
  });

  it("text mode: the answer on stdout, the warning lines on stderr, no marker", async () => {
    const root = makeBook();
    editStrategy(root, `# edited ${MARKER}\n`);
    const r = await run(["test", "read", "--book", root], io, REGISTRY);
    expect(r.code).toBe(0);
    expect(r.stdout).toBe("read\n");
    expect(r.stderr).toBe(
      "capdesk: OUT_OF_BAND_PENDING: OWNER_EDIT: strategy.md was edited outside the core (file: strategy.md)\n" +
        "  hint: record the edit with capdesk ledger adopt\n" +
        "capdesk: NO_CHANGE: the read's own warning\n",
    );
    expect(r.stderr).not.toContain(MARKER);
  });

  it("a cut ledger tail: the CHAIN_BROKEN warning carries its line", async () => {
    const root = bookA();
    const file = path.join(root, ".capdesk/ledger.jsonl");
    const lines = readFileSync(file, "utf8").split("\n");
    writeFileSync(file, `${lines.slice(0, 2).join("\n")}\n${MARKER}\n`);
    const got = await read(root);
    expect(got.code).toBe(0);
    expect(got.body.warnings[0]).toEqual({
      code: "OUT_OF_BAND_PENDING",
      message: "CHAIN_BROKEN: the ledger chain is broken at this line",
      file: ".capdesk/ledger.jsonl",
      line: 3,
      hint: "copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again",
    });
    expect(got.raw.stdout + got.raw.stderr).not.toContain(MARKER);
  });

  it("scan order, no cap: 3 untracked prices files give 3 warnings in byCodeUnit order", async () => {
    const root = makeBook();
    for (const n of ["b", "a", "C"]) {
      writeFileSync(path.join(root, `prices/${n}.yaml`), "x: 1\n");
    }
    const got = await read(root);
    expect(got.body.warnings.map((w) => [w.message, w.file])).toEqual([
      ["FILE_UNTRACKED: the entry is not in the ledger", "prices/C.yaml"],
      ["FILE_UNTRACKED: the entry is not in the ledger", "prices/a.yaml"],
      ["FILE_UNTRACKED: the entry is not in the ledger", "prices/b.yaml"],
      [OWN.message, undefined],
    ]);
  });

  it("a non-blocking finding (an export in the root) gives no scan warning", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "export.csv"), "a,b\n");
    expect((await read(root)).body.warnings).toEqual([OWN]);
  });
});

describe("the registry: every read command warns", () => {
  it("each opensBook, !mutates, !diagnoses command gives the scan warning; doctor is untouched", async () => {
    expect(READS.map((s) => s.name)).toContain("test read");
    for (const spec of READS) {
      const root = makeBook();
      editStrategy(root, "# edited\n");
      const got = await read(root, spec.name, spec.positionals.min);
      expect({ name: spec.name, first: got.body.warnings[0] }).toEqual({
        name: spec.name,
        first: OWNER_EDIT_WARNING,
      });
    }
    const root = makeBook();
    editStrategy(root, "# edited\n");
    const doc = await read(root, "doctor");
    expect(doc.body.warnings).toEqual([]);
    expect(doc.body.errors.map((e) => e.code)).toEqual(["OWNER_EDIT"]);
  }, 30_000);

  it("a clean book gives no scan warning", async () => {
    for (const spec of READS) {
      const got = await read(makeBook(), spec.name, spec.positionals.min);
      expect(
        got.body.warnings.filter((w) => w.code === "OUT_OF_BAND_PENDING"),
      ).toEqual([]);
    }
  }, 25_000);
});
