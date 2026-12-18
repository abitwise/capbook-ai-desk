// CAP-022 T5: `capdesk compute` through run() with DEFAULT_COMMANDS. Criteria 6, 7,
// 14 to 17, 20 to 24, 26, 27 and 30 to 32; the SA-Q77 hand edits; the read
// order; usage; text mode. Every refusal carries the NFR-10 compare (file hashes,
// HEAD, the commit count). Figure-level cases are in
// test/core/compute/figures.test.ts. Synthetic ids and values only.
import { chmodSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { readHeads } from "../../src/core/book/versions.js";
import { HOST, NOW, snapshot } from "../helpers/book.js";
import {
  AS_OF,
  before,
  cashRow,
  close,
  computeBook,
  inst,
  policyOf,
  pos,
  putPrices,
  rate,
  type BookSpec,
} from "../helpers/compute-book.js";
import { testWrite } from "../helpers/doctor.js";
import { inputDir } from "../helpers/instruments.js";

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}
interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}
type Data = Record<string, unknown> & {
  value: string;
  inputs: { policy: string; positions: string; prices: string };
  prices: {
    closes: { instrument: string; close: string; age: number }[];
    fx: { base: string; rate: string; age: number }[];
  };
  coverage: { valued: number; holdings: number; share_pct: string | null };
  unvalued: {
    positions: Record<string, string>[];
    cash: Record<string, string>[];
  };
  no_sleeve: string[];
  limits: Record<string, string | null>;
  weights: {
    positions: { instrument: string; value: string; weight_pct: string }[];
    sleeves: { sleeve: string; weight_pct: string }[];
    cash_no_sleeve: unknown;
  } | null;
  cash_buckets: Record<string, string> | null;
  breaches: Record<string, string | null>[];
};

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const KEYS = [
  "accounts",
  "base_currency",
  "breaches",
  "cash_buckets",
  "concentration",
  "coverage",
  "exposure_gaps",
  "inputs",
  "limits",
  "no_sleeve",
  "prices",
  "unvalued",
  "value",
  "weights",
];
const EXCESS_MESSAGE =
  "cash excess labels arrive in M1; until then any excess cash is reported as a breach";
const FIRST =
  "portfolio value is not above 0, so no weight-based figure is computed";
const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";

async function compute(root: string, ...extra: string[]) {
  const r = await run(
    ["compute", "--book", root, "--as-of", AS_OF, ...extra, "--json"],
    io,
  );
  const body = JSON.parse(r.stdout) as Envelope;
  return { code: r.code, body, data: body.data as Data };
}

async function text(root: string, ...extra: string[]) {
  return run(["compute", "--book", root, "--as-of", AS_OF, ...extra], io);
}

/** Runs a refused compute: exit 2, the book unchanged (NFR-10). */
async function refused(root: string, ...extra: string[]) {
  const before = snapshot(root);
  const r = await compute(root, ...extra);
  expect(r.code).toBe(2);
  expect(r.body.ok).toBe(false);
  expect(snapshot(root)).toEqual(before);
  return r.body;
}

const codes = (ps: Problem[]) => ps.map((p) => p.code);
const oob = (ps: Problem[]) =>
  ps.filter((p) => p.code === "OUT_OF_BAND_PENDING").map((p) => p.file);

/** One EUR fund per [id, value, sleeve], quantity 1, priced at as-of minus 3. */
function fundsBook(
  policy: Record<string, unknown>,
  funds: [string, string, string][],
  cash: string[] = [],
  extra: Partial<BookSpec> = {},
): string {
  return computeBook({
    instruments: funds.map(([id, , sleeve]) => inst(id, sleeve)),
    positions: funds.map(([id]) => pos(id, "1")),
    cash: cash.map((a) => cashRow(a)),
    policy,
    prices: {
      [before(3)]: { closes: funds.map(([id, v]) => close(id, v)), fx: [] },
    },
    ...extra,
  });
}

/** The criterion 8 book: V 1000.00, a cash sleeve with a money-market fund. */
const book8 = (extra: Partial<BookSpec> = {}) =>
  fundsBook(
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
    extra,
  );

/** The criterion 9 book: one equity sleeve, cash on the Cash (no sleeve) line. */
const book9 = (abs_pp = 5) =>
  fundsBook(
    policyOf([["equity", 1]], { abs_pp }),
    [["EQ", "900.00", "equity"]],
    ["100.00"],
  );

/** The criterion 21 book: 4 held instruments, all PRICE_NEVER. */
const book21 = (excess = false) =>
  computeBook({
    instruments: ["A1", "A2", "A3", "A4"].map((i) => inst(i, "equity")),
    positions: ["A1", "A2", "A3", "A4"].map((i) => pos(i, "1")),
    policy: policyOf([["equity", 1]], { excess }),
  });

function editStrategy(root: string): void {
  testWrite(root, { "strategy.md": "# strategy\n" });
  writeFileSync(path.join(root, "strategy.md"), "# edited by hand\n");
}

describe("criterion 6: the unlabelled excess", () => {
  const book6 = (fund: string, cash: string, excess: boolean) =>
    fundsBook(
      policyOf(
        [
          ["equity", 0.71],
          ["cash", 0.29],
        ],
        { floor: 0.29, excess },
      ),
      [["EQ", fund, "equity"]],
      [cash],
    );

  it("false: the excess is reported with no breach and no EXCESS_LABELS_UNAVAILABLE", async () => {
    const { code, body, data } = await compute(book6("60.00", "40.00", false));
    expect(code).toBe(0);
    expect(data.cash_buckets?.excess).toBe("11.00");
    expect(codes(body.warnings)).toEqual([]);
    expect(data.breaches.filter((b) => b.type === "cash_excess")).toEqual([]);
  });

  it("true, excess 0.00: no breach and exactly one warning naming the stored policy version", async () => {
    const root = book6("71.00", "29.00", true);
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(data.value).toBe("100.00");
    expect(data.cash_buckets).toEqual({
      cash: "29.00",
      permanent: "29.00",
      excess: "0.00",
      shortfall: "0.00",
    });
    expect(data.breaches).toEqual([]);
    const head = readHeads(root);
    const id16 = (head.ok ? (head.policy ?? "") : "").slice(7, 23);
    expect(body.warnings).toEqual([
      {
        code: "EXCESS_LABELS_UNAVAILABLE",
        message: EXCESS_MESSAGE,
        file: `policy/0001-${id16}.yaml`,
        field: "cash.excess_must_be_labelled",
      },
    ]);
  });

  it("true, excess 0.01: exactly one cash_excess breach and the same single warning", async () => {
    const { body, data } = await compute(book6("70.99", "29.01", true));
    expect(data.cash_buckets?.excess).toBe("0.01");
    expect(data.breaches).toEqual([
      {
        type: "cash_excess",
        sleeve: null,
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
    ]);
    expect(codes(body.warnings)).toEqual(["EXCESS_LABELS_UNAVAILABLE"]);
  });
});

describe("criterion 7: missing heads (each refusal in its own case)", () => {
  it("a policy and no position version: exactly POSITIONS_HEAD_NONE", async () => {
    const root = computeBook({ policy: policyOf([["equity", 1]]) });
    const body = await refused(root);
    expect(codes(body.errors)).toEqual(["POSITIONS_HEAD_NONE"]);
    expect(body.data).toEqual({});
  });

  it("neither head: POLICY_HEAD_NONE then POSITIONS_HEAD_NONE", async () => {
    const body = await refused(computeBook({}));
    expect(codes(body.errors)).toEqual([
      "POLICY_HEAD_NONE",
      "POSITIONS_HEAD_NONE",
    ]);
  });

  it("a position version and no policy: POLICY_HEAD_NONE", async () => {
    const body = await refused(computeBook({ positions: [pos("X", "1")] }));
    expect(codes(body.errors)).toEqual(["POLICY_HEAD_NONE"]);
  });
});

describe("criterion 14: the rate used is the direct X/base pair", () => {
  const book14 = (rates: ReturnType<typeof rate>[]) =>
    computeBook({
      instruments: [inst("X", "equity", "USD")],
      positions: [pos("X", "10", "A", "1.00", "USD")],
      policy: policyOf([["equity", 1]]),
      prices: {
        [before(3)]: { closes: [close("X", "100.00", "USD")], fx: rates },
      },
    });

  it("only EUR/USD gives FX_NEVER; USD/EUR values the row at 920.00 with or without EUR/USD", async () => {
    const only = await compute(book14([rate("EUR", "1.25", "USD")]));
    expect(only.data.unvalued.positions.map((p) => p.reason)).toEqual([
      "FX_NEVER",
    ]);
    expect(only.data.value).toBe("0.00");
    for (const rates of [
      [rate("USD", "0.92")],
      [rate("USD", "0.92"), rate("EUR", "1.25", "USD")],
    ]) {
      const { data } = await compute(book14(rates));
      expect(data.value).toBe("920.00");
      expect(data.unvalued.positions).toEqual([]);
    }
  }, 15_000);
});

describe("criterion 15: the selection", () => {
  const spec = (): BookSpec => ({
    instruments: [inst("X", "equity"), inst("OTHER", "equity")],
    positions: [pos("X", "1")],
    policy: policyOf([["equity", 1]]),
    prices: {
      [before(3)]: { closes: [close("X", "10.00")], fx: [] },
      "2026-11-28": { closes: [close("X", "99.00")], fx: [] },
    },
  });

  it("uses the close on or before the as-of with its age; the id moves only with the selection", async () => {
    const root = computeBook(spec());
    const { data } = await compute(root);
    expect(data.prices.closes).toMatchObject([
      { instrument: "X", close: "10.00", age: 3 },
    ]);
    expect(data.inputs.prices).toMatch(/^sha256:[0-9a-f]{64}$/);
    const id = data.inputs.prices;

    putPrices(root, "2026-11-29", { closes: [close("X", "98.00")], fx: [] });
    putPrices(root, before(2), { closes: [close("OTHER", "5.00")], fx: [] });
    expect((await compute(root)).data.inputs.prices).toBe(id);

    putPrices(root, before(1), { closes: [close("X", "11.00")], fx: [] });
    const moved = (await compute(root)).data;
    expect(moved.inputs.prices).not.toBe(id);
    expect(moved.prices.closes[0]?.close).toBe("11.00");
  }, 10_000);
});

describe("criterion 16: a pure read", () => {
  it("--profile readonly gives the same data; a hand edit of strategy.md only adds its warning", async () => {
    const root = book8();
    const plain = await compute(root);
    const readonly = await compute(root, "--profile", "readonly");
    expect(readonly.code).toBe(0);
    expect(readonly.body.data).toEqual(plain.body.data);
    editStrategy(root);
    const edited = await compute(root);
    expect(edited.code).toBe(0);
    expect(oob(edited.body.warnings)).toEqual(["strategy.md"]);
    expect(JSON.stringify(edited.body.data)).toBe(
      JSON.stringify(plain.body.data),
    );
  });
});

describe("criterion 17: damaged files fail closed (ADR-0011 E5, ADR-0001 P4)", () => {
  const file = `prices/${before(3)}.yaml`;
  const replaced = async (root: string, rel: string, bytes: string) => {
    writeFileSync(path.join(root, rel), bytes);
    return refused(root);
  };

  it.each([
    ["not valid YAML", "closes: [\n", "the prices file is not valid YAML"],
    [
      "over the parse-work budget",
      "[".repeat(1310720),
      "the prices file needs more parse work than the limit allows",
    ],
  ])(
    "a selected prices file %s: exactly 1 FILE_MODIFIED",
    async (_n, bytes, message) => {
      const root = book8();
      const body = await replaced(root, file, bytes);
      expect(body.errors).toEqual([
        { code: "FILE_MODIFIED", message, file, hint: HINT },
      ]);
      expect(oob(body.warnings)).toEqual([file]);
      expect(body.data).toEqual({});
    },
    10_000,
  );

  it("instruments.yaml over the parse-work budget: exactly 1 FILE_MODIFIED", async () => {
    const body = await replaced(
      book8(),
      "instruments.yaml",
      "[".repeat(1310720),
    );
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message:
          "the instrument master needs more parse work than the limit allows",
        file: "instruments.yaml",
        hint: HINT,
      },
    ]);
  }, 10_000);

  it("a damaged file whose closes are all superseded is still the only error", async () => {
    const root = book8({
      prices: {
        [before(5)]: { closes: [close("EQ", "1.00")], fx: [] },
        [before(3)]: {
          closes: [close("EQ", "850.00"), close("MMF", "50.00")],
          fx: [],
        },
      },
    });
    const old = `prices/${before(5)}.yaml`;
    const body = await replaced(root, old, "closes: [\n");
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the prices file is not valid YAML",
        file: old,
        hint: HINT,
      },
    ]);
  }, 10_000);
});

describe("criteria 20 to 24: the domain of compute", () => {
  it("criterion 20: 9999999999999.99 is valued, 10000000000000 is FIGURE_OUT_OF_RANGE; 10^-200 underflows", async () => {
    const tiny = `0.${"0".repeat(199)}1`;
    const root = computeBook({
      instruments: [
        inst("X", "equity"),
        inst("Y", "equity"),
        inst("U", "equity", "USD"),
      ],
      positions: [pos("X", "1"), pos("Y", "1"), pos("U", "1", "A", "1", "USD")],
      policy: policyOf([["equity", 1]]),
      prices: {
        [before(3)]: {
          closes: [
            close("X", "9999999999999.99"),
            close("Y", "10000000000000"),
            close("U", tiny, "USD"),
          ],
          fx: [rate("USD", tiny)],
        },
      },
    });
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(body.errors).toEqual([]);
    expect(data.value).toBe("9999999999999.99");
    expect(
      data.unvalued.positions.map((p) => [p.instrument, p.reason]),
    ).toEqual([
      ["U", "FIGURE_OUT_OF_RANGE"],
      ["Y", "FIGURE_OUT_OF_RANGE"],
    ]);
  });

  it("criterion 21: every row PRICE_NEVER gives exactly 1 WEIGHTS_UNAVAILABLE and null weight keys", async () => {
    const { code, body, data } = await compute(book21());
    expect(code).toBe(0);
    expect(body.warnings).toEqual([
      { code: "WEIGHTS_UNAVAILABLE", message: FIRST },
    ]);
    expect(data.coverage).toEqual({
      valued: 0,
      holdings: 4,
      share_pct: "0.00",
    });
    expect(data.unvalued.positions.map((p) => p.reason)).toEqual(
      Array.from({ length: 4 }, () => "PRICE_NEVER"),
    );
    expect(data.weights).toBeNull();
    expect(data.cash_buckets).toBeNull();
    expect(data.breaches).toEqual([]);
  });

  it("criterion 21: 1000.00 and cash -1000.00 give V 0.00 and the same warning", async () => {
    const root = fundsBook(
      policyOf([["equity", 1]]),
      [["X", "1000.00", "equity"]],
      ["-1000.00"],
    );
    const { body, data } = await compute(root);
    expect(data.value).toBe("0.00");
    expect(body.warnings).toEqual([
      { code: "WEIGHTS_UNAVAILABLE", message: FIRST },
    ]);
    expect(data.weights).toBeNull();
  });

  it("criterion 22: a 1e-12 target held at 10% gives the share message", async () => {
    const root = fundsBook(
      policyOf([
        ["equity", 0.999999999999],
        ["tiny", 0.000000000001],
      ]),
      [
        ["EQ", "90.00", "equity"],
        ["T", "10.00", "tiny"],
      ],
    );
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(body.warnings).toEqual([
      {
        code: "WEIGHTS_UNAVAILABLE",
        message:
          "a share is out of the range compute can show, so no weight-based figure is computed",
      },
    ]);
    expect(data.weights).toBeNull();
    expect(data.breaches).toEqual([]);
  }, 10_000);

  it("criterion 22: abs_pp 1e14 is not checked, shown as null, and no figure is in exponent form", async () => {
    const root = book9(1e14);
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(codes(body.warnings)).toEqual([]);
    expect(data.limits).toEqual({
      drift_abs_pp: null,
      drift_rel_pct: "25.00",
      position_max_at_market_pct: "100.00",
      sector_max_pct: "100.00",
      country_max_pct: "100.00",
      non_base_currency_max_pct: "100.00",
    });
    expect(data.breaches).toEqual([]);
    expect(data.weights?.sleeves.map((s) => s.weight_pct)).toEqual(["90.00"]);
    // The ids are hex, so they are left out of the exponent check.
    expect(JSON.stringify({ ...data, inputs: null })).not.toMatch(/\de[+-]?\d/);
    const t = await text(root);
    const lines = t.stdout.split("\n").slice(3);
    expect(lines.join("\n")).not.toMatch(/\de[+-]?\d/);
    expect(t.stdout).toContain(
      "limits: drift abs not checked, drift rel 25.00%, position max at market 100.00%\n",
    );
  });

  it("criterion 23: no rows gives the count alone, V 0.00 and the first message", async () => {
    const root = computeBook({
      positions: [],
      policy: policyOf([["equity", 1]]),
    });
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(data.coverage).toEqual({ valued: 0, holdings: 0, share_pct: null });
    expect(data.value).toBe("0.00");
    expect(body.warnings).toEqual([
      { code: "WEIGHTS_UNAVAILABLE", message: FIRST },
    ]);
    expect((await text(root)).stdout).toContain(
      "coverage: valued 0 of 0 holdings\n",
    );
  });

  it("criterion 24: stored strings are shown byte for byte in text and --json", async () => {
    const root = computeBook({
      instruments: [inst("U", "equity", "USD")],
      positions: [pos("U", "0.1234567", "A", "1.00", "USD")],
      policy: policyOf([["equity", 1]]),
      prices: {
        [before(3)]: {
          closes: [close("U", "12.50", "USD")],
          fx: [rate("USD", "0.000038")],
        },
      },
    });
    const { data } = await compute(root);
    expect(data.prices.closes[0]?.close).toBe("12.50");
    expect(data.prices.fx[0]?.rate).toBe("0.000038");
    const t = (await text(root)).stdout;
    expect(t).toContain("close: 12.50,");
    expect(t).toContain("rate: 0.000038,");
    // The quantity is stored; an unvalued row shows it.
    const unpriced = computeBook({
      instruments: [inst("U", "equity", "USD")],
      positions: [pos("U", "0.1234567", "A", "1.00", "USD")],
      policy: policyOf([["equity", 1]]),
    });
    expect((await compute(unpriced)).data.unvalued.positions[0]?.quantity).toBe(
      "0.1234567",
    );
    expect((await text(unpriced)).stdout).toContain("quantity: 0.1234567,");
  }, 10_000);
});

describe("criterion 26: the warning order on compute, and the message on compute and policy validate", () => {
  it("excess true on the criterion 21 book with strategy.md edited: OUT_OF_BAND_PENDING, EXCESS_LABELS_UNAVAILABLE, WEIGHTS_UNAVAILABLE", async () => {
    const root = book21(true);
    editStrategy(root);
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(codes(body.warnings)).toEqual([
      "OUT_OF_BAND_PENDING",
      "EXCESS_LABELS_UNAVAILABLE",
      "WEIGHTS_UNAVAILABLE",
    ]);
    expect(body.warnings[1]?.message).toBe(EXCESS_MESSAGE);
    expect(data.cash_buckets).toBeNull();
    expect(data.breaches).toEqual([]);
  });

  it("policy validate carries the same message byte for byte", async () => {
    const root = computeBook({});
    const { cwd, put } = inputDir();
    put(
      "p.yaml",
      `${JSON.stringify(policyOf([["equity", 1]], { excess: true }))}\n`,
    );
    const r = await run(
      ["policy", "validate", "p.yaml", "--book", root, "--json"],
      { ...io, cwd },
    );
    const body = JSON.parse(r.stdout) as Envelope;
    expect(r.code).toBe(0);
    expect(body.warnings).toEqual([
      {
        code: "EXCESS_LABELS_UNAVAILABLE",
        message: EXCESS_MESSAGE,
        file: "p.yaml",
        field: "cash.excess_must_be_labelled",
      },
    ]);
  });
});

describe("criterion 26: policy set carries the same message on both forms", () => {
  const WARNING = {
    code: "EXCESS_LABELS_UNAVAILABLE",
    message: EXCESS_MESSAGE,
    file: "p.yaml",
    field: "cash.excess_must_be_labelled",
  };

  async function set(root: string, cwd: string, ...form: string[]) {
    const r = await run(
      ["policy", "set", "p.yaml", ...form, "--book", root, "--json"],
      { ...io, cwd },
    );
    return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
  }

  function excessFile(excess: boolean) {
    const { cwd, put } = inputDir();
    put("p.yaml", `${JSON.stringify(policyOf([["equity", 1]], { excess }))}\n`);
    return cwd;
  }

  it("--dry-run, then the apply, then both again on the head: the warning byte for byte, before NO_CHANGE", async () => {
    const root = computeBook({});
    const cwd = excessFile(true);
    const dry = await set(root, cwd, "--dry-run");
    expect(dry.code).toBe(0);
    expect(dry.body.warnings).toEqual([WARNING]);
    const applied = await set(root, cwd, "--approval", "yes");
    expect(applied.code).toBe(0);
    expect(applied.body.warnings).toEqual([WARNING]);
    const dryHead = await set(root, cwd, "--dry-run");
    expect(dryHead.code).toBe(0);
    expect(dryHead.body.warnings[0]).toEqual(WARNING);
    expect(codes(dryHead.body.warnings)).toEqual([
      "EXCESS_LABELS_UNAVAILABLE",
      "NO_CHANGE",
    ]);
    const again = await set(root, cwd, "--approval", "yes");
    expect(again.code).toBe(0);
    expect(again.body.warnings[0]).toEqual(WARNING);
    expect(codes(again.body.warnings)).toEqual([
      "EXCESS_LABELS_UNAVAILABLE",
      "NO_CHANGE",
    ]);
  });

  it("excess false: neither form carries the warning", async () => {
    const root = computeBook({});
    const cwd = excessFile(false);
    expect((await set(root, cwd, "--dry-run")).body.warnings).toEqual([]);
    expect((await set(root, cwd, "--approval", "yes")).body.warnings).toEqual(
      [],
    );
  });
});

describe("criterion 27: the data key set", () => {
  /** Every non-integer number, and every object keyed by a data id. */
  function check(v: unknown, ids: Set<string>, at = "$"): string[] {
    if (typeof v === "number") return Number.isInteger(v) ? [] : [at];
    if (Array.isArray(v))
      return v.flatMap((x, i) => check(x, ids, `${at}[${i}]`));
    if (v === null || typeof v !== "object") return [];
    return Object.entries(v).flatMap(([k, x]) => [
      ...(ids.has(k) ? [`${at}.${k} is an id`] : []),
      ...check(x, ids, `${at}.${k}`),
    ]);
  }
  // "cash" is a sleeve id here and also a fixed key (cash_buckets.cash,
  // unvalued.cash), so it is left out of the id set.
  const ids = new Set(["EQ", "MMF", "A", "EUR", "equity"]);

  it("the criterion 8 book: exactly the decision 12 keys, the head ids and only decimal strings", async () => {
    const root = book8();
    const { data } = await compute(root);
    expect(Object.keys(data).sort()).toEqual(KEYS);
    const heads = readHeads(root);
    expect(heads.ok && [data.inputs.policy, data.inputs.positions]).toEqual(
      heads.ok && [heads.policy, heads.positions],
    );
    expect(check(data, ids)).toEqual([]);
    expect(data.value).toBe("1000.00");
  });

  it("the criterion 21 book: the same key set, weights and cash_buckets null, breaches []", async () => {
    const { data } = await compute(book21());
    expect(Object.keys(data).sort()).toEqual(KEYS);
    expect([data.weights, data.cash_buckets, data.breaches]).toEqual([
      null,
      null,
      [],
    ]);
  });
});

describe("criterion 30: which prices files are read", () => {
  it("a damaged later file, prices/notes.txt and prices/2026-02-30.yaml: exit 0, data unchanged, one OUT_OF_BAND_PENDING each", async () => {
    const root = book8();
    const plain = JSON.stringify((await compute(root)).body.data);
    const later = "prices/2026-11-28.yaml";
    writeFileSync(path.join(root, later), "closes: [\n");
    writeFileSync(path.join(root, "prices/notes.txt"), "x\n");
    writeFileSync(path.join(root, "prices/2026-02-30.yaml"), "closes: [\n");
    const { code, body } = await compute(root);
    expect(code).toBe(0);
    expect(JSON.stringify(body.data)).toBe(plain);
    expect(oob(body.warnings).sort()).toEqual(
      ["prices/2026-02-30.yaml", later, "prices/notes.txt"].sort(),
    );
  });

  it("prices/ removed by hand: exit 0, no error, every holding PRICE_NEVER", async () => {
    const root = book8();
    rmSync(path.join(root, "prices"), { recursive: true });
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(body.errors).toEqual([]);
    expect(data.unvalued.positions.map((p) => p.reason)).toEqual([
      "PRICE_NEVER",
      "PRICE_NEVER",
    ]);
  });

  it("a prices/ that cannot be listed: exit 2, exactly 1 FILE_MODIFIED file prices", async () => {
    const root = book8();
    const dir = path.join(root, "prices");
    expect(readdirSync(dir).length).toBeGreaterThan(0);
    chmodSync(dir, 0o000);
    try {
      const r = await compute(root);
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: "the directory cannot be listed (EACCES)",
          file: "prices",
          hint: HINT,
        },
      ]);
      expect(r.body.data).toEqual({});
    } finally {
      chmodSync(dir, 0o755);
    }
  });
});

describe("criterion 31: a position is one instrument across accounts", () => {
  it("X in A (400.00) and B (300.00) against a 0.65 cap: one 70.00% position and one cap_at_market breach", async () => {
    const root = computeBook({
      instruments: [inst("X", "equity")],
      positions: [pos("X", "4", "A"), pos("X", "3", "B")],
      cash: [cashRow("300.00")],
      policy: policyOf(
        [
          ["equity", 0.7],
          ["cash", 0.3],
        ],
        { cap: 0.65 },
      ),
      prices: { [before(3)]: { closes: [close("X", "100.00")], fx: [] } },
    });
    const { data } = await compute(root);
    expect(data.weights?.positions).toEqual([
      { instrument: "X", value: "700.00", weight_pct: "70.00" },
    ]);
    expect(data.breaches).toEqual([
      {
        type: "cap_at_market",
        sleeve: null,
        account: null,
        instrument: "X",
        sector: null,
        country: null,
      },
    ]);
  }, 10_000);
});

describe("criterion 32: an --as-of before the account as_of", () => {
  it("is not refused and adds no warning; closes show their age at that as-of", async () => {
    const root = book8({
      prices: {
        [before(10)]: {
          closes: [close("EQ", "850.00"), close("MMF", "50.00")],
          fx: [],
        },
      },
    });
    const atD = await compute(root);
    const r = await run(
      ["compute", "--book", root, "--as-of", before(5), "--json"],
      io,
    );
    const body = JSON.parse(r.stdout) as Envelope;
    const data = body.data as Data;
    expect(r.code).toBe(0);
    expect(body.errors).toEqual([]);
    expect(codes(body.warnings)).toEqual(codes(atD.body.warnings));
    expect(data.value).toBe("1000.00");
    expect(data.prices.closes.map((c) => c.age)).toEqual([5, 5]);
    const heads = readHeads(root);
    expect(heads.ok && data.inputs.positions).toBe(heads.ok && heads.positions);
  });
});

describe("SA-Q77: a hand-edited instruments.yaml", () => {
  it.each([
    ["drops a held instrument", [inst("EQ", "equity")]],
    [
      "names a sleeve the policy lacks",
      [inst("EQ", "equity"), inst("GHOST", "ghost")],
    ],
  ])(
    "%s: the instrument is in no_sleeve, never INTERNAL_ERROR",
    async (_n, master) => {
      const root = fundsBook(policyOf([["equity", 1]]), [
        ["EQ", "90.00", "equity"],
        ["GHOST", "10.00", "equity"],
      ]);
      const plain = (await compute(root)).data;
      writeFileSync(
        path.join(root, "instruments.yaml"),
        `${JSON.stringify(master)}\n`,
      );
      const { code, body, data } = await compute(root);
      expect(code).toBe(0);
      expect(oob(body.warnings)).toEqual(["instruments.yaml"]);
      expect(data.no_sleeve).toEqual(["GHOST"]);
      expect(data.value).toBe(plain.value);
      expect(data.weights?.sleeves).toMatchObject([
        { sleeve: "equity", weight_pct: "90.00" },
      ]);
    },
  );
});

describe("the read order: the first fault is the only error", () => {
  it("a damaged policy version and a damaged prices file give only the policy FILE_MODIFIED", async () => {
    const root = book8();
    const [policyFile] = readdirSync(path.join(root, "policy"));
    writeFileSync(path.join(root, "policy", policyFile ?? ""), "x: 1\n");
    writeFileSync(path.join(root, `prices/${before(3)}.yaml`), "closes: [\n");
    const body = await refused(root);
    expect(body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", `policy/${policyFile}`],
    ]);
  });
});

describe("usage", () => {
  it("a positional is ARGUMENT_UNEXPECTED", async () => {
    expect(codes((await refused(book8(), "extra")).errors)).toEqual([
      "ARGUMENT_UNEXPECTED",
    ]);
  });

  it("--approval is APPROVAL_NOT_APPLICABLE", async () => {
    expect(codes((await refused(book8(), "--approval", "x")).errors)).toEqual([
      "APPROVAL_NOT_APPLICABLE",
    ]);
  });

  it("--as-of 2026-02-30 is AS_OF_INVALID", async () => {
    const root = book8();
    const before0 = snapshot(root);
    const r = await run(
      ["compute", "--book", root, "--as-of", "2026-02-30", "--json"],
      io,
    );
    expect(r.code).toBe(2);
    expect(codes((JSON.parse(r.stdout) as Envelope).errors)).toEqual([
      "AS_OF_INVALID",
    ]);
    expect(snapshot(root)).toEqual(before0);
  });
});

describe("text mode", () => {
  it("criterion 4: neither output contains Excludes; ids are quoted; the breach line names its sleeve", async () => {
    const root = computeBook({
      instruments: ["A1", "A2", "A3", "NEVER"].map((i) => inst(i, "equity")),
      positions: [
        pos("A1", "1", "acct one"),
        pos("A2", "1", "acct one"),
        pos("A3", "1", "acct one"),
        pos("NEVER", "4.500", 'acct "two"', "123.4500"),
      ],
      policy: policyOf([["equity", 1]]),
      prices: {
        [before(3)]: {
          closes: [close("A1", "10"), close("A2", "10"), close("A3", "10")],
          fx: [],
        },
      },
    });
    const t = await text(root);
    const j = await compute(root);
    expect(t.code).toBe(0);
    expect(t.stdout).not.toContain("Excludes");
    expect(JSON.stringify(j.body)).not.toContain("Excludes");
    expect(j.data.coverage).toEqual({
      valued: 3,
      holdings: 4,
      share_pct: "75.00",
    });
    expect(t.stdout).toContain("coverage: valued 3 of 4 holdings (75.00%)\n");
    expect(t.stdout).toContain(
      'unvalued position: account: "acct \\"two\\"", instrument: NEVER, quantity: 4.500, cost basis: 123.4500, currency: EUR, reason: PRICE_NEVER\n',
    );
    expect(t.stdout).toContain('sleeve: "equity", target: 100.00%');
    expect(t.stdout).toContain("breaches: none\n");
  });

  it("criterion 8 book: the breach line and the cash buckets", async () => {
    const t = (await text(book8())).stdout;
    expect(t).toContain('breach: drift_rel, sleeve: "cash"\n');
    expect(t).toContain(
      "cash buckets: cash 100.00, permanent 50.00, excess 50.00, shortfall 0.00\n",
    );
    expect(t).toContain("value: 1000.00 EUR\n");
  }, 10_000);

  it("criterion 28: a target-0 sleeve, a sleeve named Cash (no sleeve) and the fixed line at 0.00", async () => {
    const root = fundsBook(
      policyOf([
        ["equity", 0.95],
        ["gold", 0],
        ["Cash (no sleeve)", 0.05],
      ]),
      [
        ["EQ", "900.00", "equity"],
        ["GLD", "50.00", "gold"],
        ["MM", "50.00", "Cash (no sleeve)"],
      ],
    );
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(codes(body.warnings)).toEqual([]);
    expect(data.weights?.sleeves.map((s) => s.sleeve)).toEqual([
      "Cash (no sleeve)",
      "equity",
      "gold",
    ]);
    expect(data.weights?.cash_no_sleeve).toEqual({
      value: "0.00",
      weight_pct: "0.00",
    });
    expect(data.breaches).toEqual([]);
    const t = (await text(root)).stdout;
    expect(
      t.split("\n").filter((l) => l.startsWith("Cash (no sleeve):")),
    ).toEqual(["Cash (no sleeve): value: 0.00, weight: 0.00%"]);
    expect(t).toContain('sleeve: "Cash (no sleeve)", target: 5.00%');
    expect(t).toContain(
      'sleeve: "gold", target: 0.00%, value: 50.00, weight: 5.00%, drift: 5.00 pp, drift rel: none (target 0)\n',
    );
  });

  it("under WEIGHTS_UNAVAILABLE: the not-computed lines and no breach line", async () => {
    const t = (await text(book21())).stdout;
    expect(t).toContain("weights: not computed (see warnings)\n");
    expect(t).toContain("cash buckets: not computed (see warnings)\n");
    expect(t).not.toContain("breach");
    expect(t).not.toMatch(/^(position|sleeve): /m);
  });
});
