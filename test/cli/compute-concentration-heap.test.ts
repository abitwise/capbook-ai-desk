// CAP-023 T6, the heavy file (ADR-0001 "Heavy-child test harness", gf-arch72):
// criterion 7, NFR-15 for `compute` with exposure maps. The CAP-022 criterion 18
// book (test/cli/compute-heap.test.ts, not edited) as is, but instruments.yaml is
// the gap-free block master (Security be801775, the instruments-heap `gapFree`
// shape): every entry has a sleeve and one-name sector, country and currency
// maps, written through dist stringifyBook 1024 entries at a time as the CAP-011
// writer writes, with the most entries within both PARSE_WORK_MAX and
// VERSION_FILE_MAX_BYTES. Built at test time in a builder child (heap 4096 MiB),
// placed by hand and recorded in the ledger, never committed. compute --json then
// runs in a child under `node --max-old-space-size=1536`. Pass: the child exits 0
// and run() returns 0, not a heap abort. maxRSS, wall time and the concentration
// summary are recorded, never asserted. The test is never skipped. A heap abort
// is an NFR-15 finding for the Architect, never a test edit.
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { VERSION_FILE_MAX_BYTES } from "../../src/core/book/read.js";
import { PARSE_WORK_MAX } from "../../src/core/model/yaml.js";
import { makeBook } from "../helpers/book.js";

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../dist", rel)).href;
const HEAD_MAX_BYTES = 6291456;
const RATES = 201366;
const DATE = "2026-11-27";
const HEAP = 1536;

const BUILDER = `
const [{ serializeVersion }, { parseWork, PARSE_WORK_MAX }, ledger, { policyVersion },
  { buildPricesFile }, fs, path] = await Promise.all([
  import(${JSON.stringify(DIST("core/positions/version.js"))}),
  import(${JSON.stringify(DIST("core/model/yaml.js"))}),
  import(${JSON.stringify(DIST("core/book/ledger.js"))}),
  import(${JSON.stringify(DIST("core/policy/schema.js"))}),
  import(${JSON.stringify(DIST("core/prices/file.js"))}),
  import("node:fs"), import("node:path")]);
const { stringifyBook } = await import(${JSON.stringify(DIST("core/model/yaml.js"))});
const { root, headMax, rates, date, maxBytes } = JSON.parse(process.argv[1]);
const count = (text) => parseWork(text, Number.POSITIVE_INFINITY);
const put = (rel, bytes) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), bytes);
};

// Positions: the positions-diff-heap builder, one version, lower-case accounts.
const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CURRENCIES = [];
for (const a of L) for (const b of L) for (const c of L) CURRENCIES.push(a + b + c);
const FILE = "sha256:" + "1".repeat(64);
const version = (accounts, n) => {
  const cash = [];
  for (let i = 0; i < n; i++) {
    cash.push({ account: accounts[Math.floor(i / CURRENCIES.length)],
      currency: CURRENCIES[i % CURRENCIES.length], amount: "1" });
  }
  const used = accounts.slice(0, Math.ceil(n / CURRENCIES.length));
  return { schema: 1, parent: null, as_of: "2026-11-02",
    origin: { kind: "import", account: used[0], file: FILE, format: "csv", source: "x" },
    accounts: used.map((a) => ({ account: a, as_of: "2026-11-02" })),
    positions: [], cash };
};
const vCount = (accounts, n) =>
  count(new TextDecoder().decode(serializeVersion(version(accounts, n)).bytes));
const lower = [..."abcdefghijklmnopqrstuvwxyz"];
const per = CURRENCIES.length;
const c1 = vCount(lower, 1);
const row = vCount(lower, 2) - c1;
const acct = vCount(lower, per + 1) - vCount(lower, per) - row;
const model = (n) => c1 + (Math.ceil(n / per) - 1) * acct + (n - 1) * row;
let n = Math.floor((PARSE_WORK_MAX - c1) / row) + 1;
while (model(n) > PARSE_WORK_MAX) n--;
while (vCount(lower, n) > PARSE_WORK_MAX) n--;
while (vCount(lower, n + 1) <= PARSE_WORK_MAX) n++;
const v = serializeVersion(version(lower, n));
const positionsFile = "positions/0001-" + v.id.slice(7, 23) + ".yaml";
put(positionsFile, v.bytes);
const positions = { file: positionsFile, rows: n,
  work: count(new TextDecoder().decode(v.bytes)), workNext: vCount(lower, n + 1) };

// The policy: the policy-heap shape, the most sleeves within headMax bytes.
const sid = (i) => "s" + i.toString(36).padStart(4, "0");
const policyOf = (k) => ({ schema: 1, base_currency: "EUR",
  sleeves: Array.from({ length: k }, (_, i) => ({ id: sid(i), target: i === 0 ? 1 : 0 })),
  drift_band: { abs_pp: 5, rel_pct: 25 },
  cash: { floor: 0.05, excess_must_be_labelled: false },
  limits: { position_max_at_cost: 0.06, position_max_at_market: 0.1, sector_max: 0.25,
    country_max: 0.2, non_base_currency_max: 0.3 },
  monitoring: { stale_price_days: 7, stale_positions_days: 45 } });
const one = policyVersion(policyOf(1)).bytes.length;
const step = policyVersion(policyOf(2)).bytes.length - one;
const sleeves = 1 + Math.floor((headMax - one) / step);
const p = policyVersion(policyOf(sleeves));
const policyFile = "policy/0001-" + p.id.slice(7, 23) + ".yaml";
put(policyFile, p.bytes);
const policy = { file: policyFile, sleeves, bytes: p.bytes.length,
  bytesNext: policyVersion(policyOf(sleeves + 1)).bytes.length };

// The master: the gap-free block master, the most entries within the budget and
// the byte bound (instruments-heap gapFree and bookList).
const gapFree = (i) => ({ id: "F" + i.toString(36).toUpperCase().padStart(5, "0"),
  name: "n", type: "etf", currency: "EUR", sleeve: "growth",
  exposures: { sector: { a: 1 }, country: { a: 1 }, currency: { a: 1 } } });
const masterOf = (k) => {
  const parts = [];
  for (let i = 0; i < k; i += 1024) {
    parts.push(stringifyBook(Array.from({ length: Math.min(1024, k - i) }, (_, j) => gapFree(i + j))));
  }
  return parts.join("");
};
const fits = (text) => count(text) <= PARSE_WORK_MAX && Buffer.byteLength(text) <= maxBytes;
const w1 = count(masterOf(1000));
const iper = (count(masterOf(2000)) - w1) / 1000;
let m = 1000 + Math.floor((PARSE_WORK_MAX - w1) / iper);
while (!fits(masterOf(m))) m--;
while (fits(masterOf(m + 1))) m++;
const master = masterOf(m);
put("instruments.yaml", master);
const next = masterOf(m + 1);
const instruments = { rows: m, work: count(master), bytes: Buffer.byteLength(master),
  workNext: count(next), bytesNext: Buffer.byteLength(next) };

// The prices file: the prices-heap W1 shape, rates only.
const code = (k) => String.fromCharCode(65 + Math.floor(k / 676), 65 + (Math.floor(k / 26) % 26), 65 + (k % 26));
const CODES = 26 ** 3;
const rate = (i) => {
  const b = Math.floor(i / (CODES - 1));
  const q = i % (CODES - 1);
  return { base: code(b), quote: code(q >= b ? q + 1 : q), rate: "1", source: "manual" };
};
const pricesText = buildPricesFile({ closes: [], fx: Array.from({ length: rates }, (_, i) => rate(i)) });
const pricesFile = "prices/" + date + ".yaml";
put(pricesFile, pricesText);
const prices = { file: pricesFile, bytes: Buffer.byteLength(pricesText), work: count(pricesText) };

put(".capdesk/state.yaml", 'policy: "' + p.id + '"\\npositions: "' + v.id + '"\\n');
const files = [positionsFile, policyFile, "instruments.yaml", pricesFile, ".capdesk/state.yaml"]
  .map((rel) => ({ op: "write", path: rel,
    sha256: ledger.bareSha256(fs.readFileSync(path.join(root, rel))) }));
ledger.appendEntry(root, ledger.makeEntry(ledger.readLedger(root).at(-1), {
  at: "2026-11-28T12:00:00.000Z", command: "test record", profile: "interactive",
  run: null, files }));
process.stdout.write(JSON.stringify({ positions, policy, instruments, prices }));
`;

const CHILD = `
const { run } = await import(${JSON.stringify(DIST("cli/main.js"))});
const { argv } = JSON.parse(process.argv[1]);
const t0 = performance.now();
const r = await run(argv, { now: new Date("2026-11-28T12:00:00.000Z"), env: {},
  cwd: "/", host: "test-host", pid: process.pid });
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
let summary = null;
if (r.code === 0) {
  const d = JSON.parse(r.stdout).data;
  summary = { holdings: d.coverage.holdings, valued: d.coverage.valued,
    sleeves: d.weights === null ? null : d.weights.sleeves.length,
    concentrationNull: d.concentration === null,
    currencyNames: d.concentration === null ? null : d.concentration.currency.names.length,
    warnings: JSON.parse(r.stdout).warnings.map((w) => w.code) };
}
process.stdout.write(JSON.stringify({ code: r.code, stdoutBytes: r.stdout.length,
  stderr: r.stderr.slice(0, 2000), summary, wallMs, maxRssMiB }));
`;

interface Built {
  positions: { file: string; rows: number; work: number; workNext: number };
  policy: { file: string; sleeves: number; bytes: number; bytesNext: number };
  instruments: {
    rows: number;
    work: number;
    bytes: number;
    workNext: number;
    bytesNext: number;
  };
  prices: { file: string; bytes: number; work: number };
}

const spawn = (heap: number, script: string, arg: unknown) =>
  execFileSync(
    process.execPath,
    [
      `--max-old-space-size=${heap}`,
      "--input-type=module",
      "-e",
      script,
      JSON.stringify(arg),
    ],
    {
      encoding: "utf8",
      // The kill timer: a hung child is killed, and the test fails.
      timeout: 240_000,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );

describe("CAP-023 criterion 7: NFR-15, compute with the gap-free block master at its bound, under 1536 MiB", () => {
  it("compute --json exits 0 in a child under --max-old-space-size=1536", ({
    annotate,
  }) => {
    const root = makeBook();
    const built = JSON.parse(
      spawn(4096, BUILDER, {
        root,
        headMax: HEAD_MAX_BYTES,
        rates: RATES,
        date: DATE,
        maxBytes: VERSION_FILE_MAX_BYTES,
      }),
    ) as Built;
    const { positions, policy, instruments, prices } = built;
    // Each file at its writer's bound: within it, and one more entry over it.
    expect(positions.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(positions.workNext).toBeGreaterThan(PARSE_WORK_MAX);
    expect(statSync(path.join(root, positions.file)).size).toBeLessThanOrEqual(
      VERSION_FILE_MAX_BYTES,
    );
    expect(policy.bytes).toBeGreaterThanOrEqual(6000000);
    expect(policy.bytes).toBeLessThanOrEqual(HEAD_MAX_BYTES);
    expect(policy.bytesNext).toBeGreaterThan(HEAD_MAX_BYTES);
    // The gap-free master: within both bounds, and one more entry over one of them.
    expect(instruments.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(instruments.bytes).toBeLessThanOrEqual(VERSION_FILE_MAX_BYTES);
    expect(
      instruments.workNext > PARSE_WORK_MAX ||
        instruments.bytesNext > VERSION_FILE_MAX_BYTES,
    ).toBe(true);
    // The prices-heap W1 file (CAP-021 criterion 13 case 1).
    expect(prices.bytes).toBe(15303837);
    expect(prices.work).toBe(144178491);

    const got = JSON.parse(
      spawn(HEAP, CHILD, {
        argv: ["compute", "--book", root, "--as-of", DATE, "--json"],
      }),
    ) as {
      code: number;
      stdoutBytes: number;
      stderr: string;
      summary: Record<string, unknown> | null;
      wallMs: number;
      maxRssMiB: number;
    };
    const line = `compute --json: exit ${got.code}, maxRSS ${got.maxRssMiB} MiB, wall ${got.wallMs} ms, stdout ${got.stdoutBytes} bytes; ${positions.rows} cash rows, ${policy.sleeves} sleeves (${policy.bytes} bytes), ${instruments.rows} gap-free master rows (${instruments.bytes} bytes), ${RATES} rates; concentration ${JSON.stringify(got.summary === null ? null : { isNull: got.summary.concentrationNull, currencyNames: got.summary.currencyNames })} (heap limit ${HEAP} MiB)`;
    console.log(`CAP-023 criterion 7: ${line}`);
    void annotate(line);
    expect(got.stderr).toBe("");
    expect(got.code).toBe(0);
    expect(got.summary).toMatchObject({
      holdings: positions.rows,
      sleeves: policy.sleeves,
      warnings: [],
    });
  }, 600_000);
});
