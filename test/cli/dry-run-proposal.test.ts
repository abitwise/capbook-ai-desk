// CAP-050: `policy set`, `instruments set` and `positions import` with
// `--dry-run --run <id>` (ADR-0021 decision 2, ADR-0026 gf-arch22 item 4), criteria
// 1 to 8 and 10 to 12, through run() with DEFAULT_COMMANDS. Criterion 9 is in
// test/core/run/proposals.test.ts and 13 in test/core/run/proposal-race.test.ts.
// Every refusal carries the NFR-10 compare (files, ledger, HEAD). Synthetic data only.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { readHeads } from "../../src/core/book/versions.js";
import { sha256 } from "../../src/core/model/hash.js";
import {
  ledger,
  makeBook,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import {
  AS_OF,
  cash,
  csv,
  headId,
  importBook,
  pos,
} from "../helpers/import-book.js";
import { gapFree, listText } from "../helpers/instruments.js";
import { basePolicy, policyText } from "../helpers/policy.js";
import {
  crit12Book,
  io,
  manifestOf,
  runJson,
  type Envelope,
} from "../helpers/run-book.js";

const RUN = "0001-setup";
const APPROVAL = ["--approval", "approved"];

/** An input file in a directory of its own; returns its absolute path. */
function put(text: string): string {
  const file = path.join(tempDir(), "input");
  writeFileSync(file, text);
  return file;
}
const read = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");
const codes = (problems: { code: string }[]) => problems.map((p) => p.code);

async function ok(root: string, ...argv: string[]): Promise<Envelope> {
  const r = await runJson(root, ...argv);
  expect(r.body.errors).toEqual([]);
  expect(r.code).toBe(0);
  return r.body;
}
const startRun = (root: string) =>
  ok(
    root,
    ...["run", "start", "--workflow", "setup", "--dispatch", "role-load"],
  );

/** Runs `argv`; asserts exit 2, no `data.proposal` and the book byte-identical. */
async function refused(root: string, ...argv: string[]): Promise<Envelope> {
  const was = snapshot(root);
  const r = await runJson(root, ...argv);
  expect(r.code).toBe(2);
  expect(r.body.data).not.toHaveProperty("proposal");
  expect(snapshot(root)).toEqual(was);
  return r.body;
}

interface Form {
  name: string;
  kind: string;
  /** An input the book of `heads()` does not hold yet. */
  fresh: string;
  /** An input equal to the head (criterion 10). */
  same: (root: string) => string;
  argv(file: string): string[];
  /** The apply's own flags, besides the approval. */
  apply(root: string): string[];
  /** The file the apply stores the item's bytes at. */
  stored(body: Envelope): string;
}

const otherPolicy = (growth = 0.6) => ({
  ...basePolicy(),
  sleeves: [
    { id: "growth", target: growth },
    { id: "income", target: 1 - growth },
  ],
});
const ROWS = csv(pos("A", { instrument: "ETF-WORLD" }), cash("A", "5.00"));

const POLICY: Form = {
  name: "policy set",
  kind: "policy",
  fresh: policyText(otherPolicy()),
  same: (root) => {
    const heads = readHeads(root);
    const id = heads.ok ? String(heads.policy) : "";
    return read(root, `policy/0001-${id.slice(7, 23)}.yaml`);
  },
  argv: (file) => ["policy", "set", file],
  apply: () => [],
  stored: (body) => String(body.data.file),
};
const INSTRUMENTS: Form = {
  name: "instruments set",
  kind: "instruments",
  fresh: listText([gapFree("NEW-A", null)]),
  same: (root) => read(root, "instruments.yaml"),
  argv: (file) => ["instruments", "set", file],
  apply: () => [],
  stored: () => "instruments.yaml",
};
const IMPORT: Form = {
  name: "positions import",
  kind: "positions",
  fresh: csv(pos("A", { instrument: "ETF-EM" }, "3"), cash("A", "7.50")),
  same: () => ROWS,
  argv: (file) => [
    ...["positions", "import", file, "--account", "A", "--as-of", AS_OF],
  ],
  apply: (root) => ["--expect-head", headId(root) ?? "none"],
  stored: (body) => String(body.data.file),
};
const FORMS = [POLICY, INSTRUMENTS, IMPORT].map((f) => [f.name, f] as const);

const dry = (f: Form, text: string, ...extra: string[]) => [
  ...f.argv(put(text)),
  "--dry-run",
  ...extra,
];
const apply = (root: string, f: Form, text: string) =>
  ok(root, ...f.argv(put(text)), ...f.apply(root), ...APPROVAL);

/** A book with a policy head, the import master and a positions head for account A. */
async function heads(): Promise<string> {
  const root = importBook();
  await apply(root, POLICY, policyText());
  await apply(root, IMPORT, ROWS);
  return root;
}
/** That book with the run RUN open. */
async function openHeads(): Promise<string> {
  const root = await heads();
  expect((await startRun(root)).data.run).toBe(RUN);
  return root;
}
const proposalsOf = (root: string) =>
  manifestOf(root, RUN).proposals as Record<string, unknown>[];

/** Records `argv`'s proposal; asserts its file, id, entry and one ledger entry. */
async function records(root: string, f: Form, argv: string[]) {
  const was = snapshot(root);
  const entries = ledger(root).length;
  const before = proposalsOf(root);
  const body = await ok(root, ...argv);
  const p = body.data.proposal as { kind: string; id: string; path: string };
  const bytes = read(root, p.path);
  const id = sha256(bytes);
  expect(p).toEqual({
    kind: f.kind,
    id,
    path: `runs/${RUN}/proposals/${f.kind}-${id.slice(7, 23)}.yaml`,
  });
  expect(proposalsOf(root)).toEqual([...before, p]);
  expect(ledger(root)).toHaveLength(entries + 1);
  const manifest = `runs/${RUN}/manifest.yaml`;
  expect(ledger(root).at(-1)).toMatchObject({
    command: f.name,
    run: RUN,
    files: [
      { op: "write", path: manifest },
      { op: "write", path: p.path },
    ],
  });
  expect(ledger(root).at(-1)).not.toHaveProperty("approval");
  // Nothing else changed: no head, version, master or unknowns file.
  const now = snapshot(root).files;
  for (const rel of [
    p.path,
    `runs/${RUN}/proposals/`,
    manifest,
    ".capdesk/ledger.jsonl",
  ]) {
    delete now[rel];
    delete was.files[rel];
  }
  expect(now).toEqual(was.files);
  return { body, proposal: p, bytes };
}

describe("criterion 1: a first proposal", () => {
  it("policy set on a book with no policy head", async () => {
    const root = makeBook();
    await startRun(root);
    const argv = dry(POLICY, policyText());
    const { body, bytes } = await records(root, POLICY, [
      ...argv,
      "--run",
      RUN,
    ]);
    expect(body.data.version).toBe(bytes);
    expect(body.warnings).toEqual([]);
  });

  it("policy set with --instruments: the pair of ADR-0021's setup order, the draft itself not recorded", async () => {
    const root = makeBook();
    await startRun(root);
    const draft = put(listText([gapFree("NEW-A")]));
    const policy = policyText({
      ...basePolicy(),
      sleeves: [
        {
          id: "growth",
          target: 1,
          vehicles: [{ instrument: "NEW-A", weight: 1 }],
        },
      ],
    });
    await records(root, POLICY, [
      ...dry(POLICY, policy, "--run", RUN),
      ...["--instruments", draft],
    ]);
    expect(proposalsOf(root)).toHaveLength(1);
  });

  it.each(FORMS)("%s: on a book with heads", async (_name, f) => {
    const root = await openHeads();
    await records(root, f, dry(f, f.fresh, "--run", RUN));
  });
});

describe("criterion 2: the proposal is the bytes the apply stores", () => {
  async function compare(root: string, f: Form, text: string) {
    const { proposal, bytes } = await records(
      root,
      f,
      dry(f, text, "--run", RUN),
    );
    // An apply inside an open run is CAP-051's, so the run is closed first.
    await ok(root, "run", "abandon", RUN);
    const applied = await apply(root, f, text);
    expect(read(root, f.stored(applied))).toBe(bytes);
    expect(ledger(root).at(-1)).toMatchObject({
      approval: { items: [{ kind: proposal.kind, id: proposal.id }] },
    });
    return { applied, bytes };
  }

  it.each(FORMS)("%s: byte-identical", async (_name, f) => {
    await compare(await openHeads(), f, f.fresh);
  });

  it("a policy that omits its defaults: the proposal holds them", async () => {
    const { monitoring: _m, ...rest } = otherPolicy() as Record<
      string,
      unknown
    >;
    void _m;
    const { bytes } = await compare(
      await openHeads(),
      POLICY,
      policyText(rest),
    );
    expect(bytes).toContain('"stale_price_days": 7');
  });

  it("a policy already stored that is not the head: recorded, and the apply writes policy.yaml alone", async () => {
    const root = await heads();
    await apply(root, POLICY, POLICY.fresh);
    await startRun(root);
    const { applied, bytes } = await compare(root, POLICY, policyText());
    expect(read(root, "policy.yaml")).toBe(bytes);
    expect(applied.data.file).toMatch(/^policy\/0001-/);
  });

  it("an instruments file that also changes unknowns.yaml: the master alone is recorded", async () => {
    const root = await openHeads();
    const { applied } = await compare(root, INSTRUMENTS, INSTRUMENTS.fresh);
    expect(applied.data.unknowns_added).toHaveLength(1);
  });

  it.each(FORMS)(
    "%s: holds for generated inputs",
    async (_name, f) => {
      const text: Record<string, fc.Arbitrary<string>> = {
        policy: fc
          .integer({ min: 0, max: 69 })
          .map((n) => policyText(otherPolicy(n / 100))),
        instruments: fc
          .uniqueArray(fc.stringMatching(/^[A-Z0-9][A-Z0-9._-]{1,8}$/), {
            minLength: 1,
            maxLength: 5,
          })
          .map((ids) => listText(ids.map((id) => gapFree(id, null)))),
        positions: fc
          .record({
            quantity: fc.integer({ min: 1, max: 1e9 }),
            cents: fc.integer({ min: 100, max: 1e9 }),
          })
          .map(({ quantity, cents }) =>
            csv(
              pos("A", { symbol: "EMKT" }, String(quantity)),
              cash("A", (cents / 100).toFixed(2)),
            ),
          ),
      };
      await fc.assert(
        fc.asyncProperty(text[f.kind] as fc.Arbitrary<string>, async (t) => {
          await compare(await openHeads(), f, t);
        }),
        { numRuns: 5 },
      );
    },
    60_000,
  );
});

describe("criterion 3: the same dry run again", () => {
  it.each(FORMS)("%s: the same result, nothing written", async (_name, f) => {
    const root = await openHeads();
    const argv = dry(f, f.fresh, "--run", RUN);
    const first = await ok(root, ...argv);
    const was = snapshot(root);
    const again = await ok(root, ...argv);
    // `warnings` included: a repeat is not NO_CHANGE, which means "equal to the head".
    expect(again).toEqual(first);
    expect(codes(again.warnings)).not.toContain("NO_CHANGE");
    expect(snapshot(root)).toEqual(was);
  });
});

describe("criterion 4: a refused dry run", () => {
  const unmapped = csv(
    pos("A", { instrument: "ETF-WORLD" }),
    pos("A", { isin: "ZZ0TEST00999" }),
  );
  it.each([
    ["policy set", POLICY, policyText({ ...basePolicy(), schema: 2 })],
    ["instruments set", INSTRUMENTS, listText([{ id: "X" }])],
    ["positions import", IMPORT, unmapped],
  ])(
    "%s: the errors and data of the same command without --run, nothing written",
    async (_name, f, text) => {
      const root = await openHeads();
      const argv = dry(f, text);
      const without = await refused(root, ...argv);
      const body = await refused(root, ...argv, "--run", RUN);
      expect(body).toEqual(without);
      expect(body.errors.length).toBeGreaterThan(0);
      if (f === IMPORT) {
        expect(body.errors).toMatchObject([{ code: "ROW_UNMAPPED", line: 3 }]);
        expect(body.data.unmapped).toMatchObject([{ line: 3 }]);
      }
    },
  );
});

describe("criteria 5, 6 and 11: a dry run with --run is a write", () => {
  const INPUTS = FORMS.flatMap(([name, f]) => [
    [`${name}, a new input`, f, () => f.fresh] as const,
    [`${name}, an input equal to the head`, f, f.same] as const,
  ]);

  it.each(INPUTS)("%s: readonly denies it", async (_name, f, text) => {
    const root = await openHeads();
    const argv = dry(f, text(root), "--profile", "readonly");
    expect((await ok(root, ...argv)).data).not.toHaveProperty("proposal");
    const body = await refused(root, ...argv, "--run", RUN);
    expect(codes(body.errors)).toEqual(["PROFILE_DENIED"]);
    expect(body.warnings).toEqual([]);
  });

  it.each(INPUTS)(
    "%s: a hand edit of strategy.md refuses it",
    async (_name, f, text) => {
      const root = await openHeads();
      const strategy = path.join(root, "strategy.md");
      writeFileSync(strategy, "# Strategy\n");
      recordHandEdit(root, "strategy.md");
      writeFileSync(strategy, "# Strategy, edited\n");
      const body = await refused(root, ...dry(f, text(root), "--run", RUN));
      expect(codes(body.errors)).toEqual(["OWNER_EDIT"]);
      expect(codes(body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
      expect(body.data).toEqual({});
    },
  );
});

describe("criterion 7: without --run", () => {
  it.each(FORMS)(
    "%s: exit 0, no data.proposal, nothing written while a run is open",
    async (_name, f) => {
      const root = await openHeads();
      for (const text of [f.fresh, f.same(root)]) {
        const was = snapshot(root);
        const body = await ok(root, ...dry(f, text));
        expect(body.data).not.toHaveProperty("proposal");
        expect(snapshot(root)).toEqual(was);
      }
    },
  );
});

it("criterion 8: compute prints the same bytes after a positions proposal", async () => {
  const root = crit12Book();
  await startRun(root);
  const compute = () =>
    run(["compute", "--as-of", AS_OF, "--book", root, "--json"], io);
  const before = await compute();
  expect(before.code).toBe(0);
  const text = csv(pos("A", { instrument: "EQ-A" }, "99"));
  await records(root, IMPORT, dry(IMPORT, text, "--run", RUN));
  expect(await compute()).toEqual(before);
});

describe("criterion 10: an input equal to the head", () => {
  it.each(FORMS)(
    "%s: 1 NO_CHANGE, data.proposal null, nothing written",
    async (_name, f) => {
      const root = await openHeads();
      const argv = dry(f, f.same(root));
      const without = await ok(root, ...argv);
      const was = snapshot(root);
      const body = await ok(root, ...argv, "--run", RUN);
      expect(body.data).toEqual({ ...without.data, proposal: null });
      expect(body.warnings).toEqual(without.warnings);
      expect(codes(body.warnings)).toEqual(["NO_CHANGE"]);
      expect(proposalsOf(root)).toEqual([]);
      expect(snapshot(root)).toEqual(was);
      const now = readHeads(root);
      if (f === POLICY) {
        expect(body.data.version).toBe(f.same(root));
        expect(now.ok && now.policy).toBe(body.data.id);
      }
      if (f === IMPORT) expect(body.data.head).toBe(headId(root));
    },
  );
});

describe("criterion 12: a run that cannot take a proposal", () => {
  it.each(FORMS)("%s: a finished run: 1 RUN_NOT_OPEN", async (_name, f) => {
    const root = await openHeads();
    await ok(root, "run", "finish", RUN);
    const body = await refused(root, ...dry(f, f.fresh, "--run", RUN));
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({
      code: "RUN_NOT_OPEN",
      field: "run",
    });
    expect(body.data).toEqual({ run: RUN });
  });

  it.each(["../x", "0009-setup"])(
    "policy set --run %s: 1 RUN_NOT_FOUND",
    async (id) => {
      const root = await openHeads();
      const argv = dry(POLICY, POLICY.fresh, "--run", id);
      const body = await refused(root, ...argv);
      expect(codes(body.errors)).toEqual(["RUN_NOT_FOUND"]);
      expect(body.errors[0]?.field).toBe("run");
    },
  );
});

describe("usage", () => {
  it.each(FORMS)(
    "%s: an approval on a dry run with --run is APPROVAL_NOT_APPLICABLE",
    async (_name, f) => {
      const root = await openHeads();
      const argv = dry(f, f.fresh, "--run", RUN, ...APPROVAL);
      const body = await refused(root, ...argv);
      expect(codes(body.errors)).toEqual(["APPROVAL_NOT_APPLICABLE"]);
    },
  );

  // Until CAP-051, which gives --run on the apply its meaning.
  it.each(FORMS)(
    "%s: --run without --dry-run is 1 FLAG_NOT_APPLICABLE",
    async (_name, f) => {
      const root = await openHeads();
      const argv = [...f.argv(put(f.fresh)), ...f.apply(root), ...APPROVAL];
      const body = await refused(root, ...argv, "--run", RUN);
      expect(body.errors).toEqual([
        {
          code: "FLAG_NOT_APPLICABLE",
          message: `--run applies only to ${f.name} --dry-run`,
          field: "run",
          hint: "add --dry-run to record a proposal, or leave out --run",
        },
      ]);
    },
  );

  it.each(FORMS)("%s: --run= is 1 FLAG_VALUE_INVALID", async (_name, f) => {
    const root = await openHeads();
    for (const argv of [
      dry(f, f.fresh),
      [...f.argv(put(f.fresh)), ...f.apply(root)],
    ]) {
      const body = await refused(root, ...argv, "--run=");
      expect(codes(body.errors)).toEqual(["FLAG_VALUE_INVALID"]);
      expect(body.errors[0]?.field).toBe("run");
    }
  });
});

describe("warning order", () => {
  /** A lock left by a process that has exited. */
  function staleLock(root: string): void {
    const { pid } = spawnSync(process.execPath, ["-e", ""]);
    writeFileSync(
      path.join(root, ".capdesk/lock"),
      `{"host":"${io.host}","pid":${String(pid)}}\n`,
    );
  }

  it("policy set: LOCK_BROKEN, the check's own, NO_CHANGE last", async () => {
    const labelled = policyText({
      ...basePolicy(),
      cash: { floor: 0.05, excess_must_be_labelled: true },
    });
    const root = makeBook();
    await apply(root, POLICY, labelled);
    await startRun(root);
    staleLock(root);
    const body = await ok(root, ...dry(POLICY, labelled, "--run", RUN));
    expect(codes(body.warnings)).toEqual([
      "LOCK_BROKEN",
      "EXCESS_LABELS_UNAVAILABLE",
      "NO_CHANGE",
    ]);
  });

  it("instruments set: LOCK_BROKEN, then SLEEVES_UNCHECKED", async () => {
    const root = makeBook();
    await startRun(root);
    staleLock(root);
    const argv = dry(INSTRUMENTS, INSTRUMENTS.fresh, "--run", RUN);
    expect(codes((await ok(root, ...argv)).warnings)).toEqual([
      "LOCK_BROKEN",
      "SLEEVES_UNCHECKED",
    ]);
  });

  it("positions import: LOCK_BROKEN, then CASH_NEGATIVE", async () => {
    const root = await openHeads();
    staleLock(root);
    const argv = dry(IMPORT, csv(cash("A", "-1.00")), "--run", RUN);
    expect(codes((await ok(root, ...argv)).warnings)).toEqual([
      "LOCK_BROKEN",
      "CASH_NEGATIVE",
    ]);
  });
});

describe("text mode", () => {
  const text = async (root: string, argv: string[]) => {
    const r = await run([...argv, "--book", root], io);
    expect(r.code).toBe(0);
    return r.stdout;
  };

  it.each(FORMS)(
    "%s: the text without --run plus one proposal line",
    async (_name, f) => {
      const root = await openHeads();
      for (const input of [f.same(root), f.fresh]) {
        const argv = dry(f, input);
        const without = (await text(root, argv)).split("\n");
        expect(without.join("\n")).not.toContain("proposal:");
        const lines = (await text(root, [...argv, "--run", RUN])).split("\n");
        const p = proposalsOf(root)[0]?.path as string | undefined;
        // policy set: after head and file; import: after head and id.
        const at = f === INSTRUMENTS ? 0 : 2;
        expect(lines[at]).toBe(`proposal: ${p ?? "none"}`);
        expect(lines.toSpliced(at, 1)).toEqual(without);
      }
      expect(proposalsOf(root)).toHaveLength(1);
    },
  );
});

it("the three dry runs in one run: doctor finds nothing", async () => {
  const root = await openHeads();
  for (const [, f] of FORMS) {
    await ok(root, ...dry(f, f.fresh, "--run", RUN));
    await ok(root, "doctor");
  }
  expect(proposalsOf(root).map((p) => p.kind)).toEqual([
    "policy",
    "instruments",
    "positions",
  ]);
});
