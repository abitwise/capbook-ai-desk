// CAP-046: `render stale` and `render inbox` through run() with DEFAULT_COMMANDS.
// Criteria 3 to 7, 12 to 15, 19 and 21, and owner decision D-046-1 (the inbox counts
// FIGURE_OUT_OF_RANGE too). Dates, ages and refs are compared with `compute --json`
// on the same book and as-of. The golden and determinism loops over every kind are
// in render-golden.test.ts. Synthetic ids and values only.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import type { ComputeData } from "../../src/core/compute/figures.js";
import {
  readHeads,
  STATE_YAML,
  stateYaml,
} from "../../src/core/book/versions.js";
import { serializeVersion } from "../../src/core/positions/version.js";
import { makeBook } from "../helpers/book.js";
import {
  AS_OF,
  before,
  cashRow,
  close,
  computeBook,
  exampleBook,
  inst,
  policyOf,
  pos,
  rate,
  versionOf,
  type BookSpec,
} from "../helpers/compute-book.js";
import { testWrite } from "../helpers/doctor.js";
import { io, refused, runJson, type Envelope } from "../helpers/run-book.js";

const KINDS = ["stale", "inbox"] as const;
const REFS = {
  stale: ["policy", "positions", "prices"],
  inbox: ["policy", "positions", "prices", "unknowns"],
};

interface RenderData {
  kind: string;
  refs: Record<string, string>;
  body: string;
  block: string;
}

async function render(root: string, kind: string, asOf = AS_OF) {
  const r = await runJson(root, "render", kind, "--as-of", asOf);
  expect(r.code).toBe(0);
  return { ...r.body, data: r.body.data as unknown as RenderData };
}

async function compute(root: string, asOf = AS_OF) {
  const r = await runJson(root, "compute", "--as-of", asOf);
  expect(r.code).toBe(0);
  return { ...r.body, data: r.body.data as unknown as ComputeData };
}

const bodyLines = (block: string) => block.split("\n").slice(1, -2);

/** The rows of the table whose header starts with `| <first> |`, as cells. */
function rows(block: string, first: string): string[][] {
  const all = bodyLines(block);
  const at = all.findIndex((l) => l.startsWith(`| ${first} |`));
  if (at === -1) return [];
  const end = all.indexOf("", at);
  return all
    .slice(at + 2, end === -1 ? undefined : end)
    .map((l) => l.slice(2, -2).split(" | "));
}

const status = (e: { stale: boolean }) => (e.stale ? "stale" : "ok");

/** computeBook with each account's own `as_of`, the policy head kept. */
function bookWithDates(spec: BookSpec, dates: Record<string, string>): string {
  const root = computeBook({ ...spec, positions: undefined, cash: undefined });
  const v = versionOf(spec.positions ?? [], spec.cash ?? []);
  const { id, bytes } = serializeVersion({
    ...v,
    accounts: v.accounts.map(({ account }) => ({
      account,
      as_of: dates[account] as string,
    })),
  });
  const heads = readHeads(root);
  if (!heads.ok) throw new Error("bookWithDates: no heads");
  testWrite(root, {
    [`positions/0001-${id.slice(7, 23)}.yaml`]: bytes,
    [STATE_YAML]: stateYaml({ policy: heads.policy, positions: id }),
  });
  return root;
}

/** Closes, rates and accounts that are ok, stale and missing. */
const mixedBook = () =>
  bookWithDates(
    {
      instruments: [
        inst("FUND-OK", "core"),
        inst("FUND-OLD", "core"),
        inst("FUND-NONE", "core"),
        inst("FUND-USD", "core", "USD"),
        inst("FUND-JPY", "core", "JPY"),
      ],
      positions: [
        pos("FUND-OK", "1"),
        pos("FUND-OLD", "1"),
        pos("FUND-NONE", "1"),
        pos("FUND-USD", "1", "A", "1.00", "USD"),
        pos("FUND-NONE", "2", "B"),
        pos("FUND-JPY", "1", "B", "1.00", "JPY"),
      ],
      cash: [
        cashRow("10.00", "GBP"),
        cashRow("10", "JPY"),
        cashRow("10.00", "CHF", "B"),
      ],
      policy: policyOf([["core", 1]]),
      prices: {
        [before(9)]: { closes: [], fx: [rate("USD", "0.9")] },
        [before(8)]: { closes: [close("FUND-OLD", "10.00")], fx: [] },
        [before(7)]: {
          closes: [close("FUND-OK", "10.00")],
          fx: [rate("GBP", "1.1")],
        },
        [before(1)]: {
          closes: [
            close("FUND-USD", "10.00", "USD"),
            close("FUND-JPY", "1000", "JPY"),
          ],
          fx: [],
        },
      },
    },
    { A: "2026-10-13", B: "2026-10-12" },
  );

describe("render stale", () => {
  it("criteria 3, 4, 13 and 19: ok, stale and missing rows are compute's, and equal the golden", async () => {
    const root = mixedBook();
    const { data } = await render(root, "stale");
    expect(data.block).toBe(
      readFileSync(
        new URL("../fixtures/render/stale-mixed.golden.md", import.meta.url),
        "utf8",
      ),
    );
    const closes = rows(data.block, "Instrument");
    expect(closes).toEqual([
      ["FUND-JPY", before(1), "1", "ok"],
      ["FUND-NONE", "none", "none", "missing"],
      ["FUND-OK", before(7), "7", "ok"],
      ["FUND-OLD", before(8), "8", "stale"],
      ["FUND-USD", before(1), "1", "ok"],
    ]);
    const rates = rows(data.block, "Rate");
    expect(rates).toEqual([
      ["CHF/EUR", "none", "none", "missing"],
      ["GBP/EUR", before(7), "7", "ok"],
      ["JPY/EUR", "none", "none", "missing"],
      ["USD/EUR", before(9), "9", "stale"],
    ]);
    const accounts = rows(data.block, "Account");
    expect(accounts).toEqual([
      ["A", "2026-10-13", "45", "ok"],
      ["B", "2026-10-12", "46", "stale"],
    ]);

    const { data: c } = await compute(root);
    const dated = (r: string[][]) => r.filter((x) => x[3] !== "missing");
    expect(dated(closes)).toEqual(
      c.prices.closes.map((e) => [
        e.instrument,
        e.date,
        String(e.age),
        status(e),
      ]),
    );
    expect(dated(rates)).toEqual(
      c.prices.fx.map((e) => [
        `${e.base}/${e.quote}`,
        e.date,
        String(e.age),
        status(e),
      ]),
    );
    expect(accounts).toEqual(
      c.accounts.map((e) => [e.account, e.as_of, String(e.age), status(e)]),
    );
    const never = c.unvalued.positions.filter(
      (p) => p.reason === "PRICE_NEVER",
    );
    expect(never).toHaveLength(2);
    expect(closes.filter((x) => x[3] === "missing").map((x) => x[0])).toEqual([
      ...new Set(never.map((p) => p.instrument)),
    ]);
  });

  it("criterion 21: an account dated after the as-of shows compute's negative age, ok, and nothing is refused", async () => {
    const root = exampleBook();
    const asOf = before(2);
    const { data: c } = await compute(root, asOf);
    expect(c.accounts.map((a) => [a.age, a.stale])).toEqual([
      [-2, false],
      [-2, false],
    ]);
    const { data } = await render(root, "stale", asOf);
    expect(rows(data.block, "Account")).toEqual([
      ["DEMO-A-0001", AS_OF, "-2", "ok"],
      ["DEMO-B-0002", AS_OF, "-2", "ok"],
    ]);
  });
});

describe("render inbox", () => {
  /** Two gaps (country and currency of OWN) and one holding with no price (NP). */
  const inboxBook = () => {
    const full = { sector: { a: 1 }, country: { a: 1 }, currency: { EUR: 1 } };
    return computeBook({
      instruments: [
        { ...inst("OWN", "core"), exposures: { sector: { a: 1 } } },
        { ...inst("NP", "core"), exposures: full },
      ],
      positions: [pos("OWN", "1"), pos("NP", "1")],
      policy: policyOf([["core", 1]]),
      prices: { [before(1)]: { closes: [close("OWN", "10.00")], fx: [] } },
    });
  };

  it("criteria 5 and 6: 2 open unknowns and 1 unvalued holding; priced, 0, and unknowns.yaml is unchanged", async () => {
    const root = inboxBook();
    const file = path.join(root, "unknowns.yaml");
    const was = readFileSync(file);
    const a = await render(root, "inbox");
    expect(bodyLines(a.data.block)).toEqual([
      "| Inbox | Count |",
      "| --- | --- |",
      "| Open unknowns | 2 |",
      "| Unvalued holdings | 1 |",
    ]);
    expect(a.data.block.split("\n")[0]).toMatch(
      /^<!-- capdesk:begin v=1 block=inbox as-of=2026-11-27 policy=\S+ positions=\S+ prices=\S+ unknowns=\S+ body=\S+ -->$/,
    );
    const set = await runJson(
      root,
      ...["prices", "set", "NP", "20.00", "--date", AS_OF],
      ...["--currency", "EUR"],
    );
    expect(set.code).toBe(0);
    const b = await render(root, "inbox");
    expect(rows(b.data.block, "Inbox")).toEqual([
      ["Open unknowns", "2"],
      ["Unvalued holdings", "0"],
    ]);
    expect(readFileSync(file).equals(was)).toBe(true);
  });

  it("D-046-1: PRICE_NEVER, FX_NEVER and FIGURE_OUT_OF_RANGE all count, as coverage's M - N", async () => {
    const root = computeBook({
      instruments: [
        inst("A", "equity"),
        inst("B", "equity"),
        inst("C", "equity", "USD"),
        inst("D", "equity"),
      ],
      positions: [
        pos("A", "1"),
        pos("B", "2"),
        pos("C", "3", "A", "1.00", "USD"),
        pos("D", "4"),
      ],
      cash: [cashRow("100"), cashRow("50", "USD")],
      policy: policyOf([["equity", 1]]),
      prices: {
        [before(2)]: {
          closes: [
            close("A", "10.00"),
            close("C", "5.00", "USD"),
            close("D", "10000000000000000000000"),
          ],
          fx: [],
        },
      },
    });
    const { data } = await render(root, "inbox");
    expect(rows(data.block, "Inbox")[1]).toEqual(["Unvalued holdings", "4"]);
    const { data: c } = await compute(root);
    expect(
      [...c.unvalued.positions, ...c.unvalued.cash].map((r) => r.reason),
    ).toEqual(["PRICE_NEVER", "FX_NEVER", "FIGURE_OUT_OF_RANGE", "FX_NEVER"]);
    expect(c.coverage.holdings - c.coverage.valued).toBe(4);
    expect((await render(root, "coverage")).data.block).toContain(
      "\nValuation coverage: valued 2 of 6 holdings",
    );
  });
});

describe.each(KINDS)("render %s: refs, refusals and warnings", (kind) => {
  it("criteria 12 and 13: data, the text-mode block and compute's refs", async () => {
    const root = exampleBook();
    const { data } = await render(root, kind);
    expect(Object.keys(data).sort()).toEqual(["block", "body", "kind", "refs"]);
    expect(data.kind).toBe(kind);
    expect(Object.keys(data.refs)).toEqual(REFS[kind]);
    const text = await run(
      ["render", kind, "--book", root, "--as-of", AS_OF],
      io,
    );
    expect(text.code).toBe(0);
    expect(text.stdout).toBe(data.block);
    const begin = data.block.split("\n")[0] ?? "";
    for (const [k, v] of Object.entries(data.refs)) {
      expect(begin).toContain(` ${k}=${v} `);
    }
    const { policy, positions, prices } = data.refs;
    expect({ policy, positions, prices }).toEqual(
      (await compute(root)).data.inputs,
    );
  });

  it("criterion 7: a book fresh from init lists both missing heads", async () => {
    const body = await refused(makeBook(), "render", kind);
    expect(body.errors.map((e) => e.code)).toEqual([
      "POLICY_HEAD_NONE",
      "POSITIONS_HEAD_NONE",
    ]);
    expect(body.data).toEqual({});
  });

  it("criterion 14: one changed byte in the head is 1 FILE_MODIFIED; the file gone, 1 FILE_MISSING", async () => {
    const root = exampleBook();
    const [name] = readdirSync(path.join(root, "positions"));
    const file = `positions/${String(name)}`;
    const bytes = readFileSync(path.join(root, file));
    bytes.writeUInt8(bytes.readUInt8(bytes.length - 2) ^ 1, bytes.length - 2);
    writeFileSync(path.join(root, file), bytes);
    // The inbox's later read is damaged too: only the head's fault is listed.
    writeFileSync(path.join(root, "unknowns.yaml"), "- id: [\n");
    const bad = await refused(root, "render", kind, "--as-of", AS_OF);
    expect(bad.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", file],
    ]);
    expect(bad.data).not.toHaveProperty("block");
    rmSync(path.join(root, file));
    const gone = await refused(root, "render", kind, "--as-of", AS_OF);
    expect(gone.errors.map((e) => e.code)).toEqual(["FILE_MISSING"]);
    expect(Object.keys(gone.data)).toEqual(["missing"]);
  });

  it("criterion 15: compute's out-of-band warnings, and neither of its own", async () => {
    const root = computeBook({
      instruments: [inst("NP", "core")],
      positions: [pos("NP", "1")],
      policy: policyOf([["core", 1]], { excess: true }),
    });
    writeFileSync(path.join(root, "strategy.md"), "# edited\n");
    const codes = (e: Pick<Envelope, "warnings">) =>
      e.warnings.map((w) => w.code);
    const c = await compute(root);
    expect(codes(c)).toEqual([
      "OUT_OF_BAND_PENDING",
      "EXCESS_LABELS_UNAVAILABLE",
      "WEIGHTS_UNAVAILABLE",
    ]);
    expect((await render(root, kind)).warnings).toEqual(c.warnings.slice(0, 1));
  });

  it("criterion 11: --since is an unknown flag", async () => {
    const body = await refused(
      exampleBook(),
      "render",
      kind,
      "--since",
      "none",
    );
    expect(body.errors.map((e) => e.code)).toEqual(["FLAG_UNKNOWN"]);
  });
});

it("criterion 14: render inbox on a damaged unknowns.yaml is 1 FILE_MODIFIED", async () => {
  const root = exampleBook();
  writeFileSync(path.join(root, "unknowns.yaml"), "- id: [\n");
  const body = await refused(root, "render", "inbox", "--as-of", AS_OF);
  expect(body.errors.map((e) => [e.code, e.file])).toEqual([
    ["FILE_MODIFIED", "unknowns.yaml"],
  ]);
  expect(body.data).toEqual({});
});
