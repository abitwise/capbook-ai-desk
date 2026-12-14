// CAP-105 (ADR-0011 gf-arch67 H1 and G2), at the CLI: FILE_MODIFIED at
// strategy.md says to make the file readable (T7, which keeps an unrecorded
// edit); FILE_MODIFIED at the config says to fix any listed fault, then adopt
// (G2). In-process through doctorRun and adoptRun, except the FIFO, which runs
// the built CLI in a child with a 10 s SIGKILL timer (runDoctor). Synthetic temp
// books made by init, with hand placement. Mode-000 needs a non-root run.
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ADOPT_ROWS } from "../../src/core/book/adopt.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import { modifiedHint } from "../../src/core/book/scan.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { ledger, makeBook, tempDir } from "../helpers/book.js";
import {
  adoptRun,
  doctorRun,
  OWNER_EDIT_HINT,
  T3,
  T4,
  T7,
} from "../helpers/cap097.js";
import {
  DOCTOR_TIMEOUT_MS,
  mkfifo,
  runDoctor,
  testWrite,
  type Problem,
} from "../helpers/doctor.js";

const CONFIG = ".capdesk/config.yaml";
const DIFFERS = "the file differs from its ledger entry";
const NOT_REGULAR = "the ledgered path is not a regular file";
const EDIT = "# strategy, edited by the owner\n";
/** The G2 text, a local literal so these cases are red until the source moves. */
const G2 =
  "restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt";

/** Files whose mode a test changed; restored after each test. */
const locked: string[] = [];
afterEach(() => {
  for (const f of locked.splice(0)) chmodSync(f, 0o600);
});

/** The findings at `file`, from an in-process doctor run. */
async function at(root: string, file: string): Promise<Problem[]> {
  return (await doctorRun(root)).body.errors.filter((e) => e.file === file);
}

/** A book with a ledgered strategy.md that holds an unrecorded owner edit. */
function editedStrategy(): { root: string; file: string } {
  const root = makeBook();
  testWrite(root, { "strategy.md": "# strategy\n" });
  const file = path.join(root, "strategy.md");
  writeFileSync(file, EDIT);
  return { root, file };
}

describe("criterion 1 and 3: an edited strategy.md that cannot be hashed (mode 000)", () => {
  it("doctor lists exactly one FILE_MODIFIED with T7", async () => {
    const { root, file } = editedStrategy();
    chmodSync(file, 0o000);
    locked.push(file);
    const r = await doctorRun(root);
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the ledgered file cannot be read (EACCES)",
        file: "strategy.md",
        hint: T7,
      },
    ]);
  });

  it("made readable again: OWNER_EDIT, adopt records the edited bytes, doctor is clean", async () => {
    const { root, file } = editedStrategy();
    chmodSync(file, 0o000);
    locked.push(file);
    expect((await at(root, "strategy.md"))[0]?.hint).toBe(T7);
    chmodSync(file, 0o600);
    const owner = await doctorRun(root);
    expect(owner.code).toBe(2);
    expect(owner.body.errors).toEqual([
      {
        code: "OWNER_EDIT",
        message: "strategy.md was edited outside the core",
        file: "strategy.md",
        hint: OWNER_EDIT_HINT,
      },
    ]);
    const adopted = await adoptRun(root, ["strategy.md"]);
    expect(adopted.code).toBe(0);
    expect(adopted.body.data["adopted"]).toEqual(["strategy.md"]);
    expect(ledger(root).at(-1)).toMatchObject({
      files: [{ path: "strategy.md", sha256: bareSha256(Buffer.from(EDIT)) }],
    });
    const clean = await doctorRun(root);
    expect(clean.code).toBe(0);
    expect(clean.body.errors).toEqual([]);
  });
});

describe("criterion 2: a strategy.md that is not a regular file", () => {
  it("a FIFO: T7, and doctor answers within 10 s", () => {
    const root = makeBook();
    testWrite(root, { "strategy.md": "# strategy\n" });
    unlinkSync(path.join(root, "strategy.md"));
    mkfifo(path.join(root, "strategy.md"));
    const r = runDoctor(root);
    expect(r.ms).toBeLessThan(DOCTOR_TIMEOUT_MS);
    const errors = (JSON.parse(r.stdout) as { errors: Problem[] }).errors;
    expect(errors.filter((e) => e.file === "strategy.md")).toEqual([
      {
        code: "FILE_MODIFIED",
        message: NOT_REGULAR,
        file: "strategy.md",
        hint: T7,
      },
    ]);
  }, 30_000);

  it("a symbolic link and a directory: T7", async () => {
    const link = makeBook();
    testWrite(link, { "strategy.md": "# strategy\n" });
    const outside = path.join(tempDir(), "strategy.md");
    writeFileSync(outside, EDIT);
    unlinkSync(path.join(link, "strategy.md"));
    symlinkSync(outside, path.join(link, "strategy.md"));
    const dir = makeBook();
    testWrite(dir, { "strategy.md": "# strategy\n" });
    unlinkSync(path.join(dir, "strategy.md"));
    mkdirSync(path.join(dir, "strategy.md"));
    for (const root of [link, dir]) {
      expect(await at(root, "strategy.md")).toEqual([
        {
          code: "FILE_MODIFIED",
          message: NOT_REGULAR,
          file: "strategy.md",
          hint: T7,
        },
      ]);
    }
  }, 10_000);
});

describe("criterion 4 and 7: the hint table and the pins", () => {
  it.each([
    ["strategy.md", T7],
    [".capdesk/config.yaml", G2],
    ["instruments.yaml", T4],
    ["unknowns.yaml", T4],
    // CAP-086 declared integrity edit E-7: the prices class takes G2.
    ["prices/2026-01-02.yaml", G2],
    ["positions/0001-0123456789abcdef.yaml", T4],
    [".capdesk/state.yaml", T4],
  ])("modifiedHint(%s)", (file, hint) => {
    expect(modifiedHint(file)).toBe(hint);
  });

  it.each([
    ["T7", T7],
    ["G2", G2],
  ])("%s is fixed ASCII with no path text", (_, text) => {
    expect(text).toMatch(/^[\x20-\x7e]+$/);
    for (const part of ["/", ".md", ".yaml", ".capdesk"]) {
      expect(text).not.toContain(part);
    }
  });

  it("T7 does not name ledger adopt, T3 is G2, and ADOPT_ROWS keeps 12 rows", () => {
    expect(T7).not.toContain("ledger adopt");
    expect(T3).toBe(G2);
    expect(Object.keys(ADOPT_ROWS)).toHaveLength(12);
  });
});

describe("criterion 5 and 6: an invalid config", () => {
  const invalid = "schema: 1\napproval_mode: [\n";

  it("CONFIG_INVALID keeps no hint; FILE_MODIFIED at the config carries G2", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, CONFIG), invalid);
    const errors = (await doctorRun(root)).body.errors;
    const bad = errors.find((e) => e.code === "CONFIG_INVALID");
    expect(bad).toMatchObject({ file: CONFIG, line: 3 });
    expect(bad).not.toHaveProperty("hint");
    expect(errors.filter((e) => e.code === "FILE_MODIFIED")).toEqual([
      { code: "FILE_MODIFIED", message: DIFFERS, file: CONFIG, hint: G2 },
    ]);
    expect(errors.map((e) => e.code).sort()).toEqual([
      "CONFIG_INVALID",
      "FILE_MODIFIED",
    ]);
  });

  it("once fixed to a valid config that differs: G2 alone, adopt exits 0, doctor is clean", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, CONFIG), invalid);
    writeFileSync(
      path.join(root, CONFIG),
      stringifyBook({
        schema: 1,
        approval_mode: "chat",
        dispatch: "role-load",
        git: { autocommit: true },
      }),
    );
    const fixed = await doctorRun(root);
    expect(fixed.code).toBe(2);
    expect(fixed.body.errors).toEqual([
      { code: "FILE_MODIFIED", message: DIFFERS, file: CONFIG, hint: G2 },
    ]);
    const adopted = await adoptRun(root, [CONFIG]);
    expect(adopted.code).toBe(0);
    const clean = await doctorRun(root);
    expect(clean.code).toBe(0);
    expect(clean.body.errors).toEqual([]);
  });
});

describe("criterion 8: docs/commands.md", () => {
  const docs = readFileSync(
    path.join(import.meta.dirname, "../../docs/commands.md"),
    "utf8",
  );
  const lines = docs
    .split("\n")
    .filter((l) => l.startsWith("- `FILE_MODIFIED`"));

  it("the FILE_MODIFIED line holds G2 for the config, T4 and T7 for strategy.md", () => {
    expect(lines).toHaveLength(1);
    const line = lines[0] ?? "";
    expect(line).toContain(`\`${G2}\``);
    expect(line).toContain(`\`${T4}\``);
    expect(line).toContain(`\`${T7}\``);
    expect(line.indexOf(`\`${G2}\``)).toBeLessThan(
      line.indexOf("`.capdesk/config.yaml`"),
    );
    expect(line.indexOf(`\`${T7}\``)).toBeLessThan(
      line.indexOf("`strategy.md`"),
    );
    expect(line).not.toContain(
      "a `strategy.md` that is not a regular file included",
    );
  });
});
