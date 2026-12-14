// CAP-022 T6: golden output of `compute` (ADR-0002 rule 6, ADR-0017 decision 8).
// Criteria 1, 2, 8, 9, 11 and 12. The goldens in test/fixtures/compute/ were
// checked by hand against examples/book/README.md (the example book) and against
// criteria 8 and 9 (the cash-sleeve and no-cash-sleeve books). The head ids are
// the core serializer's hashes of the synthetic versions the helpers store.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, NOW } from "../helpers/book.js";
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
} from "../helpers/compute-book.js";
import { assertDeterministic, MATRIX } from "../helpers/determinism.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

const golden = (name: string) =>
  readFileSync(new URL(`../fixtures/compute/${name}`, import.meta.url), "utf8");

const compute = (root: string, ...extra: string[]) =>
  run(["compute", "--book", root, "--as-of", AS_OF, ...extra], io);

interface Body {
  data: {
    value: string;
    coverage: { valued: number; holdings: number; share_pct: string };
    weights: {
      sleeves: { sleeve: string; weight_pct: string; drift_pp: string }[];
    };
    cash_buckets: { excess: string };
    breaches: Record<string, string | null>[];
  };
}

/** One EUR fund per [id, value, sleeve], quantity 1, plus EUR cash rows. */
const funds = (
  policy: Record<string, unknown>,
  list: [string, string, string][],
  cash: string[] = [],
) =>
  computeBook({
    instruments: list.map(([i, , s]) => inst(i, s)),
    positions: list.map(([i]) => pos(i, "1")),
    cash: cash.map((a) => cashRow(a)),
    policy,
    prices: {
      [before(3)]: { closes: list.map(([i, v]) => close(i, v)), fx: [] },
    },
  });

describe("criteria 2 and 12: the example book", () => {
  it("criterion 2: every figure equals the golden file, JSON and text, with full coverage", async () => {
    const root = exampleBook();
    const json = await compute(root, "--json");
    expect(json.code).toBe(0);
    expect(json.stderr).toBe("");
    expect(json.stdout).toBe(golden("example.golden.json"));
    const text = await compute(root);
    expect(text.stdout).toBe(golden("example.golden.txt"));
    expect(text.stdout).toContain(
      "coverage: valued 7 of 7 holdings (100.00%)\n",
    );
  }, 10_000);

  it("criterion 12: the README sleeve weights and cash share to 4 dp, exactly 1 breach on equity-em", async () => {
    const { data } = JSON.parse(
      (await compute(exampleBook(), "--json")).stdout,
    ) as Body;
    const weight = (id: string) =>
      data.weights.sleeves.find((s) => s.sleeve === id)?.weight_pct;
    // weight_pct is the fraction to 4 dp in percent: 0.5634 is "56.34".
    expect({
      "equity-global": weight("equity-global"),
      "equity-em": weight("equity-em"),
      bonds: weight("bonds"),
      cash: weight("cash"),
    }).toEqual({
      "equity-global": "56.34",
      "equity-em": "13.46",
      bonds: "24.54",
      cash: "5.66",
    });
    expect(data.value).toBe("200551.67");
    expect(data.breaches).toEqual([
      {
        type: "drift_rel",
        sleeve: "equity-em",
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
    ]);
    // The absolute drift 3.46 is under the 5-point band.
    expect(
      data.weights.sleeves.find((s) => s.sleeve === "equity-em")?.drift_pp,
    ).toBe("3.46");
    expect(Number(data.cash_buckets.excess)).toBeGreaterThan(0);
  }, 10_000);
});

describe("criteria 8 and 9: a policy with a cash sleeve and one without", () => {
  it("criterion 8: the cash-sleeve book equals its golden", async () => {
    const root = funds(
      policyOf(
        [
          ["equity", 0.9],
          ["cash", 0.1],
        ],
        { floor: 0.05 },
      ),
      [
        ["EQ", "850.00", "equity"],
        ["MMF", "50.00", "cash"],
      ],
      ["100.00"],
    );
    expect((await compute(root, "--json")).stdout).toBe(
      golden("cash-sleeve.golden.json"),
    );
  });

  it("criterion 9: the no-cash-sleeve book equals its golden", async () => {
    const root = funds(
      policyOf([["equity", 1]]),
      [["EQ", "900.00", "equity"]],
      ["100.00"],
    );
    expect((await compute(root, "--json")).stdout).toBe(
      golden("no-cash-sleeve.golden.json"),
    );
    const text = (await compute(root)).stdout;
    expect(
      text.split("\n").filter((l) => l.startsWith("Cash (no sleeve)")),
    ).toEqual(["Cash (no sleeve): value: 100.00, weight: 10.00%"]);
  }, 10_000);
});

describe("criterion 11: one fixture per breach type, at the limit and 1 bp above", () => {
  const breaches = async (root: string) =>
    (JSON.parse((await compute(root, "--json")).stdout) as Body).data.breaches;

  it("absolute drift: -500 bp is not a breach, -501 bp is exactly 1", async () => {
    const book = (eq: string, cash: string) =>
      funds(policyOf([["equity", 1]]), [["EQ", eq, "equity"]], [cash]);
    expect(await breaches(book("95.00", "5.00"))).toEqual([]);
    expect(await breaches(book("94.99", "5.01"))).toEqual([
      {
        type: "drift_abs",
        sleeve: "equity",
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
    ]);
  }, 10_000);

  it("relative drift: 2500 bp is not a breach, 2501 bp is exactly 1", async () => {
    const book = (eq: string, em: string) =>
      funds(
        policyOf(
          [
            ["equity", 0.9],
            ["em", 0.1],
          ],
          { abs_pp: 100 },
        ),
        [
          ["EQ", eq, "equity"],
          ["EM", em, "em"],
        ],
      );
    expect(await breaches(book("87.50", "12.50"))).toEqual([]);
    expect(await breaches(book("87.49", "12.51"))).toEqual([
      {
        type: "drift_rel",
        sleeve: "em",
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
    ]);
  }, 10_000);

  it("cap at market: 6500 bp is not a breach, 6501 bp is exactly 1", async () => {
    const book = (a: string, b: string) =>
      funds(policyOf([["equity", 1]], { cap: 0.65 }), [
        ["F1", a, "equity"],
        ["F2", b, "equity"],
      ]);
    expect(await breaches(book("65.00", "35.00"))).toEqual([]);
    expect(await breaches(book("65.01", "34.99"))).toEqual([
      {
        type: "cap_at_market",
        sleeve: null,
        account: null,
        instrument: "F1",
        sector: null,
        country: null,
      },
    ]);
  }, 10_000);
});

describe("criteria 1 and 13: the built bin under every TZ, locale and clock", () => {
  it("has 24 runs with 24 distinct labels, en_US first", () => {
    expect(MATRIX).toHaveLength(24);
    expect(new Set(MATRIX.map((r) => r.label)).size).toBe(24);
    expect(MATRIX[0]?.label).toBe(
      "TZ=UTC LANG=en_US.UTF-8 now=2026-01-15T12:00:00.000Z",
    );
  });

  it("criterion 1: compute --json and text give the same bytes in all 24 runs, equal to the goldens", () => {
    const root = exampleBook();
    const args = ["compute", "--book", root, "--as-of", AS_OF];
    const json = assertDeterministic(process.execPath, [
      bin,
      ...args,
      "--json",
    ]);
    expect(json).toHaveLength(24);
    expect(json[0]?.stdout.toString()).toBe(golden("example.golden.json"));
    const text = assertDeterministic(process.execPath, [bin, ...args]);
    expect(text[0]?.stdout.toString()).toBe(golden("example.golden.txt"));
  }, 120_000);
});
