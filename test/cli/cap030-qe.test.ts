// CAP-030 QE: gaps in the `render` tests, through run() on ledgered books.
// 1. An independent reader of the ADR-0003 grammar on a gapped, breaching book,
//    and every row and label against `compute --json` (criteria 2, 10, 18).
// 2. Hostile text in every book string a block shows (criterion 9): one begin
//    and one end marker line, and each cell decodes back to the stored value.
// 3. A successful render writes nothing, .git included (pure read, NFR-10).
// 4. Every valuation kind refuses as `compute` refuses (criterion 13).
// 5. As-of edges, and the instruments= edges of criterion 14.
// Characters outside ASCII are built from code points. Synthetic data only.
import { createHash } from "node:crypto";
import { lstatSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import type { ComputeData } from "../../src/core/compute/figures.js";
import { BLOCK_KINDS } from "../../src/core/render/blocks.js";
import { HOST, NOW, recordHandEdit, snapshot } from "../helpers/book.js";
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
} from "../helpers/compute-book.js";
import { assertSafeBody } from "../helpers/render-body.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const VALUATION = BLOCK_KINDS.filter(
  (k) => !["unknowns", "changes", "stale", "inbox"].includes(k),
);
const BS = String.fromCharCode(92);

interface Envelope {
  data: Record<string, unknown>;
  errors: { code: string }[];
  warnings: { code: string }[];
}

const text = (root: string, kind: string, asOf = AS_OF) =>
  run(["render", kind, "--book", root, "--as-of", asOf], io);

async function json(root: string, argv: string[], asOf = AS_OF) {
  const r = await run([...argv, "--book", root, "--as-of", asOf, "--json"], io);
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

const sha = (s: string) =>
  `sha256:${createHash("sha256").update(s, "utf8").digest("hex")}`;

/** Reads one block by the ADR-0003 grammar alone; throws on any departure. */
function readBlock(block: string) {
  expect(block.endsWith("\n")).toBe(true);
  const lines = block.slice(0, -1).split("\n");
  expect(lines.filter((l) => l.startsWith("<!--"))).toHaveLength(2);
  const begin = lines[0] ?? "";
  const m = /^<!-- capdesk:begin (.*) -->$/.exec(begin);
  if (m === null) throw new Error(`no begin line: ${begin}`);
  const attrs = (m[1] ?? "").split(" ").map((a) => {
    const kv = /^([a-z-]+)=([A-Za-z0-9:._-]+)$/.exec(a);
    if (kv === null) throw new Error(`attribute outside the grammar: ${a}`);
    return [kv[1] as string, kv[2] as string] as const;
  });
  const keys = attrs.map(([k]) => k);
  expect(keys.slice(0, 3)).toEqual(["v", "block", "as-of"]);
  expect(keys.at(-1)).toBe("body");
  const refs = keys.slice(3, -1);
  expect(refs).toEqual([...refs].sort());
  const at = Object.fromEntries(attrs);
  expect(lines.at(-1)).toBe(`<!-- capdesk:end block=${at.block} -->`);
  const bodyLines = lines.slice(1, -1);
  expect(at.body).toBe(sha(bodyLines.map((l) => `${l}\n`).join("")));
  return { at, refs, lines: bodyLines };
}

/** Undoes mdInline: the two markdown and text escapes are injective. */
const decode = (s: string) =>
  s.replace(
    /\\(?:x([0-9a-f]{2})|u\{([0-9a-f]+)\}|([\\`&<[|]))/g,
    (_, x: string | undefined, u: string | undefined, c: string | undefined) =>
      c ?? String.fromCodePoint(parseInt((x ?? u) as string, 16)),
  );

/** The decoded cells of every table row after its header, split at unescaped pipes. */
function rows(lines: string[]): string[][] {
  const out: string[][] = [];
  lines.forEach((l, i) => {
    if (!l.startsWith("| ") || !(lines[i - 1] ?? "").startsWith("| ")) return;
    if (l.startsWith("| ---")) return;
    const cells = l.match(/(?:\\.|[^\\|])+/g) ?? [];
    out.push(cells.map((c) => decode(c.slice(1, -1))));
  });
  return out;
}

/** Two accounts, EUR and USD, gaps in all dimensions, three reasons, six breach types. */
function mixedBook(): string {
  const policy = policyOf(
    [
      ["equity", 0.6],
      ["bonds", 0.4],
      ["empty", 0],
    ],
    { cap: 0.3, excess: true },
  );
  Object.assign(policy.limits as object, {
    sector_max: 0.2,
    country_max: 0.25,
    non_base_currency_max: 0.1,
  });
  return computeBook({
    instruments: [
      {
        ...inst("EQ", "equity"),
        exposures: {
          sector: { tech: 0.7, "10": 0.3 },
          country: { US: 0.6, DE: 0.4 },
          currency: { USD: 0.6, EUR: 0.4 },
        },
      },
      { ...inst("BD", "bonds"), exposures: { sector: { gov: 1 } } },
      {
        ...inst("B2", "bonds"),
        exposures: { sector: { gov: 1 }, country: { DE: 1 } },
      },
      inst("NS", undefined, "USD"),
      inst("NP", "bonds"),
      inst("BIG", "equity"),
    ],
    positions: [
      pos("EQ", "3", "B"),
      pos("EQ", "2.5", "A"),
      pos("NS", "7", "A", "70.10", "USD"),
      pos("BD", "1", "A"),
      pos("B2", "1", "A"),
      pos("NP", "0.1250", "B", "12.30"),
      pos("BIG", "1", "B", "9.99"),
    ],
    cash: [cashRow("251.00"), cashRow("-9.990", "CHF", "B")],
    policy,
    prices: {
      [before(9)]: { closes: [close("EQ", "90.01")], fx: [rate("USD", "0.9")] },
      [before(0)]: {
        closes: [
          close("EQ", "100.07"),
          close("NS", "33.3", "USD"),
          close("BD", "61.5"),
          close("B2", "20.25"),
          close("BIG", "10000000000000000000000"),
        ],
        fx: [],
      },
    },
  });
}

describe("a gapped, breaching book: grammar, rows and labels against compute", () => {
  it("every row, label and breach of the six kinds is compute's", async () => {
    const root = mixedBook();
    const c = (await json(root, ["compute"])).body.data as ComputeData;
    const w = c.weights!;
    const k = c.concentration!;
    const l = c.limits;
    // The fixture reaches what the example book does not.
    expect([...new Set(c.unvalued.positions.map((p) => p.reason))]).toEqual([
      "FIGURE_OUT_OF_RANGE",
      "PRICE_NEVER",
    ]);
    expect(new Set(c.breaches.map((b) => b.type)).size).toBe(7);
    expect(w.sleeves.some((s) => s.drift_rel_pct === null)).toBe(true);
    // Unequal, so a count taken from another dimension shows.
    expect([
      c.exposure_gaps.sector,
      c.exposure_gaps.country,
      c.exposure_gaps.currency,
    ]).toEqual([["NS"], ["BD", "NS"], ["B2", "BD", "NS"]]);

    const got: Record<string, string[]> = {};
    for (const kind of VALUATION) {
      const b = readBlock((await text(root, kind)).stdout);
      expect(b.at.block).toBe(kind);
      expect(b.refs).toEqual(["instruments", "policy", "positions", "prices"]);
      expect([b.at.policy, b.at.positions, b.at.prices]).toEqual([
        c.inputs.policy,
        c.inputs.positions,
        c.inputs.prices,
      ]);
      got[kind] = b.lines;
    }
    const excludes = `Excludes ${c.coverage.holdings - c.coverage.valued} unvalued holdings (see coverage).`;
    const breachLines = (...types: string[]) =>
      c.breaches
        .filter((b) => types.includes(b.type))
        .map((b) => {
          const s = b.sleeve ?? b.instrument ?? b.sector ?? b.country;
          return s === null ? `- ${b.type}` : `- ${b.type}: ${s}`;
        });
    const items = (kind: string) =>
      (got[kind] ?? []).filter((x) => x.startsWith("- "));

    expect(rows(got.weights!)).toEqual([
      ...w.sleeves.map((s) => [
        s.sleeve,
        `${s.target_pct}%`,
        `${s.weight_pct}%`,
      ]),
      ...w.positions.map((p) => [p.instrument, `${p.weight_pct}%`]),
    ]);
    expect(got.weights).toContain(
      `Cash (no sleeve): ${w.cash_no_sleeve!.weight_pct}%`,
    );
    expect(items("weights")).toEqual(["- No sleeve: NS"]);

    expect(rows(got.drift!)).toEqual(
      w.sleeves.map((s) => [
        s.sleeve,
        `${s.target_pct}%`,
        `${s.weight_pct}%`,
        `${s.drift_pp} pp`,
        s.drift_rel_pct === null ? "none (target 0)" : `${s.drift_rel_pct}%`,
      ]),
    );
    expect(items("drift")).toEqual(breachLines("drift_abs", "drift_rel"));

    const b = c.cash_buckets!;
    expect(rows(got["cash-buckets"]!)).toEqual([
      ["Cash", b.cash],
      ["Permanent", b.permanent],
      ["Excess", b.excess],
      ["Shortfall", b.shortfall],
    ]);
    expect(items("cash-buckets")).toEqual(["- cash_excess"]);

    expect(got.caps).toEqual([
      `Limit: position max at market ${l.position_max_at_market_pct}%`,
      "",
      "Breaches:",
      ...breachLines("cap_at_market"),
      "",
      excludes,
    ]);

    expect(rows(got.concentration!)).toEqual(
      [...k.sector.names, ...k.country.names, ...k.currency.names].map((n) => [
        n.name,
        `${n.share_pct}%`,
      ]),
    );
    for (const line of [
      `Limits: sector max ${l.sector_max_pct}%, country max ${l.country_max_pct}%, non-base currency max ${l.non_base_currency_max_pct}%`,
      `Cash (no sector): ${k.sector.cash.share_pct}%`,
      `Cash (no country): ${k.country.cash.share_pct}%`,
      `Sector coverage: ${k.sector.coverage_pct}%, gaps: ${c.exposure_gaps.sector.length}`,
      `Country coverage: ${k.country.coverage_pct}%, gaps: ${c.exposure_gaps.country.length}`,
      `Currency coverage: ${k.currency.coverage_pct}%, gaps: ${c.exposure_gaps.currency.length}`,
      `Non-base currency: ${k.non_base_pct}%`,
    ]) {
      expect(got.concentration!.filter((x) => x === line)).toEqual([line]);
    }
    expect(items("concentration")).toEqual([
      ...c.exposure_gaps.sector.map((i) => `- Sector gap: ${i}`),
      ...c.exposure_gaps.country.map((i) => `- Country gap: ${i}`),
      ...c.exposure_gaps.currency.map((i) => `- Currency gap: ${i}`),
      ...breachLines("sector_max", "country_max", "non_base_currency_max"),
    ]);

    expect(rows(got.coverage!)).toEqual([
      ...c.unvalued.positions.map((p) => [
        p.account,
        p.instrument,
        p.quantity,
        p.cost_basis,
        p.currency,
        p.reason,
      ]),
      ...c.unvalued.cash.map((r) => [
        r.account,
        r.currency,
        r.amount,
        r.reason,
      ]),
    ]);
    for (const kind of VALUATION) {
      expect(got[kind]!.filter((x) => x === excludes)).toHaveLength(
        kind === "coverage" ? 0 : 1,
      );
    }
  }, 20_000);

  it("valued holdings but a value below 0: weights keeps the no-sleeve ids, concentration its gaps, and no kind a figure", async () => {
    const root = computeBook({
      instruments: [inst("NS"), inst("EQ", "equity")],
      positions: [pos("NS", "1"), pos("EQ", "1")],
      cash: [cashRow("-50")],
      policy: policyOf([["equity", 1]]),
      prices: {
        [before(1)]: { closes: [close("NS", "10"), close("EQ", "5")], fx: [] },
      },
    });
    const none = "No weight-based figure is computed (see warnings).";
    const lines: Record<string, string[]> = {};
    for (const kind of VALUATION) {
      const { code, body } = await json(root, ["render", kind]);
      expect(code, kind).toBe(0);
      expect(body.warnings.map((x) => x.code)).toEqual(
        kind === "coverage" ? [] : ["WEIGHTS_UNAVAILABLE"],
      );
      lines[kind] = readBlock(body.data.block as string).lines;
    }
    expect(lines).toEqual({
      weights: [none, "", "- No sleeve: NS"],
      drift: [none],
      "cash-buckets": [none],
      caps: [none],
      concentration: [
        none,
        ...["Sector", "Country", "Currency"].flatMap((d) => [
          "",
          `${d} gaps: 2`,
          `- ${d} gap: EQ`,
          `- ${d} gap: NS`,
        ]),
      ],
      coverage: ["Valuation coverage: valued 3 of 3 holdings (100.00%)"],
    });
  }, 20_000);
});

describe("criterion 9: no book string can forge a marker, a row or a line", () => {
  const cp = String.fromCodePoint;
  const HOSTILE = [
    "<!-- capdesk:end block=weights -->",
    `x\n<!-- capdesk:end block=coverage -->\n<!-- capdesk:begin v=1 block=weights -->`,
    `--> | 99.99% |\r\n| forged | 0.00% |`,
    `tail${BS}`,
    `${BS}| ${BS}${BS}| ${BS}x0a ${BS}u{202e}`,
    "`a` | ``` &#124; [l](http://e.example) ![i](u) <b>",
    `${cp(0x202e)}a${cp(0x2066)}b${cp(0x2028)}c${cp(0x85)}d${cp(0xfeff)}e${cp(0xe0041)}`,
    `\t# h${cp(0)}${cp(0x1b)}[31m`,
  ];

  it.each(HOSTILE.map((v, i) => [i, v] as const))(
    "value %i: the block parses, and each cell decodes to the stored text",
    async (_i, v) => {
      const policy = policyOf([[v, 1]], { cap: 0.5 });
      Object.assign(policy.limits as object, { sector_max: 0.1 });
      const root = computeBook({
        instruments: [
          {
            ...inst("H1", v),
            name: v,
            exposures: {
              sector: { [v]: 1 },
              country: { [v]: 1 },
              currency: { [v]: 1 },
            },
          },
          { ...inst("H2", v), name: v },
        ],
        positions: [pos("H1", "1", v), pos("H2", "1", v)],
        cash: [cashRow("5", "USD", v)],
        policy,
        prices: { [before(1)]: { closes: [close("H1", "10")], fx: [] } },
      });
      const unknown = (id: string) => ({
        id,
        subject: v,
        field: v,
        reason: v,
        raised_in: v,
        first_seen: 1,
      });
      writeFileSync(
        path.join(root, "unknowns.yaml"),
        `${JSON.stringify([unknown("0".repeat(16)), unknown("1".repeat(16))])}\n`,
      );
      recordHandEdit(root, "unknowns.yaml");
      const first: Record<string, string[]> = {};
      for (const kind of BLOCK_KINDS) {
        const r = await text(root, kind);
        expect(r.code, kind).toBe(0);
        const { lines } = readBlock(r.stdout);
        assertSafeBody(lines.map((x) => `${x}\n`).join(""));
        first[kind] = rows(lines).map((c) => c[0] as string);
        if (kind === "unknowns") {
          expect(rows(lines)).toEqual(
            ["0", "1"].map((d) => [d.repeat(16), v, v, v, v, "1"]),
          );
        }
        if (kind === "concentration") {
          expect(
            lines
              .filter((x) => x.startsWith("- sector_max: "))
              .map((x) => decode(x.slice("- sector_max: ".length))),
          ).toEqual([v]);
        }
      }
      expect(first.weights).toEqual([v, "H1"]);
      expect(first.drift).toEqual([v]);
      expect(first.concentration).toEqual([v, v, v]);
      expect(first.coverage).toEqual([v, v]);
    },
    20_000,
  );
});

/** Every path under `root`, .git included, with its type, size, mode, inode, mtime and ctime. */
function stats(root: string): string[] {
  return readdirSync(root, { recursive: true, encoding: "utf8" })
    .sort()
    .concat(".")
    .map((rel) => {
      const s = lstatSync(path.join(root, rel), { bigint: true });
      return [rel, s.mode, s.size, s.ino, s.mtimeNs, s.ctimeNs].join(" ");
    });
}

describe("render is a pure read", () => {
  it("every kind, text, --json and --profile readonly: no path in the book or .git changes", async () => {
    const root = exampleBook();
    const was = stats(root);
    const files = snapshot(root);
    for (const kind of BLOCK_KINDS) {
      const argv = ["render", kind, "--book", root, "--as-of", AS_OF];
      const plain = await run(argv, io);
      const json = await run([...argv, "--json"], io);
      const readonly = await run([...argv, "--profile", "readonly"], io);
      expect([plain.code, json.code, readonly.code]).toEqual([0, 0, 0]);
      expect(readonly.stdout).toBe(plain.stdout);
    }
    expect(stats(root)).toEqual(was);
    expect(snapshot(root)).toEqual(files);
  }, 20_000);
});

describe("criterion 13 on every kind: the refusal is compute's", () => {
  const damage: [string, (root: string) => void][] = [
    ["instruments.yaml gone", (r) => rmSync(path.join(r, "instruments.yaml"))],
    [
      "instruments.yaml damaged",
      (r) => writeFileSync(path.join(r, "instruments.yaml"), "- id: [\n"),
    ],
    [
      "the policy head damaged",
      (r) => {
        const [f] = readdirSync(path.join(r, "policy"));
        writeFileSync(path.join(r, "policy", f as string), "schema: 1\n");
      },
    ],
    [
      "the as-of day's prices file damaged",
      (r) => writeFileSync(path.join(r, `prices/${AS_OF}.yaml`), "closes: [\n"),
    ],
  ];
  it.each(damage)(
    "%s: the six valuation kinds give compute's one error and data; unknowns still renders",
    async (_name, hurt) => {
      const root = exampleBook();
      hurt(root);
      const want = await json(root, ["compute"]);
      expect(want.code).toBe(2);
      expect(want.body.errors).toHaveLength(1);
      for (const kind of VALUATION) {
        const got = await json(root, ["render", kind]);
        expect(got.code, kind).toBe(2);
        expect(got.body.errors).toEqual(want.body.errors);
        expect(got.body.data).toEqual(want.body.data);
        const plain = await text(root, kind);
        expect(plain.stdout).toBe("");
      }
      expect((await text(root, "unknowns")).code).toBe(0);
    },
    20_000,
  );

  it("unknowns.yaml gone: unknowns gives 1 FILE_MISSING; the valuation kinds do not read it", async () => {
    const root = exampleBook();
    rmSync(path.join(root, "unknowns.yaml"));
    const got = await json(root, ["render", "unknowns"]);
    expect(got.code).toBe(2);
    expect(got.body.errors.map((e) => e.code)).toEqual(["FILE_MISSING"]);
    expect(got.body.data).toEqual({});
    for (const kind of VALUATION)
      expect((await text(root, kind)).code, kind).toBe(0);
  }, 20_000);
});

describe("as-of edges", () => {
  const book = () =>
    computeBook({
      instruments: [inst("EQ", "equity")],
      positions: [pos("EQ", "1")],
      cash: [cashRow("50.00")],
      policy: policyOf([["equity", 1]]),
      prices: {
        "2024-02-29": { closes: [close("EQ", "50.00")], fx: [] },
        "2024-03-01": { closes: [close("EQ", "150.00")], fx: [] },
      },
    });

  it("a close counts from its own day; the begin line holds the as-of as given", async () => {
    const root = book();
    const weightAt = async (asOf: string) => {
      const b = readBlock((await text(root, "weights", asOf)).stdout);
      expect(b.at["as-of"]).toBe(asOf);
      return rows(b.lines).find((r) => r[0] === "EQ")?.[1];
    };
    expect(await weightAt("0001-01-01")).toBeUndefined();
    expect(await weightAt("2024-02-28")).toBeUndefined();
    expect(await weightAt("2024-02-29")).toBe("50.00%");
    expect(await weightAt("2024-03-01")).toBe("75.00%");
    expect(await weightAt("9999-12-31")).toBe("75.00%");
  }, 20_000);

  it.each(["2026-02-29", "2026-11-31", "2026-1-1", "x -->"])(
    "%s is AS_OF_INVALID on every kind, with no block",
    async (asOf) => {
      const root = book();
      for (const kind of BLOCK_KINDS) {
        const { code, body } = await json(root, ["render", kind], asOf);
        expect(code).toBe(2);
        expect(body.errors.map((e) => e.code)).toEqual(["AS_OF_INVALID"]);
        expect(body.data).toEqual({});
      }
    },
    20_000,
  );
});

describe("criterion 14: instruments= edges", () => {
  const entry = (id: string, sleeve: string) =>
    `{"currency":"EUR","id":"${id}","name":"n",${sleeve}"type":"fund"}`;

  it("held twice and also a vehicle is one entry; a null sleeve is stored, and hashed, as absent; a held id with no entry adds none", async () => {
    const policy = policyOf([["equity", 1]]);
    (policy.sleeves as Record<string, unknown>[])[0]!.vehicles = [
      { instrument: "EQ", weight: 1 },
    ];
    const root = computeBook({
      instruments: [{ ...inst("NUL"), sleeve: null }, inst("EQ", "equity")],
      positions: [
        pos("EQ", "1", "B"),
        pos("EQ", "2"),
        pos("GONE", "1"),
        pos("NUL", "1"),
      ],
      policy,
    });
    const want = sha(
      `[${entry("EQ", '"sleeve":"equity",')},${entry("NUL", "")}]`,
    );
    for (const kind of VALUATION) {
      const { at } = readBlock((await text(root, kind)).stdout);
      expect(at.instruments, kind).toBe(want);
    }
  }, 20_000);
});
