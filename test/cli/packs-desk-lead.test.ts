// CAP-028: the Desk Lead's pack through run() with the shipped builders. Criteria 1,
// 2, 4, 5 and 8, the unknowns limit, a refused read and a broken ledger. Golden
// files in test/fixtures/context/, checked by hand. Synthetic data only.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { makeBook, snapshot } from "../helpers/book.js";
import {
  assertLabelled,
  contextArgs,
  DIGEST,
  goldenPack,
  openRun,
  packOf,
  PROFILE,
  putUnknowns,
  sectionsOf,
  setUpBook,
  unknownsOf,
} from "../helpers/cap028.js";
import {
  AS_OF,
  before,
  close,
  computeBook,
  inst,
  policyOf,
  pos,
} from "../helpers/compute-book.js";
import { assertDeterministic } from "../helpers/determinism.js";
import { runJson } from "../helpers/run-book.js";

const ROLE = "desk-lead";
const BIN = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const NO_POLICY = "Not available: no policy version yet.";
const NO_POSITIONS = "Not available: no position version yet.";

/** The lines of the pack's inbox section after its heading, without empty ones. */
const inboxOf = (pack: string) =>
  (sectionsOf(pack).get("inbox") ?? "")
    .split("\n")
    .slice(2)
    .filter((l) => l !== "");
const counts = (pack: string) =>
  inboxOf(pack).filter((l) => !l.startsWith("|"));
/** The Subject cell of each unknown the section lists. */
const subjects = (section: string | undefined) =>
  [...(section ?? "").matchAll(/^\| [0-9a-f]{16} \| ([^|]+) \|/gm)].map(
    (m) => m[1],
  );

/** Holdings with a close of the given value each; null has none. */
const heldBook = (closes: Record<string, string | null>) =>
  computeBook({
    instruments: Object.keys(closes).map((id) => inst(id, "equity")),
    positions: Object.keys(closes).map((id) => pos(id, "1000")),
    policy: policyOf([["equity", 1]]),
    prices: {
      [before(1)]: {
        closes: Object.entries(closes).flatMap(([id, v]) =>
          v === null ? [] : [close(id, v)],
        ),
        fx: [],
      },
    },
  });

describe("criterion 1: the example book after setup", () => {
  it("equals its golden, within 12 KiB, with no position row", async () => {
    const root = setUpBook();
    const was = snapshot(root);
    const pack = await packOf(root, ROLE, "status");
    expect(pack).toBe(goldenPack("desk-lead-example"));
    expect(Buffer.byteLength(pack)).toBeLessThanOrEqual(12288);
    for (const held of ["DEMO-", "EQ-WORLD", "BOND-EUR-GOV", "61250", "7740"])
      expect(pack).not.toContain(held);
    expect(pack).toContain(DIGEST);
    expect(pack).toContain(PROFILE);
    assertLabelled(pack);
    expect(snapshot(root)).toEqual(was);
  });

  it.each(["setup", "update"])(
    "%s gives the status pack but for the front matter's workflow",
    async (workflow) => {
      expect(await packOf(setUpBook(), ROLE, workflow)).toBe(
        goldenPack("desk-lead-example").replace(
          '"workflow": "status"',
          `"workflow": "${workflow}"`,
        ),
      );
    },
  );

  it("NFR-01: the same bytes across the matrix on the built bin", () => {
    const runs = assertDeterministic(process.execPath, [
      ...[BIN, ...contextArgs(ROLE, "status"), "--book", setUpBook()],
    ]);
    expect(runs[0]?.stdout.toString()).toBe(goldenPack("desk-lead-example"));
  }, 60_000);
});

describe("criterion 2: the inbox", () => {
  it("lists exactly the 2 open unknowns, and 1 never-priced holding", async () => {
    const root = heldBook({ "EQ-A": "10.00", "EQ-B": null });
    putUnknowns(root, unknownsOf(2));
    const pack = await packOf(root, ROLE, "status");
    expect(counts(pack)).toEqual(["Open unknowns: 2", "Unvalued holdings: 1"]);
    expect(subjects(sectionsOf(pack).get("inbox"))).toEqual([
      "instrument:EQ-1",
      "instrument:EQ-2",
    ]);
  });

  it("counts a FIGURE_OUT_OF_RANGE row too", async () => {
    const root = heldBook({
      "EQ-A": "10.00",
      "EQ-B": null,
      "EQ-C": `1${"0".repeat(22)}`,
    });
    const read = await runJson(root, "compute", "--as-of", AS_OF);
    const { unvalued } = read.body.data as {
      unvalued: { positions: { reason: string }[] };
    };
    expect(unvalued.positions.map((p) => p.reason).sort()).toEqual([
      "FIGURE_OUT_OF_RANGE",
      "PRICE_NEVER",
    ]);
    expect(counts(await packOf(root, ROLE, "status"))).toContain(
      "Unvalued holdings: 2",
    );
  });

  it.each([0, 1, 10, 11])("%i open unknowns", async (n) => {
    const root = makeBook();
    putUnknowns(root, unknownsOf(n));
    const pack = await packOf(root, ROLE);
    const listed = unknownsOf(n).map((u) => u.subject);
    const own = sectionsOf(pack).get("open-unknowns");
    expect(counts(pack)).toEqual([
      `Open unknowns: ${n}`,
      NO_POLICY,
      NO_POSITIONS,
      ...(n > 10
        ? ["The open unknowns are listed in the section Open unknowns."]
        : []),
    ]);
    expect(subjects(sectionsOf(pack).get("inbox"))).toEqual(
      n > 10 ? [] : listed,
    );
    expect(own === undefined).toBe(n <= 10);
    if (n > 10) expect(subjects(own)).toEqual(listed);
  });
});

describe("criteria 4 and 5: a missing head", () => {
  it("a fresh book equals its golden: 0 unknowns, the two fixed lines, policy first", async () => {
    const pack = await packOf(makeBook(), ROLE);
    expect(pack).toBe(goldenPack("desk-lead-fresh"));
    expect(inboxOf(pack)).toEqual([
      "Open unknowns: 0",
      NO_POLICY,
      NO_POSITIONS,
    ]);
    assertLabelled(pack);
  });

  it("a policy and no positions: the one line, and the unknowns count", async () => {
    const root = computeBook({
      instruments: [inst("EQ-A", "equity")],
      policy: policyOf([["equity", 1]]),
    });
    const pack = await packOf(root, ROLE);
    expect(counts(pack)).toEqual(["Open unknowns: 3", NO_POSITIONS]);
    expect(pack).toContain('\n"prices": null\n');
  });
});

describe("a fault in a file the pack reads", () => {
  it("a damaged prices file refuses the pack with compute's own error", async () => {
    const root = setUpBook();
    writeFileSync(path.join(root, "prices", `${AS_OF}.yaml`), "closes: [\n");
    const computed = await runJson(root, "compute", "--as-of", AS_OF);
    expect(computed.body.errors).toHaveLength(1);
    const r = await runJson(root, ...contextArgs(ROLE, "status"));
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual(computed.body.errors);
    expect(r.body.data).toEqual(computed.body.data);
  });

  it("a changed digest refuses the pack, with --run too, and nothing is stored", async () => {
    const root = setUpBook();
    const run = await openRun(root, "status");
    const file = "reports/strategy-digest/2026-11-27-0001.md";
    writeFileSync(path.join(root, file), `${DIGEST}more\n`);
    const was = snapshot(root);
    for (const extra of [[], ["--run", run]]) {
      const r = await runJson(root, ...contextArgs(ROLE, "status"), ...extra);
      expect(r.code).toBe(2);
      expect(r.body.errors).toMatchObject([{ code: "FILE_MODIFIED", file }]);
    }
    expect(snapshot(root)).toEqual(was);
  });

  it("a broken ledger without --run exits 0 with the fixed lines", async () => {
    const root = setUpBook();
    writeFileSync(path.join(root, ".capdesk/ledger.jsonl"), "{}\n");
    const r = await runJson(root, ...contextArgs(ROLE, "status"));
    expect(r.code).toBe(0);
    expect(r.body.warnings.length).toBeGreaterThan(0);
    const sections = sectionsOf(String(r.body.data.pack));
    expect(sections.get("strategy-digest")).toContain(
      "\n\nNot available: the ledger is broken, so the current strategy digest is not known.\n\n",
    );
    expect(sections.get("owner-profile")).toContain(
      "\n\nNot available: the ledger is broken, so the current owner profile is not known.\n\n",
    );
  });
});
