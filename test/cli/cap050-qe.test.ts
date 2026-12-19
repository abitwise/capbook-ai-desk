// CAP-050 QE (cap050-qe): proposals through run() where the author's files stop: the
// chain from three dry runs over the verdicts to `run finish` and the applies
// (E-050-2), an import whose --as-of is not the run's (review 5f4b88f7, F1), a
// recorded file changed or deleted by hand, one draft in two runs, a commit that
// fails, and `render` beside criterion 8's `compute`. Synthetic data only.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { addToRun } from "../../src/core/run/commands.js";
import { ledger, snapshot, tempDir } from "../helpers/book.js";
import { ctx, verdictOn } from "../helpers/cap025.js";
import { failingHook } from "../helpers/doctor.js";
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
  refused,
  runJson,
  start,
} from "../helpers/run-book.js";

const RUN = "0001-status";
const APPROVAL = ["--approval", "approved"];

interface Proposal {
  kind: string;
  id: string;
  path: string;
}

function put(text: string): string {
  const file = path.join(tempDir(), "input");
  writeFileSync(file, text);
  return file;
}
const read = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");
const codes = (problems: { code: string }[]) => problems.map((p) => p.code);

async function ok(root: string, ...argv: string[]) {
  const r = await runJson(root, ...argv);
  expect(r.body.errors).toEqual([]);
  expect(r.code).toBe(0);
  return r.body;
}
async function record(root: string, argv: string[], id = RUN) {
  const body = await ok(root, ...argv, "--dry-run", "--run", id);
  return body.data.proposal as Proposal;
}
async function openBook(): Promise<string> {
  const root = importBook();
  expect((await start(root)).code).toBe(0);
  return root;
}
const proposalsOf = (root: string, id = RUN) => manifestOf(root, id).proposals;

const policyArgv = (growth: number) => [
  ...["policy", "set"],
  put(
    policyText({
      ...basePolicy(),
      sleeves: [
        { id: "growth", target: growth },
        { id: "income", target: 1 - growth },
      ],
    }),
  ),
];
const instrumentsArgv = () => [
  ...["instruments", "set"],
  put(listText([gapFree("NEW-A", null)])),
];
const importArgv = (asOf = AS_OF) => [
  ...["positions", "import"],
  put(csv(pos("A", { instrument: "ETF-WORLD" }), cash("A", "5.00"))),
  ...["--account", "A", "--as-of", asOf],
];

describe("E-050-2: proposal, verdict, run finish, apply", () => {
  it("a FAIL on a first policy draft, a PASS on the revision and the other two, a finished run, then the applies of the same ids", async () => {
    const root = await openBook();
    const verdict = (
      gate: string,
      result: "PASS" | "FAIL",
      reasons: string[],
      items: Proposal[],
    ) => {
      const r = addToRun(root, AS_OF, ctx("test verdict"), RUN, "verdicts", {
        ...verdictOn(
          null,
          result,
          reasons,
          items.map(({ kind, id }) => ({ kind, id })),
        ),
        gate,
      });
      expect(r.errors).toEqual([]);
    };

    const draft = await record(root, policyArgv(0.6));
    await ok(root, "doctor");
    verdict("policy-1", "FAIL", ["growth is too high"], [draft]);

    const revised = policyArgv(0.5);
    const policy = await record(root, revised);
    expect(policy.id).not.toBe(draft.id);
    const master = instrumentsArgv();
    const instruments = await record(root, master);
    const rows = importArgv();
    const positions = await record(root, rows);
    const all = [draft, policy, instruments, positions];
    expect(proposalsOf(root)).toEqual(all);
    const bytes = all.map((p) => read(root, p.path));
    await ok(root, "doctor");

    verdict("policy-2", "PASS", [], [policy, instruments, positions]);
    const done = await ok(root, "run", "finish", RUN);
    expect(done.data.status).toBe("finished");
    const closed = manifestOf(root, RUN);
    expect(closed).toMatchObject({ outcome_reasons: [], proposals: all });
    await ok(root, "doctor");

    // Closed first: an apply inside an open run is CAP-051's.
    const applies: [string[], Proposal][] = [
      [revised, policy],
      [master, instruments],
      [[...rows, "--expect-head", headId(root) ?? "none"], positions],
    ];
    for (const [argv, { kind, id }] of applies) {
      await ok(root, ...argv, ...APPROVAL);
      expect(ledger(root).at(-1)).toMatchObject({
        approval: { items: [{ kind, id }] },
      });
    }
    // The run's records outlive the applies, byte for byte.
    expect(manifestOf(root, RUN)).toEqual(closed);
    expect(all.map((p) => read(root, p.path))).toEqual(bytes);
    await ok(root, "doctor");
  });
});

describe("an import's --as-of that is not the run's", () => {
  it.each(["2026-11-20", "2026-11-28"])(
    "%s: recorded, the repeat writes nothing, the run keeps its own",
    async (asOf) => {
      const root = await openBook();
      const argv = importArgv(asOf);
      const p = await record(root, argv);
      expect(read(root, p.path)).toContain(`"as_of": "${asOf}"`);
      expect(manifestOf(root, RUN)).toMatchObject({
        as_of: AS_OF,
        proposals: [p],
      });
      const was = snapshot(root);
      expect(await record(root, argv)).toEqual(p);
      expect(snapshot(root)).toEqual(was);
    },
  );
});

describe("a recorded proposal changed by hand", () => {
  it.each([
    ["changed", (file: string) => writeFileSync(file, "other bytes\n")],
    ["deleted", (file: string) => rmSync(file)],
  ])(
    "%s: the repeat and a new dry run are refused, doctor names the file",
    async (_name, damage) => {
      const root = await openBook();
      const argv = policyArgv(0.6);
      const p = await record(root, argv);
      damage(path.join(root, p.path));
      for (const next of [argv, instrumentsArgv()]) {
        const body = await refused(root, ...next, "--dry-run", "--run", RUN);
        expect(codes(body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
        expect(body.errors).toMatchObject([{ file: p.path }]);
        expect(body.data).not.toHaveProperty("proposal");
      }
      const doctor = await runJson(root, "doctor");
      expect(doctor.code).toBe(2);
      expect(doctor.body.errors).toMatchObject([{ file: p.path }]);
    },
  );
});

it("the same draft in a second run: recorded again under that run, the first run unchanged", async () => {
  const root = await openBook();
  const argv = policyArgv(0.6);
  const first = await record(root, argv);
  await ok(root, "run", "finish", RUN);
  const closed = read(root, `runs/${RUN}/manifest.yaml`);
  expect((await start(root)).code).toBe(0);

  const second = await record(root, argv, "0002-status");
  expect(second).toEqual({
    ...first,
    path: first.path.replace(RUN, "0002-status"),
  });
  expect(read(root, second.path)).toBe(read(root, first.path));
  expect(proposalsOf(root, "0002-status")).toEqual([second]);
  expect(read(root, `runs/${RUN}/manifest.yaml`)).toBe(closed);
});

it("a commit that fails: 1 GIT_FAILED with no data.proposal; the same dry run then gives the recorded proposal and adds nothing", async () => {
  const root = await openBook();
  const n = ledger(root).length;
  const argv = policyArgv(0.6);
  const hook = failingHook(root);
  const r = await runJson(root, ...argv, "--dry-run", "--run", RUN);
  expect(r.code).toBe(1);
  expect(codes(r.body.errors)).toEqual(["GIT_FAILED"]);
  expect(r.body.data).toEqual({});
  expect(ledger(root)).toHaveLength(n + 1);
  rmSync(hook);
  const p = await record(root, argv);
  expect(proposalsOf(root)).toEqual([p]);
  expect(ledger(root)).toHaveLength(n + 1);
});

it.each(["weights", "drift", "caps", "unknowns"])(
  "render %s prints the same after a positions and an instruments proposal",
  async (block) => {
    const root = crit12Book();
    expect((await start(root)).code).toBe(0);
    const render = () =>
      run(["render", block, "--as-of", AS_OF, "--book", root], io);
    const before = await render();
    expect(before.code).toBe(0);
    const file = put(csv(pos("A", { instrument: "EQ-A" }, "99")));
    await record(root, [
      ...["positions", "import", file, "--account", "A", "--as-of", AS_OF],
    ]);
    await record(root, instrumentsArgv());
    expect(await render()).toEqual(before);
  },
);
