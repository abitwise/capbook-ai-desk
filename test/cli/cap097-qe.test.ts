// CAP-097 QE (ADR-0011 gf-arch58 "Remedy hints", gf-arch64 proposal A): one
// hint per path class through the three surfaces that carry it (doctor, the
// step 2a refusal of a guarded write, the read hook of positions diff), the
// rule that a hint offers `capdesk ledger adopt` only where adopt then accepts
// (adopt run on every class), an untracked FIFO, mode-000 or directory
// strategy.md, and a strategy.md edited between doctor and adopt. Takes the
// not-regular row through ADOPT_ROWS, so it holds with the old or the new
// not-regular hint. In-process through run(), except the FIFO, which runs the
// built CLI in a child with a 10 s SIGKILL timer. Synthetic temp books by init.
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  closeSync,
  constants,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { ADOPT_ROWS } from "../../src/core/book/adopt.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import {
  commitCount,
  git,
  ledger,
  makeBook,
  snapshot,
} from "../helpers/book.js";
import {
  adoptRun,
  doctorRun,
  guardedWrite,
  io,
  notAdoptable,
  T1,
  T2,
  T3,
  T4,
  T5,
  T6,
} from "../helpers/cap097.js";
import {
  DOCTOR_TIMEOUT_MS,
  mkfifo,
  runDoctor,
  testWrite,
  type Problem,
} from "../helpers/doctor.js";

const OFFERS = "capdesk ledger adopt";
const CONFIG = ".capdesk/config.yaml";
const MARKER = "ZZMARKER-cap097-qe";
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

const fifos: string[] = [];
const locked: string[] = [];
afterEach(() => {
  for (const fifo of fifos.splice(0)) {
    try {
      closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK));
    } catch {
      // no reader left
    }
  }
  for (const file of locked.splice(0)) chmodSync(file, 0o644);
});

function put(root: string, rel: string, text: string | Uint8Array): void {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), text);
}

const validConfig = () =>
  stringifyBook({
    schema: 1,
    approval_mode: "chat",
    dispatch: "role-load",
    git: { autocommit: true },
  });

const RATE = { base: "USD", quote: "EUR", rate: "0.9", source: "manual" };

/** A valid prices file holding only `fx` rates. */
const pricesText = (...fx: (typeof RATE)[]) =>
  stringifyBook({ closes: [], fx });

interface Case {
  /** The finding's file. */
  file: string;
  code: "FILE_UNTRACKED" | "FILE_MODIFIED" | "FILE_MISSING";
  hint: string;
  /** Does `ledger adopt <file>` then accept it? */
  adoptable: boolean;
  setup: (root: string) => void;
}

/** One book per class of ADR-0011's hint table (T1 to T5), each with one blocking finding. */
const CASES: Case[] = [
  ...[
    "policy/x.yaml",
    "positions/x.yaml",
    "imports/x.csv",
    "imports/mappings/a.yaml",
    // CAP-086 declared integrity edit E-6: prices/2026-01-02.yaml left the T1
    // list; it is an adoptable T2 case below.
    "reports/x.md",
    "runs/x.json",
    ".capdesk/x.txt",
    "policy.yaml",
  ].map((file): Case => ({
    file,
    code: "FILE_UNTRACKED",
    hint: T1,
    adoptable: false,
    setup: (root) => put(root, file, "x: 1\n"),
  })),
  {
    file: "strategy.md",
    code: "FILE_UNTRACKED",
    hint: T2,
    adoptable: true,
    setup: (root) => put(root, "strategy.md", `# s\n${MARKER}\n`),
  },
  // CAP-086 declared integrity edit E-6: an untracked dated prices file gets
  // T2, and adopt accepts a valid one (FX only, so no master entry is needed).
  {
    file: "prices/2026-01-02.yaml",
    code: "FILE_UNTRACKED",
    hint: T2,
    adoptable: true,
    setup: (root) => put(root, "prices/2026-01-02.yaml", pricesText(RATE)),
  },
  {
    file: CONFIG,
    code: "FILE_MODIFIED",
    hint: T3,
    adoptable: true,
    setup: (root) => put(root, CONFIG, validConfig()),
  },
  ...["instruments.yaml", "unknowns.yaml", ".capdesk/state.yaml"].map(
    (file): Case => ({
      file,
      code: "FILE_MODIFIED",
      hint: T4,
      adoptable: false,
      setup: (root) => put(root, file, "edited: by hand\n"),
    }),
  ),
  // CAP-086 declared integrity edit E-6: a hand-edited dated prices file gets
  // G2 (T3), and adopt accepts a valid seed in HEAD plus one added rate.
  {
    file: "prices/2026-01-02.yaml",
    code: "FILE_MODIFIED",
    hint: T3,
    adoptable: true,
    setup: (root) => {
      testWrite(root, { "prices/2026-01-02.yaml": pricesText(RATE) });
      put(
        root,
        "prices/2026-01-02.yaml",
        pricesText(RATE, { ...RATE, base: "GBP", rate: "1.15" }),
      );
    },
  },
  ...["instruments.yaml", "unknowns.yaml", ".gitignore"].map((file): Case => ({
    file,
    code: "FILE_MISSING",
    hint: T5,
    adoptable: false,
    setup: (root) => unlinkSync(path.join(root, file)),
  })),
];

describe("QE: each class's hint is the same through doctor, the step 2a refusal and the read hook", () => {
  it.each(CASES.map((c) => [`${c.code} ${c.file}`, c] as const))(
    "%s",
    async (_, c) => {
      const root = makeBook();
      c.setup(root);
      const doc = await doctorRun(root);
      const blocking = doc.body.errors;
      expect(blocking.map((e) => [e.code, e.file, e.hint])).toEqual([
        [c.code, c.file, c.hint],
      ]);

      // Step 2a: errors[] is doctor's finding, and the last warning is T6.
      const before = snapshot(root);
      const write = await guardedWrite(root);
      expect(write.code).toBe(2);
      expect(write.body.errors).toEqual(blocking);
      expect(write.body.warnings.at(-1)?.hint).toBe(T6);
      expect(snapshot(root)).toEqual(before);

      // The read hook: one OUT_OF_BAND_PENDING per blocking finding, same hint.
      const read = await run(
        ["positions", "diff", "--book", root, "--json"],
        io,
      );
      const warnings = (
        JSON.parse(read.stdout) as { warnings: Problem[] }
      ).warnings.filter((w) => w.code === "OUT_OF_BAND_PENDING");
      expect(warnings).toEqual(
        blocking.map((f) => ({
          code: "OUT_OF_BAND_PENDING",
          message: `${f.code}: ${f.message}`,
          file: f.file,
          hint: f.hint,
        })),
      );

      // NFR-14: every hint and message given is fixed ASCII with no file byte.
      for (const p of [...blocking, ...write.body.warnings, ...warnings]) {
        expect(p.hint ?? "").toMatch(/^[\x20-\x7e]*$/);
        expect(p.message).toMatch(/^[\x20-\x7e]+$/);
      }
      for (const out of [doc.stdout, write.stdout, read.stdout + read.stderr]) {
        expect(out).not.toContain(MARKER);
      }
    },
  );
});

describe("QE: a hint offers capdesk ledger adopt only where adopt then accepts", () => {
  it.each(CASES.map((c) => [`${c.code} ${c.file}`, c] as const))(
    "%s",
    async (_, c) => {
      const root = makeBook();
      c.setup(root);
      // The hint doctor actually gives at this path, not the expected one.
      const given = (await doctorRun(root)).body.errors.filter(
        (e) => e.file === c.file,
      );
      expect(given).toHaveLength(1);
      expect((given[0]?.hint ?? "").includes(OFFERS)).toBe(c.adoptable);
      const n = ledger(root).length;
      const before = snapshot(root);
      const got = await adoptRun(root, [c.file]);
      if (c.adoptable) {
        expect(got.code).toBe(0);
        expect(got.body.data).toEqual({ seq: n + 1, adopted: [c.file] });
        expect(
          (await doctorRun(root)).body.errors.filter((e) => e.file === c.file),
        ).toEqual([]);
      } else {
        expect(got.code).toBe(2);
        expect(got.body.errors.map((e) => [e.code, e.file])).toEqual([
          ["NOT_ADOPTABLE", c.file],
        ]);
        expect(got.body.errors[0]?.hint ?? "").not.toContain(OFFERS);
        expect(snapshot(root)).toEqual(before);
      }
    },
    10_000,
  );
});

describe("QE: an untracked strategy.md that is a FIFO, at mode 000, or a directory", () => {
  it("a FIFO: doctor gives T2 and the read hook T2, each within 10 s, and the FIFO is kept", () => {
    const root = makeBook();
    const fifo = path.join(root, "strategy.md");
    mkfifo(fifo);
    fifos.push(fifo);
    const doc = runDoctor(root);
    expect(doc.ms).toBeLessThan(DOCTOR_TIMEOUT_MS);
    expect(
      (JSON.parse(doc.stdout) as { errors: Problem[] }).errors.filter(
        (e) => e.file === "strategy.md",
      ),
    ).toEqual([
      {
        code: "FILE_UNTRACKED",
        message: "the entry is not in the ledger",
        file: "strategy.md",
        hint: T2,
      },
    ]);
    const started = Date.now();
    const read = spawnSync(
      process.execPath,
      [bin, "positions", "diff", "--book", root, "--json"],
      { encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" },
    );
    expect(read.error).toBeUndefined();
    expect(read.signal).toBeNull();
    expect(Date.now() - started).toBeLessThan(10_000);
    expect(
      (JSON.parse(read.stdout) as { warnings: Problem[] }).warnings.filter(
        (w) => w.code === "OUT_OF_BAND_PENDING",
      ),
    ).toEqual([
      {
        code: "OUT_OF_BAND_PENDING",
        message: "FILE_UNTRACKED: the entry is not in the ledger",
        file: "strategy.md",
        hint: T2,
      },
    ]);
    expect(lstatSync(fifo).isFIFO()).toBe(true);
  }, 30_000);

  it("mode 000 (non-root run): doctor T2 without a read; adopt gives the not-regular row with (EACCES) and changes nothing", async () => {
    const root = makeBook();
    const file = path.join(root, "strategy.md");
    writeFileSync(file, `# ${MARKER}\n`);
    chmodSync(file, 0o000);
    locked.push(file);
    const doc = await doctorRun(root);
    expect(doc.body.errors.map((e) => [e.code, e.file, e.hint])).toEqual([
      ["FILE_UNTRACKED", "strategy.md", T2],
    ]);
    const lines = readFileSync(
      path.join(root, ".capdesk/ledger.jsonl"),
      "utf8",
    );
    const head = git(root, "rev-parse", "HEAD");
    const commits = commitCount(root);
    const got = await adoptRun(root, ["strategy.md"]);
    expect(got.code).toBe(2);
    expect(got.body.errors).toEqual([
      notAdoptable("strategy.md", {
        message: `${ADOPT_ROWS.notRegular.message} (EACCES)`,
        hint: ADOPT_ROWS.notRegular.hint,
      }),
    ]);
    expect(readFileSync(path.join(root, ".capdesk/ledger.jsonl"), "utf8")).toBe(
      lines,
    );
    expect(git(root, "rev-parse", "HEAD")).toBe(head);
    expect(commitCount(root)).toBe(commits);
    expect(lstatSync(file).mode & 0o777).toBe(0);
    expect(got.stdout + got.stderr + doc.stdout).not.toContain(MARKER);
  });

  it.each([
    ["an empty directory", undefined],
    ["a directory holding a file", "inner.md"],
  ])(
    "%s at strategy.md: no hint offers adopt, adopt strategy.md finds nothing to adopt, the book unchanged",
    async (_, inner) => {
      const root = makeBook();
      mkdirSync(path.join(root, "strategy.md"));
      if (inner !== undefined) put(root, `strategy.md/${inner}`, "x\n");
      const doc = await doctorRun(root);
      for (const e of doc.body.errors) {
        expect(e.hint ?? "").not.toContain(OFFERS);
      }
      const before = snapshot(root);
      const got = await adoptRun(root, ["strategy.md"]);
      expect(got.code).toBe(2);
      expect(got.body.errors.map((e) => [e.code, e.file])).toEqual([
        ["NOTHING_TO_ADOPT", "strategy.md"],
      ]);
      expect(snapshot(root)).toEqual(before);
    },
  );
});

describe("QE: strategy.md edited between doctor and adopt", () => {
  it("adopt records the bytes on disk when it runs: the entry's sha256, the item id and the committed blob all name them", async () => {
    const root = makeBook();
    put(root, "strategy.md", "# first\n");
    expect(
      (await doctorRun(root)).body.errors.map((e) => [e.file, e.hint]),
    ).toEqual([["strategy.md", T2]]);
    const second = Buffer.from("# second, written after doctor ran\n");
    put(root, "strategy.md", second);
    const hex = bareSha256(second);
    const got = await adoptRun(root, ["strategy.md"]);
    expect(got.code).toBe(0);
    expect(ledger(root).at(-1)).toMatchObject({
      files: [{ path: "strategy.md", sha256: hex }],
      approval: { items: [{ kind: "adopt", id: `strategy.md@sha256:${hex}` }] },
    });
    expect(
      Buffer.compare(
        Buffer.from(git(root, "show", "HEAD:strategy.md")),
        second,
      ),
    ).toBe(0);
    expect((await doctorRun(root)).body.errors).toEqual([]);
  });
});
