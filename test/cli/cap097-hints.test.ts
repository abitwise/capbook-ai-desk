// CAP-097 criteria 1 to 4 and 6 (second half), at the CLI: doctor's hints by
// path (T1 at untracked core-managed paths, T3 at the config, T7 at strategy.md,
// T4 at every other FILE_MODIFIED, T5 at every FILE_MISSING), the adopt rows
// unchanged, the step 2a warning (T6) and the read warnings. In-process through
// run(), except the FIFO strategy.md, which runs the built CLI in a child with a
// 10 s SIGKILL timer (runDoctor). Synthetic temp books made by init, with hand placement.
import {
  chmodSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { makeBook, snapshot, tempDir } from "../helpers/book.js";
import {
  adoptRun,
  doctorRun,
  guardedWrite,
  io,
  notAdoptable,
  R_POLICY,
  T1,
  T3,
  T4,
  T5,
  T6,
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
const UNTRACKED = "the entry is not in the ledger";
const DIFFERS = "the file differs from its ledger entry";

/** The adopt rows as main 9990a2e gives them, literal copies. */
const ROW = {
  storedVersion: {
    message: "a stored version cannot be adopted",
    hint: "restore it from git, or remove it if it is new; a new version comes only from its capdesk command",
  },
  import: {
    message: "an imported file cannot be adopted",
    hint: "restore it from git, or remove it if it is new; imports come only from capdesk positions import",
  },
  coreFile: {
    message: "this file is maintained by the core and cannot be adopted",
    hint: "restore it from git, or remove it if it is new and no capdesk process is running",
  },
  record: {
    message: "a report or run record cannot be adopted",
    hint: "restore it from git, or remove it if it is new; reports and run records come only from capdesk commands",
  },
  // CAP-086 declared integrity edit E-4: the interim covers mappings only.
  interim: {
    message: "adopting mapping files is not supported in this version",
    hint: "restore it from git, or move it out of the book, then run the command again",
  },
  deletion: {
    message: "a deletion cannot be adopted",
    hint: "restore the file from git, then run the command again",
  },
} as const;

/** Directories whose mode a test changed; restored after each test. */
const chmodded: string[] = [];
afterEach(() => {
  for (const dir of chmodded.splice(0)) chmodSync(dir, 0o755);
});

/** The findings at `file`, from an in-process doctor run. */
async function at(root: string, file: string): Promise<Problem[]> {
  const r = await doctorRun(root);
  return r.body.errors.filter((e) => e.file === file);
}

function put(root: string, rel: string, text: string): void {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), text);
}

describe("criterion 1: an untracked file under a core-managed location gets T1; the adopt row is unchanged", () => {
  it.each([
    ["policy/x.yaml", ROW.storedVersion],
    ["positions/x.yaml", ROW.storedVersion],
    ["imports/x.csv", ROW.import],
    ["reports/x.md", ROW.record],
    ["runs/x.json", ROW.record],
    [".capdesk/x.txt", ROW.coreFile],
    // CAP-086 declared integrity edit E-4: prices/2026-01-02.yaml left this
    // table; the prices class gets T2 (test/cli/cap086-hints.test.ts).
  ])("%s", async (file, row) => {
    const root = makeBook();
    put(root, file, "x\n");
    expect(await at(root, file)).toEqual([
      { code: "FILE_UNTRACKED", message: UNTRACKED, file, hint: T1 },
    ]);
    const before = snapshot(root);
    const got = await adoptRun(root, [file]);
    expect(got.code).toBe(2);
    expect(got.body.errors).toEqual([notAdoptable(file, row)]);
    expect(snapshot(root)).toEqual(before);
  });

  it("the hints of .capdesk/lock.break, a non-regular .capdesk/lock and an untracked path outside the layout are unchanged", async () => {
    const root = makeBook();
    put(root, ".capdesk/lock.break", "");
    mkdirSync(path.join(root, ".capdesk/lock"));
    put(root, "export.csv", "a,b\n");
    const hints: Record<string, string | undefined> = Object.fromEntries(
      (await doctorRun(root)).body.errors.map(
        (e): [string, string | undefined] => [e.file ?? "", e.hint],
      ),
    );
    expect(hints).toEqual({
      ".capdesk/lock.break":
        "if no capdesk process is running, remove .capdesk/lock.break and run the command again",
      ".capdesk/lock":
        ".capdesk/lock is not a regular file: if no capdesk process is running, remove it",
      "export.csv":
        "the core never reads this path: move it out of the book, or leave it",
    });
  });
});

describe("criterion 2: FILE_MODIFIED by path", () => {
  it.each([
    ["instruments.yaml", undefined],
    // CAP-086 declared integrity edit E-4: prices/2026-01-02.yaml moved out of
    // this table to the G2 case below.
    [".capdesk/state.yaml", undefined],
    ["positions/0001-0123456789abcdef.yaml", "x: 1\n"],
  ])("a ledgered %s edited by hand: T4", async (file, seed) => {
    const root = makeBook();
    if (seed !== undefined) testWrite(root, { [file]: seed });
    writeFileSync(path.join(root, file), "edited: by hand\n");
    expect(await at(root, file)).toEqual([
      { code: "FILE_MODIFIED", message: DIFFERS, file, hint: T4 },
    ]);
  });

  // CAP-086 declared integrity edit E-4: the prices class takes G2 (T3).
  it("a ledgered prices/2026-01-02.yaml edited by hand: G2 (T3)", async () => {
    const root = makeBook();
    const file = "prices/2026-01-02.yaml";
    testWrite(root, { [file]: "[]\n" });
    writeFileSync(path.join(root, file), "edited: by hand\n");
    expect(await at(root, file)).toEqual([
      { code: "FILE_MODIFIED", message: DIFFERS, file, hint: T3 },
    ]);
  });

  it("a ledgered strategy.md that is now a FIFO: T7, and doctor answers within 10 s", () => {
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
        message: "the ledgered path is not a regular file",
        file: "strategy.md",
        hint: T7,
      },
    ]);
  }, 30_000);

  it("a ledgered config edited by hand and still valid: T3", async () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, CONFIG),
      stringifyBook({
        schema: 1,
        approval_mode: "chat",
        dispatch: "role-load",
        git: { autocommit: true },
      }),
    );
    expect(await at(root, CONFIG)).toEqual([
      { code: "FILE_MODIFIED", message: DIFFERS, file: CONFIG, hint: T3 },
    ]);
  });

  it("a ledgered config that is a symlink, and one at mode 000: T3", async () => {
    const link = makeBook();
    const outside = path.join(tempDir(), "config.yaml");
    writeFileSync(outside, "schema: 1\n");
    rmSync(path.join(link, CONFIG));
    symlinkSync(outside, path.join(link, CONFIG));
    expect(
      (await at(link, CONFIG)).filter((e) => e.code === "FILE_MODIFIED"),
    ).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the ledgered path is not a regular file",
        file: CONFIG,
        hint: T3,
      },
    ]);
    const locked = makeBook();
    chmodSync(path.join(locked, CONFIG), 0o000);
    try {
      expect(
        (await at(locked, CONFIG)).filter((e) => e.code === "FILE_MODIFIED"),
      ).toEqual([
        {
          code: "FILE_MODIFIED",
          message: "the ledgered file cannot be read (EACCES)",
          file: CONFIG,
          hint: T3,
        },
      ]);
    } finally {
      chmodSync(path.join(locked, CONFIG), 0o644);
    }
  });
});

describe("criterion 3: FILE_MISSING gets T5 at every path", () => {
  it.each(["instruments.yaml", "unknowns.yaml"])(
    "a deleted ledgered %s: T5; adopt gives the deletion row",
    async (file) => {
      const root = makeBook();
      unlinkSync(path.join(root, file));
      expect(await at(root, file)).toEqual([
        {
          code: "FILE_MISSING",
          message: "a ledgered file is missing",
          file,
          hint: T5,
        },
      ]);
      const before = snapshot(root);
      const got = await adoptRun(root, [file]);
      expect(got.code).toBe(2);
      expect(got.body.errors).toEqual([notAdoptable(file, ROW.deletion)]);
      expect(snapshot(root)).toEqual(before);
    },
  );

  it("a ledgered file below a directory that cannot be listed: T5 with the errno message", async () => {
    const root = makeBook();
    testWrite(root, { "docs/sub/x.txt": "x\n" });
    chmodSync(path.join(root, "docs"), 0o644);
    chmodded.push(path.join(root, "docs"));
    expect(await at(root, "docs/sub/x.txt")).toEqual([
      {
        code: "FILE_MISSING",
        message: "the ledgered file cannot be reached (EACCES)",
        file: "docs/sub/x.txt",
        hint: T5,
      },
    ]);
  });
});

describe("criterion 4: the step 2a warning and the read warnings", () => {
  it("a guarded write on a hand-edited instruments.yaml: exit 2, data {}, errors[] as doctor gives them, the last warning T6, the book unchanged", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "instruments.yaml"), "- id: HAND\n");
    const before = snapshot(root);
    const got = await guardedWrite(root);
    expect(got.code).toBe(2);
    expect(got.body.data).toEqual({});
    // This book's doctor run gives only blocking findings.
    expect(got.body.errors).toEqual((await doctorRun(root)).body.errors);
    expect(got.body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: DIFFERS,
        file: "instruments.yaml",
        hint: T4,
      },
    ]);
    expect(got.body.warnings.at(-1)).toEqual({
      code: "OUT_OF_BAND_PENDING",
      message: "nothing was written: changes made outside capdesk are pending",
      hint: T6,
    });
    expect(
      got.body.warnings.filter((w) => w.code === "OUT_OF_BAND_PENDING"),
    ).toHaveLength(1);
    expect(snapshot(root)).toEqual(before);
  });

  it("positions diff on that book: one OUT_OF_BAND_PENDING per blocking finding, with T4", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "instruments.yaml"), "- id: HAND\n");
    const r = await run(["positions", "diff", "--book", root, "--json"], io);
    const body = JSON.parse(r.stdout) as { warnings: Problem[] };
    expect(
      body.warnings.filter((w) => w.code === "OUT_OF_BAND_PENDING"),
    ).toEqual([
      {
        code: "OUT_OF_BAND_PENDING",
        message: `FILE_MODIFIED: ${DIFFERS}`,
        file: "instruments.yaml",
        hint: T4,
      },
    ]);
  });
});

describe("criterion 6: a hand-copied, untracked policy.yaml", () => {
  it("doctor gives T1; adopt gives the policy row with R-policy; the book unchanged", async () => {
    const root = makeBook();
    put(root, "policy.yaml", "schema: 1\n");
    expect(await at(root, "policy.yaml")).toEqual([
      {
        code: "FILE_UNTRACKED",
        message: UNTRACKED,
        file: "policy.yaml",
        hint: T1,
      },
    ]);
    const before = snapshot(root);
    const got = await adoptRun(root, ["policy.yaml"]);
    expect(got.code).toBe(2);
    expect(got.body.errors).toEqual([
      notAdoptable("policy.yaml", {
        message: "policy.yaml cannot be adopted",
        hint: R_POLICY,
      }),
    ]);
    expect(snapshot(root)).toEqual(before);
  });
});
