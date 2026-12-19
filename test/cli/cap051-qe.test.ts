// CAP-051 QE: gaps in the tests of the two run checks, each found by a mutation or by
// the routing's attack list. A verdict that names several items, a PASS from another
// run, an instruments PASS on an older merge, the lock warning on a refusal, and more
// than one path fault beside a missing verdict; the text of the other run refusals,
// and the replay helper on a FAIL. Synthetic data only.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { HOST, ledger, snapshot, tempDir } from "../helpers/book.js";
import {
  add,
  ctx,
  hashOf,
  ID,
  openBook,
  verdictOn,
} from "../helpers/cap025.js";
import { cash, csv, importBook, pos } from "../helpers/import-book.js";
import { gapFree, listText } from "../helpers/instruments.js";
import { ungatedEntries } from "../helpers/ledger-replay.js";
import { policyText } from "../helpers/policy.js";
import { io, refused, runJson, start } from "../helpers/run-book.js";

interface Item {
  kind: string;
  id: string;
}
const YES = ["--approval", "owner-approval-51qe"];
const IN_RUN = ["--run", ID];

function put(text: string): string {
  const file = path.join(tempDir(), "input");
  writeFileSync(file, text);
  return file;
}
const policySet = () => ["policy", "set", put(policyText())];
const instrumentsSet = (id: string) => [
  ...["instruments", "set", put(listText([gapFree(id, null)]))],
];
const importSet = () => [
  ...["positions", "import"],
  put(csv(pos("A", { instrument: "ETF-WORLD" }), cash("A", "5.00"))),
  ...["--account", "A", "--as-of", "2026-11-27"],
];

async function ok(root: string, ...argv: string[]) {
  const r = await runJson(root, ...argv);
  expect(r.body.errors).toEqual([]);
  expect(r.code).toBe(0);
  return r.body;
}
/** A book with a master and the run 0001-status open; no policy or positions head. */
async function openRunBook(): Promise<string> {
  const root = importBook();
  expect((await start(root)).body.data.run).toBe(ID);
  return root;
}
async function propose(root: string, argv: string[], run = ID): Promise<Item> {
  const body = await ok(root, ...argv, "--dry-run", "--run", run);
  const { kind, id } = body.data.proposal as Item;
  return { kind, id };
}
const judge = (root: string, verdict: "PASS" | "FAIL", items: Item[]) =>
  add(root, ID, "verdicts", verdictOn(null, verdict, [], items));
const latest = (item: Item, verdict: string, run = ID) => ({
  run,
  items: [{ ...item, verdict }],
});

describe("a verdict that names several items, as a setup gate's does", () => {
  it("its FAIL revokes the PASS of every item, and its PASS covers every item", async () => {
    const root = await openRunBook();
    const applies = [
      policySet(),
      instrumentsSet("NEW-A"),
      [...importSet(), "--expect-head", "none"],
    ];
    const items = [
      await propose(root, policySet()),
      await propose(root, instrumentsSet("NEW-A")),
      await propose(root, importSet()),
    ];
    judge(root, "PASS", items);
    judge(root, "FAIL", items);
    for (const [i, argv] of applies.entries()) {
      const body = await refused(root, ...argv, ...IN_RUN, ...YES);
      expect(body.errors).toMatchObject([{ code: "VERDICT_REQUIRED" }]);
      expect(body.data).toEqual(latest(items[i] as Item, "FAIL"));
    }
    judge(root, "PASS", items);
    for (const [i, argv] of applies.entries()) {
      await ok(root, ...argv, ...IN_RUN, ...YES);
      expect(ledger(root).at(-1)).toMatchObject({
        run: ID,
        approval: { items: [items[i]] },
      });
    }
  });
});

it("a PASS on the same bytes in an earlier run does not count in the open run", async () => {
  const root = await openRunBook();
  const item = await propose(root, policySet());
  judge(root, "PASS", [item]);
  await ok(root, "run", "abandon", ID);
  const second = String((await start(root)).body.data.run);
  expect(second).not.toBe(ID);
  expect(await propose(root, policySet(), second)).toEqual(item);
  const body = await refused(root, ...policySet(), "--run", second, ...YES);
  expect(body.errors).toMatchObject([{ code: "VERDICT_REQUIRED" }]);
  expect(body.data).toEqual(latest(item, "none", second));
  const old = await refused(root, ...policySet(), ...IN_RUN, ...YES);
  expect(old.errors).toMatchObject([{ code: "RUN_NOT_OPEN" }]);
});

it("instruments set: a PASS on a merge with an older master does not cover the new merge", async () => {
  const root = await openRunBook();
  const a = await propose(root, instrumentsSet("NEW-A"));
  const b = await propose(root, instrumentsSet("NEW-B"));
  judge(root, "PASS", [a, b]);
  await ok(root, ...instrumentsSet("NEW-B"), ...IN_RUN, ...YES);
  const body = await refused(
    root,
    ...instrumentsSet("NEW-A"),
    ...IN_RUN,
    ...YES,
  );
  expect(body.errors).toMatchObject([{ code: "VERDICT_REQUIRED" }]);
  const merged = await propose(root, instrumentsSet("NEW-A"));
  expect(merged.id).not.toBe(a.id);
  expect(body.data).toEqual(latest(merged, "none"));
});

describe("what a refusal of a run check keeps", () => {
  /** Leaves the lock of a process that has exited, as a crash does. */
  const staleLock = (root: string) => {
    const { pid } = spawnSync(process.execPath, ["-e", ""]);
    writeFileSync(
      path.join(root, ".capdesk/lock"),
      `{"host":"${HOST}","pid":${String(pid)}}\n`,
    );
  };

  it.each([
    ["RUN_FLAG_REQUIRED", []],
    ["RUN_NOT_FOUND", ["--run", "0009-status"]],
    ["VERDICT_REQUIRED", IN_RUN],
  ])("%s keeps the LOCK_BROKEN warning", async (code, flags) => {
    const root = await openRunBook();
    const was = snapshot(root);
    staleLock(root);
    const r = await runJson(root, ...policySet(), ...flags, ...YES);
    expect(r.code).toBe(2);
    expect(r.body.errors).toMatchObject([{ code }]);
    expect(r.body.warnings).toMatchObject([{ code: "LOCK_BROKEN" }]);
    expect(snapshot(root)).toEqual(was);
  });

  it("every path fault of the change set, and the warning, in place of VERDICT_REQUIRED", async () => {
    const root = await openBook();
    const was = snapshot(root);
    staleLock(root);
    const bytes = new TextEncoder().encode("a: 1\n");
    const r = applyChanges(
      root,
      {
        ...ctx("test gated"),
        run: ID,
        approval: {
          input: { text: "yes" },
          items: () => [{ kind: "policy", id: hashOf("a: 1\n") }],
        },
      },
      () =>
        new Map([
          ["../one.txt", bytes],
          ["../two.txt", bytes],
        ]),
    );
    expect(r).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED" }, { code: "PATH_REFUSED" }],
      warnings: [{ code: "LOCK_BROKEN" }],
    });
    expect(snapshot(root)).toEqual(was);
  });
});

it("text mode: RUN_NOT_FOUND and RUN_NOT_OPEN print no run line (docs/commands.md)", async () => {
  const root = await openRunBook();
  await ok(root, "run", "abandon", ID);
  for (const [id, code] of [
    ["0009-status", "RUN_NOT_FOUND"],
    [ID, "RUN_NOT_OPEN"],
  ] as const) {
    const argv = [...policySet(), "--run", id, ...YES, "--book", root];
    const r = await run(argv, io);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain(code);
    expect(r.stderr).not.toContain("  run: ");
  }
});

it("the replay helper lists a gated entry whose item has only a FAIL in its run", async () => {
  const root = await openRunBook();
  const item = await propose(root, policySet());
  judge(root, "PASS", [item]);
  await ok(root, ...policySet(), ...IN_RUN, ...YES);
  const entries = readLedger(root);
  const only = (verdict: "PASS" | "FAIL") =>
    new Map([[ID, { verdicts: [verdictOn(null, verdict, [], [item])] }]]);
  expect(ungatedEntries(entries, only("PASS"))).toEqual([]);
  expect(ungatedEntries(entries, only("FAIL"))).toEqual([entries.at(-1)]);
});
