// CAP-051: the run checks of a gated apply (ADR-0021 decision 5, ADR-0026 gf-arch13),
// criteria 1 to 14, through run() with DEFAULT_COMMANDS. The proposals come from the
// real dry run with `--run`, the verdicts from addToRun. Every refusal carries the
// NFR-10 compare (files, ledger, HEAD, no lock left). Synthetic data only.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import { readHeads } from "../../src/core/book/versions.js";
import { parseBook } from "../../src/core/model/yaml.js";
import { readManifest } from "../../src/core/run/manifest.js";
import {
  ledger,
  makeBook,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import { add, ID, MANIFEST, verdictOn } from "../helpers/cap025.js";
import { cash, csv, headId, importBook, pos } from "../helpers/import-book.js";
import { gapFree, listText, setList } from "../helpers/instruments.js";
import { ungatedEntries } from "../helpers/ledger-replay.js";
import { basePolicy, policyText } from "../helpers/policy.js";
import {
  io,
  refused,
  runJson,
  start,
  type Envelope,
} from "../helpers/run-book.js";

const APPROVAL = "owner-approval-7c1e";
const YES = ["--approval", APPROVAL];
const IN_RUN = ["--run", ID];
const STATEMENT = "2026-11-27";

interface Form {
  name: string;
  kind: string;
  /** An input the book of `openHeads()` does not hold yet. */
  fresh: string;
  argv(file: string): string[];
  /** The apply's own flags, besides the run and the approval. */
  apply(root: string): string[];
}
const POLICY: Form = {
  name: "policy set",
  kind: "policy",
  fresh: policyText({
    ...basePolicy(),
    drift_band: { abs_pp: 4, rel_pct: 20 },
  }),
  argv: (file) => ["policy", "set", file],
  apply: () => [],
};
const INSTRUMENTS: Form = {
  name: "instruments set",
  kind: "instruments",
  fresh: listText([gapFree("NEW-A", null)]),
  argv: (file) => ["instruments", "set", file],
  apply: () => [],
};
const importAt = (asOf: string): Form => ({
  name: "positions import",
  kind: "positions",
  fresh: csv(pos("A", { instrument: "ETF-EM" }, "3"), cash("A", "7.50")),
  argv: (file) => [
    ...["positions", "import", file, "--account", "A", "--as-of", asOf],
  ],
  apply: (root) => ["--expect-head", headId(root) ?? "none"],
});
const IMPORT = importAt(STATEMENT);
const FORMS = [POLICY, INSTRUMENTS, IMPORT].map((f) => [f.name, f] as const);

/** An input file in a directory of its own; returns its absolute path. */
function put(text: string): string {
  const file = path.join(tempDir(), "input");
  writeFileSync(file, text);
  return file;
}
const read = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");
const codes = (problems: { code: string }[]) => problems.map((p) => p.code);
const apply = (root: string, f: Form, text = f.fresh) => [
  ...f.argv(put(text)),
  ...f.apply(root),
];

async function ok(root: string, ...argv: string[]): Promise<Envelope> {
  const r = await runJson(root, ...argv);
  expect(r.body.errors).toEqual([]);
  expect(r.code).toBe(0);
  return r.body;
}

/** A book with the import master, a policy head and a positions head; no run. */
async function heads(): Promise<string> {
  const root = importBook();
  await ok(root, ...apply(root, POLICY, policyText()), ...YES);
  const rows = csv(pos("A", { instrument: "ETF-WORLD" }), cash("A", "5.00"));
  await ok(root, ...apply(root, IMPORT, rows), ...YES);
  return root;
}
async function open(root: string): Promise<string> {
  expect((await start(root)).body.data.run).toBe(ID);
  return root;
}
const openHeads = async () => open(await heads());

interface Item {
  kind: string;
  id: string;
}
/** Records the dry run's proposal in the run; returns its item. */
async function propose(root: string, f: Form, text = f.fresh): Promise<Item> {
  const argv = [...f.argv(put(text)), "--dry-run", ...IN_RUN];
  const p = (await ok(root, ...argv)).data.proposal as Item;
  expect(p.kind).toBe(f.kind);
  return { kind: p.kind, id: p.id };
}
const judge = (root: string, verdict: "PASS" | "FAIL", ...items: Item[]) =>
  add(root, ID, "verdicts", verdictOn(null, verdict, [], items));

const VERDICT_REQUIRED = {
  code: "VERDICT_REQUIRED",
  message:
    "this write needs a PASS verdict in the run on every item it approves",
  hint: "record the change with --dry-run --run <id>, have Compliance review that proposal, then apply the same file",
};
const RUN_FLAG_REQUIRED = {
  code: "RUN_FLAG_REQUIRED",
  message: "a run is open, so this write needs --run",
  field: "run",
  hint: "pass `--run <id>`, or `capdesk run abandon <id>`",
};

/** The apply in the run is refused: 1 VERDICT_REQUIRED naming `item` and `verdict`. */
async function notPassed(
  root: string,
  argv: string[],
  item: Item,
  verdict: "FAIL" | "none",
) {
  const body = await refused(root, ...argv, ...IN_RUN, ...YES);
  expect(body.errors).toEqual([VERDICT_REQUIRED]);
  expect(body.data).toEqual({ run: ID, items: [{ ...item, verdict }] });
}
/** The apply with no `--run` is refused: 1 RUN_FLAG_REQUIRED naming the open run. */
async function needsRun(root: string, argv: string[]) {
  const body = await refused(root, ...argv);
  expect(body.errors).toEqual([RUN_FLAG_REQUIRED]);
  expect(body.data).toEqual({ run: ID });
  expect(codes(body.warnings)).not.toContain("NO_CHANGE");
}
/** The apply in the run is written, with the run and `item` in its ledger entry. */
async function written(root: string, argv: string[], item: Item) {
  const n = ledger(root).length;
  const body = await ok(root, ...argv, ...IN_RUN, ...YES);
  expect(ledger(root)).toHaveLength(n + 1);
  expect(ledger(root).at(-1)).toMatchObject({
    run: ID,
    approval: { instruction: APPROVAL, items: [item] },
  });
  return body;
}

describe("criteria 1, 2, 3 and 7: the latest verdict on the item decides", () => {
  it.each(FORMS)(
    "%s: none refused, FAIL refused, PASS written",
    async (_name, f) => {
      const root = await openHeads();
      const item = await propose(root, f);
      const argv = apply(root, f);
      await notPassed(root, argv, item, "none");
      judge(root, "PASS", item);
      judge(root, "FAIL", item);
      await notPassed(root, argv, item, "FAIL");
      judge(root, "PASS", item);
      const { data } = await written(root, argv, item);
      if (f !== INSTRUMENTS) expect(data.id).toBe(item.id);
    },
  );

  it("criterion 2: policy set on a book with no policy head stores the version", async () => {
    const root = await open(makeBook());
    const item = await propose(root, POLICY);
    judge(root, "PASS", item);
    const { data } = await written(root, apply(root, POLICY), item);
    expect(read(root, String(data.file))).toBe(read(root, "policy.yaml"));
    expect(readHeads(root)).toMatchObject({ ok: true, policy: item.id });
  });

  it("the three commands in one run: each ledger entry has its PASS (NFR-03)", async () => {
    const root = await openHeads();
    for (const [, f] of FORMS) {
      const item = await propose(root, f);
      judge(root, "PASS", item);
      await written(root, apply(root, f), item);
    }
    const m = readManifest(root, ID);
    if (!m.ok) throw new Error("the manifest");
    const entries = readLedger(root);
    expect(entries.filter((e) => e.run === ID && e.approval)).toHaveLength(3);
    expect(ungatedEntries(entries, new Map([[ID, m.manifest]]))).toEqual([]);
    await ok(root, "doctor");
  });
});

it("criterion 4: a draft edited after the review needs a new verdict", async () => {
  const root = await openHeads();
  judge(root, "PASS", await propose(root, POLICY));
  const edited = policyText({
    ...basePolicy(),
    drift_band: { abs_pp: 3, rel_pct: 20 },
  });
  const dry = await ok(root, ...POLICY.argv(put(edited)), "--dry-run");
  const item = { kind: "policy", id: String(dry.data.id) };
  await notPassed(root, apply(root, POLICY, edited), item, "none");
});

describe("criteria 5, 6 and 10: a gated apply without --run", () => {
  it.each(FORMS)(
    "%s: refused while a run is open, with and without the approval; written with no run open",
    async (_name, f) => {
      const root = await openHeads();
      // A PASS changes nothing here: the flag itself is required.
      judge(root, "PASS", await propose(root, f));
      const argv = apply(root, f);
      await needsRun(root, [...argv, ...YES]);
      await needsRun(root, argv);
      await ok(root, "run", "abandon", ID);
      await ok(root, ...argv, ...YES);
      expect(ledger(root).at(-1)).toMatchObject({ run: null });
    },
  );
});

it("criterion 8: ledger adopt in an open run needs no --run and no verdict, and takes none", async () => {
  const root = await openHeads();
  const strategy = path.join(root, "strategy.md");
  writeFileSync(strategy, "# Strategy\n");
  recordHandEdit(root, "strategy.md");
  writeFileSync(strategy, "# Strategy, edited\n");
  const argv = ["ledger", "adopt", "strategy.md", ...YES];
  expect(codes((await refused(root, ...argv, ...IN_RUN)).errors)).toEqual([
    "FLAG_UNKNOWN",
  ]);
  await ok(root, ...argv);
  expect(ledger(root).at(-1)).toMatchObject({
    command: "ledger adopt",
    run: null,
  });
});

it("criterion 9: no approval and no verdict: APPROVAL_REQUIRED alone, then VERDICT_REQUIRED alone", async () => {
  const root = await openHeads();
  const item = await propose(root, POLICY);
  const argv = apply(root, POLICY);
  const body = await refused(root, ...argv, ...IN_RUN);
  expect(codes(body.errors)).toEqual(["APPROVAL_REQUIRED"]);
  await notPassed(root, argv, item, "none");
});

describe("criteria 11 and 12: a file equal to the head", () => {
  async function same() {
    const root = await openHeads();
    const h = readHeads(root);
    const id = h.ok ? String(h.policy) : "";
    const file = `policy/0001-${id.slice(7, 23)}.yaml`;
    return { root, argv: apply(root, POLICY, read(root, file)) };
  }

  it("criterion 11: exit 0 with 1 NO_CHANGE, no verdict needed, nothing written", async () => {
    const { root, argv } = await same();
    const text = "approval-found-nowhere-51b2";
    const was = snapshot(root);
    const body = await ok(root, ...argv, ...IN_RUN, "--approval", text);
    expect(codes(body.warnings)).toEqual(["NO_CHANGE"]);
    expect(snapshot(root)).toEqual(was);
    for (const rel of Object.keys(was.files)) {
      if (!rel.endsWith("/")) expect(read(root, rel)).not.toContain(text);
    }
  });

  it("criterion 12: APPROVAL_REQUIRED and RUN_FLAG_REQUIRED win over NO_CHANGE", async () => {
    const { root, argv } = await same();
    const body = await refused(root, ...argv, ...IN_RUN);
    expect(codes(body.errors)).toEqual(["APPROVAL_REQUIRED"]);
    expect(codes(body.warnings)).not.toContain("NO_CHANGE");
    await needsRun(root, [...argv, ...YES]);
  });
});

it("criterion 13: instruments set writes the same unknowns.yaml with and without --run", async () => {
  const x = makeBook();
  expect(setList(x, [gapFree("A", null)]).ok).toBe(true);
  const y = tempDir();
  cpSync(x, y, { recursive: true });
  const text = listText([gapFree("A"), gapFree("B", null)]);
  await open(x);
  const item = await propose(x, INSTRUMENTS, text);
  judge(x, "PASS", item);
  await written(x, apply(x, INSTRUMENTS, text), item);
  await ok(y, ...apply(y, INSTRUMENTS, text), ...YES);
  expect(ledger(y).at(-1)).toMatchObject({ run: null });

  const unknowns = (root: string) => {
    const bytes = read(root, "unknowns.yaml");
    const seq = Number(ledger(root).at(-1)?.seq);
    const parsed = parseBook(bytes);
    expect(parsed.ok && parsed.value).toMatchObject([
      {
        subject: "instrument:B",
        field: "sleeve",
        raised_in: "instruments set",
        first_seen: seq,
      },
    ]);
    expect(parsed.ok && parsed.value).toHaveLength(1);
    expect(bytes).not.toContain(ID);
    return { bytes, seq: `"first_seen": ${String(seq)}` };
  };
  const inX = unknowns(x);
  const inY = unknowns(y);
  expect(inX.seq).not.toBe(inY.seq);
  expect(inY.bytes.split(inY.seq)).toHaveLength(2);
  expect(inY.bytes.replace(inY.seq, inX.seq)).toBe(inX.bytes);
});

describe("criterion 14: a run folder made by hand hides no open run", () => {
  it.each(["0002-status", "0001-update", "9999-status"])(
    "an empty runs/%s: RUN_FLAG_REQUIRED names the open run",
    async (folder) => {
      const root = await openHeads();
      mkdirSync(path.join(root, "runs", folder));
      await needsRun(root, [...apply(root, POLICY), ...YES]);
    },
  );

  it("a finished run under an empty folder: written with no verdict", async () => {
    const root = await openHeads();
    await ok(root, "run", "finish", ID);
    mkdirSync(path.join(root, "runs/0002-status"));
    await ok(root, ...apply(root, POLICY), ...YES);
  });

  it("the latest manifest edited by hand: refused", async () => {
    const root = await openHeads();
    const text = read(root, MANIFEST);
    const edited = text.replace('"status": "open"', '"status": "finished"');
    expect(edited).not.toBe(text);
    writeFileSync(path.join(root, MANIFEST), edited);
    const body = await refused(root, ...apply(root, POLICY), ...YES);
    expect(body.errors).toMatchObject([
      { code: "FILE_MODIFIED", file: MANIFEST },
    ]);
  });
});

describe("--run naming a run that is not open", () => {
  it.each(FORMS)(
    "%s: RUN_NOT_FOUND, then RUN_NOT_OPEN, with data.run",
    async (_name, f) => {
      const root = await openHeads();
      const argv = apply(root, f);
      const fails = async (id: string, code: string) => {
        const body = await refused(root, ...argv, "--run", id, ...YES);
        expect(body.errors).toMatchObject([{ code, field: "run" }]);
        expect(body.errors).toHaveLength(1);
        expect(body.data).toEqual({ run: id });
      };
      await fails("../x", "RUN_NOT_FOUND");
      await fails("0009-status", "RUN_NOT_FOUND");
      judge(root, "PASS", await propose(root, f));
      await ok(root, "run", "abandon", ID);
      await fails(ID, "RUN_NOT_OPEN");
    },
  );
});

it("an import whose --as-of is not the run's: recorded, and its PASS covers that date only", async () => {
  const root = await openHeads();
  const other = importAt("2026-11-28");
  const item = await propose(root, other);
  judge(root, "PASS", item);
  const dry = await ok(root, ...IMPORT.argv(put(IMPORT.fresh)), "--dry-run");
  const runs = { kind: "positions", id: String(dry.data.id) };
  expect(runs.id).not.toBe(item.id);
  await notPassed(root, apply(root, IMPORT), runs, "none");
  await written(root, apply(root, other), item);
});

describe("text mode", () => {
  const text = async (root: string, code: number, argv: string[]) => {
    const r = await run([...argv, "--book", root], io);
    expect(r.code).toBe(code);
    return r;
  };

  it.each(FORMS)(
    "%s: a refusal names the run and the item; a write prints the same text as without --run",
    async (_name, f) => {
      const root = await openHeads();
      const item = await propose(root, f);
      const argv = [...apply(root, f), ...YES];
      const noFlag = await text(root, 2, argv);
      expect(noFlag.stdout).toBe("");
      expect(noFlag.stderr).toContain("RUN_FLAG_REQUIRED");
      expect(noFlag.stderr.endsWith(`\n  run: ${ID}\n`)).toBe(true);
      const none = await text(root, 2, [...argv, ...IN_RUN]);
      expect(none.stdout).toBe("");
      expect(none.stderr).toContain("VERDICT_REQUIRED");
      expect(
        none.stderr.endsWith(
          `\n  run: ${ID}\n  item: ${item.kind} ${item.id}, verdict: none\n`,
        ),
      ).toBe(true);

      judge(root, "PASS", item);
      const copy = tempDir();
      cpSync(root, copy, { recursive: true });
      await ok(copy, "run", "abandon", ID);
      // The abandon is one ledger entry, the only difference in the text.
      const seq = ledger(copy).length + 1;
      const without = await text(copy, 0, argv);
      const within = await text(root, 0, [...argv, ...IN_RUN]);
      expect(within.stdout).toBe(
        without.stdout.replace(
          `ledger entry: ${String(seq)}\n`,
          `ledger entry: ${String(seq - 1)}\n`,
        ),
      );
      expect(within.stderr).toBe(without.stderr);
    },
  );

  it("a refusal of another check prints no run line", async () => {
    const root = await openHeads();
    const argv = [...apply(root, POLICY), ...IN_RUN];
    expect((await text(root, 2, argv)).stderr).not.toContain("  run: ");
  });
});
