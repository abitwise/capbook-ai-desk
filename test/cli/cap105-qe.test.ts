// QE CAP-105 (ADR-0011 gf-arch67 H1 and G2): the two hints on every path that
// carries a scan finding, not only doctor. Step 2a's errors[] (the guarded test
// write) and the read warnings (positions diff) carry T7 at strategy.md; the
// config hint G2 holds on step 2a, adopt and a read, and its fix-then-adopt loop
// closes for a field fault and a mode-000 config too. strategy.md that is not a
// regular file in further shapes (a dangling link, a link to a directory, a
// mode-000 directory, an unedited mode-000 file) gets T7, and the loop that
// keeps the edit closes from a symlink. Near-miss paths keep T4 (class-shape
// paths are left out: CAP-086 and CAP-089 move them). The old config text is
// gone. NFR-14: the hint never carries a link target or a file byte. In-process
// through run(); synthetic temp books made by init. Mode 000 needs a non-root
// run.
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import { modifiedHint } from "../../src/core/book/scan.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { ledger, makeBook, snapshot, tempDir } from "../helpers/book.js";
import {
  adoptRun,
  doctorRun,
  guardedWrite,
  io,
  OWNER_EDIT_HINT,
  T3,
  T4,
  T6,
  T7,
} from "../helpers/cap097.js";
import { testWrite, type Problem } from "../helpers/doctor.js";

const CONFIG = ".capdesk/config.yaml";
const DIFFERS = "the file differs from its ledger entry";
const NOT_REGULAR = "the ledgered path is not a regular file";
const EACCES = "the ledgered file cannot be read (EACCES)";
const MARKER = "ZZQE105MARKER";
const EDIT = `# strategy, edited by the owner ${MARKER}\n`;
const PENDING = {
  code: "OUT_OF_BAND_PENDING",
  message: "nothing was written: changes made outside capdesk are pending",
  hint: T6,
};
/** A valid config that differs from the one init ledgered. */
const VALID_OTHER = stringifyBook({
  schema: 1,
  approval_mode: "chat",
  dispatch: "role-load",
  git: { autocommit: true },
});

/** Entries whose mode a test changed; restored after each test. */
const locked: string[] = [];
afterEach(() => {
  for (const f of locked.splice(0)) chmodSync(f, 0o700);
});

function lock(file: string): void {
  chmodSync(file, 0o000);
  locked.push(file);
}

/** A book with a ledgered strategy.md that holds an unrecorded owner edit. */
function editedStrategy(): { root: string; file: string } {
  const root = makeBook();
  testWrite(root, { "strategy.md": "# strategy\n" });
  const file = path.join(root, "strategy.md");
  writeFileSync(file, EDIT);
  return { root, file };
}

/** `positions diff --json` (the one registered read), in process. */
async function readRun(root: string) {
  const r = await run(["positions", "diff", "--book", root, "--json"], io);
  return {
    code: r.code,
    body: JSON.parse(r.stdout) as { errors: Problem[]; warnings: Problem[] },
  };
}

describe("H1 on step 2a: a guarded write refuses with T7 at strategy.md", () => {
  it("mode 000 with an unrecorded edit: exit 2, errors[] exactly the T7 finding, the T6 warning, the book unchanged", async () => {
    const { root, file } = editedStrategy();
    const before = snapshot(root);
    lock(file);
    const got = await guardedWrite(root);
    expect(got.code).toBe(2);
    expect(got.body.data).toEqual({});
    expect(got.body.errors).toEqual([
      { code: "FILE_MODIFIED", message: EACCES, file: "strategy.md", hint: T7 },
    ]);
    expect(got.body.warnings.at(-1)).toEqual(PENDING);
    chmodSync(file, 0o600);
    expect(snapshot(root)).toEqual(before);
  });

  it.each(["symlink", "directory"])(
    "a %s: errors[] exactly the T7 finding, as doctor gives it",
    async (shape) => {
      const root = makeBook();
      testWrite(root, { "strategy.md": "# strategy\n" });
      const file = path.join(root, "strategy.md");
      unlinkSync(file);
      if (shape === "symlink") {
        const outside = path.join(tempDir(), "strategy.md");
        writeFileSync(outside, EDIT);
        symlinkSync(outside, file);
      } else {
        mkdirSync(file);
      }
      const got = await guardedWrite(root);
      expect(got.code).toBe(2);
      expect(got.body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: NOT_REGULAR,
          file: "strategy.md",
          hint: T7,
        },
      ]);
      expect(got.body.errors).toEqual((await doctorRun(root)).body.errors);
    },
  );
});

describe("H1 on the read warnings: positions diff carries T7 at strategy.md", () => {
  it("mode 000 with an unrecorded edit: one OUT_OF_BAND_PENDING warning with T7", async () => {
    const { root, file } = editedStrategy();
    lock(file);
    const got = await readRun(root);
    expect(
      got.body.warnings.filter((w) => w.code === "OUT_OF_BAND_PENDING"),
    ).toEqual([
      {
        code: "OUT_OF_BAND_PENDING",
        message: `FILE_MODIFIED: ${EACCES}`,
        file: "strategy.md",
        hint: T7,
      },
    ]);
  });
});

describe("H1: further shapes of a strategy.md that cannot be hashed", () => {
  it.each([
    ["a dangling symlink", NOT_REGULAR],
    ["a symlink to a directory", NOT_REGULAR],
    ["a mode-000 directory (it cannot be listed)", EACCES],
  ])("%s: T7", async (shape, message) => {
    const root = makeBook();
    testWrite(root, { "strategy.md": "# strategy\n" });
    const file = path.join(root, "strategy.md");
    unlinkSync(file);
    if (shape.startsWith("a dangling")) {
      symlinkSync(path.join(tempDir(), "gone"), file);
    } else if (shape.startsWith("a symlink")) {
      symlinkSync(tempDir(), file);
    } else {
      mkdirSync(file);
      lock(file);
    }
    const r = await doctorRun(root);
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([
      { code: "FILE_MODIFIED", message, file: "strategy.md", hint: T7 },
    ]);
  });

  it("mode 000 with no edit: T7 by path; made readable, doctor is clean", async () => {
    const root = makeBook();
    testWrite(root, { "strategy.md": "# strategy\n" });
    const file = path.join(root, "strategy.md");
    lock(file);
    expect((await doctorRun(root)).body.errors).toEqual([
      { code: "FILE_MODIFIED", message: EACCES, file: "strategy.md", hint: T7 },
    ]);
    chmodSync(file, 0o600);
    const clean = await doctorRun(root);
    expect(clean.code).toBe(0);
    expect(clean.body.errors).toEqual([]);
  });

  it("the loop from a symlink: the edit made a regular file is OWNER_EDIT, adopt records it, doctor is clean", async () => {
    const root = makeBook();
    testWrite(root, { "strategy.md": "# strategy\n" });
    const file = path.join(root, "strategy.md");
    const outside = path.join(tempDir(), `strategy-${MARKER}.md`);
    writeFileSync(outside, EDIT);
    unlinkSync(file);
    symlinkSync(outside, file);
    expect((await doctorRun(root)).body.errors[0]?.hint).toBe(T7);
    unlinkSync(file);
    writeFileSync(file, EDIT);
    expect((await doctorRun(root)).body.errors).toEqual([
      {
        code: "OWNER_EDIT",
        message: "strategy.md was edited outside the core",
        file: "strategy.md",
        hint: OWNER_EDIT_HINT,
      },
    ]);
    const adopted = await adoptRun(root, ["strategy.md"]);
    expect(adopted.code).toBe(0);
    expect(ledger(root).at(-1)).toMatchObject({
      files: [{ path: "strategy.md", sha256: bareSha256(Buffer.from(EDIT)) }],
    });
    const clean = await doctorRun(root);
    expect(clean.code).toBe(0);
    expect(clean.body.errors).toEqual([]);
  });
});

describe("NFR-14: the H1 hint carries no link target and no file byte", () => {
  it("doctor JSON and text name no marker from the target path or the edited bytes; text shows T7 once", async () => {
    const root = makeBook();
    testWrite(root, { "strategy.md": "# strategy\n" });
    const outside = path.join(tempDir(), `strategy-${MARKER}.md`);
    writeFileSync(outside, EDIT);
    unlinkSync(path.join(root, "strategy.md"));
    symlinkSync(outside, path.join(root, "strategy.md"));
    const json = await doctorRun(root);
    expect(json.stdout).not.toContain(MARKER);
    const text = await run(["doctor", "--book", root], io);
    expect(text.code).toBe(2);
    expect(text.stdout + text.stderr).not.toContain(MARKER);
    const shown = (text.stdout + text.stderr)
      .split("\n")
      .filter((l) => l.includes(T7));
    expect(shown).toHaveLength(1);
  });
});

describe("near-miss paths keep T4 (H1 and G2 are chosen by the exact path)", () => {
  it.each([
    "STRATEGY.md",
    "Strategy.md",
    "strategy.md.bak",
    "strategy.MD",
    "docs/strategy.md",
    "policy/strategy.md",
    "imports/mappings/strategy.md",
    ".capdesk/strategy.md",
    "config.yaml",
    ".capdesk/config.yml",
    ".capdesk/Config.yaml",
    ".capdesk/config.yaml.bak",
    ".capdesk/sub/config.yaml",
    "imports/config.yaml",
  ])("modifiedHint(%s) is T4", (file) => {
    expect(modifiedHint(file)).toBe(T4);
  });
});

describe("G2 replaced the CAP-097 config text", () => {
  it.each(["src/core/book/scan.ts", "docs/commands.md"])(
    "%s no longer holds the old config hint",
    (rel) => {
      const text = readFileSync(
        path.join(import.meta.dirname, "../..", rel),
        "utf8",
      );
      expect(text).not.toContain(
        "restore it from git, or record it with capdesk ledger adopt",
      );
    },
  );
});

describe("G2 on step 2a, adopt and a read: an invalid config", () => {
  it("step 2a lists FILE_MODIFIED with G2 alone (its scan runs before the config check); adopt and a read list CONFIG_INVALID with the file", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, CONFIG), "schema: 1\napproval_mode: [\n");
    const write = await guardedWrite(root);
    expect(write.code).toBe(2);
    expect(write.body.errors).toEqual([
      { code: "FILE_MODIFIED", message: DIFFERS, file: CONFIG, hint: T3 },
    ]);
    expect(write.body.warnings.at(-1)).toEqual(PENDING);
    const adopt = await adoptRun(root, [CONFIG]);
    expect(adopt.code).toBe(2);
    expect(adopt.body.errors).toEqual([
      expect.objectContaining({
        code: "CONFIG_INVALID",
        file: CONFIG,
        line: 3,
      }),
    ]);
    const read = await readRun(root);
    expect(read.code).toBe(2);
    expect(read.body.errors).toEqual([
      expect.objectContaining({
        code: "CONFIG_INVALID",
        file: CONFIG,
        line: 3,
      }),
    ]);
    expect(
      read.body.warnings.filter((w) => w.code === "OUT_OF_BAND_PENDING"),
    ).toEqual([
      {
        code: "OUT_OF_BAND_PENDING",
        message: `FILE_MODIFIED: ${DIFFERS}`,
        file: CONFIG,
        hint: T3,
      },
    ]);
  });
});

describe("G2: the fix-then-adopt loop for other config faults", () => {
  it("an unsupported approval_mode: doctor and adopt list the fault with the file; fixed, adopt exits 0 and doctor is clean", async () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, CONFIG),
      stringifyBook({
        schema: 1,
        approval_mode: "cli",
        dispatch: "role-load",
        git: { autocommit: true },
      }),
    );
    const fault = {
      code: "APPROVAL_MODE_UNSUPPORTED",
      message: "approval_mode is not a supported value",
      file: CONFIG,
      field: "approval_mode",
      hint: "allowed: chat",
    };
    const doc = await doctorRun(root);
    expect(doc.code).toBe(2);
    expect(doc.body.errors).toEqual(
      expect.arrayContaining([
        fault,
        { code: "FILE_MODIFIED", message: DIFFERS, file: CONFIG, hint: T3 },
      ]),
    );
    expect(doc.body.errors).toHaveLength(2);
    const refused = await adoptRun(root, [CONFIG]);
    expect(refused.code).toBe(2);
    expect(refused.body.errors).toEqual([fault]);
    writeFileSync(path.join(root, CONFIG), VALID_OTHER);
    expect((await adoptRun(root, [CONFIG])).code).toBe(0);
    const clean = await doctorRun(root);
    expect(clean.code).toBe(0);
    expect(clean.body.errors).toEqual([]);
  });

  it("an edited config at mode 000: G2 beside CONFIG_INVALID; made readable, G2 alone, adopt exits 0, doctor is clean", async () => {
    const root = makeBook();
    const file = path.join(root, CONFIG);
    writeFileSync(file, VALID_OTHER);
    lock(file);
    const doc = await doctorRun(root);
    expect(doc.code).toBe(2);
    expect(doc.body.errors.filter((e) => e.code === "FILE_MODIFIED")).toEqual([
      { code: "FILE_MODIFIED", message: EACCES, file: CONFIG, hint: T3 },
    ]);
    expect(doc.body.errors.filter((e) => e.code === "CONFIG_INVALID")).toEqual([
      expect.objectContaining({ file: CONFIG }),
    ]);
    chmodSync(file, 0o600);
    expect((await doctorRun(root)).body.errors).toEqual([
      { code: "FILE_MODIFIED", message: DIFFERS, file: CONFIG, hint: T3 },
    ]);
    expect((await adoptRun(root, [CONFIG])).code).toBe(0);
    const clean = await doctorRun(root);
    expect(clean.code).toBe(0);
    expect(clean.body.errors).toEqual([]);
  });

  it("a config replaced by a symlink: G2 beside CONFIG_INVALID; replaced by a regular valid file, adopt exits 0", async () => {
    const root = makeBook();
    const file = path.join(root, CONFIG);
    const outside = path.join(tempDir(), "config.yaml");
    writeFileSync(outside, VALID_OTHER);
    rmSync(file);
    symlinkSync(outside, file);
    const doc = await doctorRun(root);
    expect(doc.body.errors.filter((e) => e.code === "FILE_MODIFIED")).toEqual([
      { code: "FILE_MODIFIED", message: NOT_REGULAR, file: CONFIG, hint: T3 },
    ]);
    expect(doc.body.errors.filter((e) => e.code === "CONFIG_INVALID")).toEqual([
      expect.objectContaining({ file: CONFIG }),
    ]);
    rmSync(file);
    writeFileSync(file, VALID_OTHER);
    expect((await adoptRun(root, [CONFIG])).code).toBe(0);
    expect((await doctorRun(root)).code).toBe(0);
  });
});
