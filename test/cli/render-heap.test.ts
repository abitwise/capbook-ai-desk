// CAP-030 T10, the heavy file (ADR-0001 "Heavy-child test harness", gf-arch72):
// criterion 15, NFR-15 for `render`. Each case runs `render` in a child under
// `node --max-old-space-size=1536` on a book built at test time and never
// committed. Pass: the child exits 0, not a heap abort (SIGABRT, exit 134).
// maxRSS and wall time are recorded, never asserted. The test is never skipped.
// A heap abort is an NFR-15 finding for the Architect, never a test edit.
// - (a) the CAP-022 criterion 18 book (the builder copied from
//   compute-heap.test.ts, which is not edited): `render weights --json`;
// - (b) the largest gap-free master `instruments set` accepts within the parse
//   budget (the instruments-heap bookList shape, CAP-011 criterion 16), with
//   one position row per instrument up to the positions store's bound, so the
//   `instruments=` canonical JSON holds the most entries: `render weights --json`;
// - (c) `unknowns.yaml` with the most entries the writer accepts within 16777216
//   bytes (the instruments-heap criterion 18 shape): `render unknowns --json`;
// - (d) CAP-030 Security R1: 16 held, priced instruments, each with one sector
//   name of about 1 MiB of `|` behind a two-byte character, `sector_max` 0, so
//   every name is in breach: `render concentration` in text mode;
// - (e) CAP-046 criteria 16 and 22: the two largest position versions with no row
//   in common, and one finished `status` manifest of 16777216 bytes naming the
//   first: `render changes` with and with no `--since`.
// - (f) CAP-028 criterion 10: the book of (a) with `unknowns.yaml`, `strategy.md`, a
//   digest and a profile at their bounds, 11000 more ledger entries and an open run
//   whose manifest is near its reserve: `context`, `context --run` and `show` for
//   each record kind of the Desk Lead and the Strategist.
// The book of (a) is built once, for (a) and (f).
// On (a), with `unknowns.yaml` at its bound, and on (b), `render stale --json` and
// `render inbox --json` run too (CAP-046 criterion 16).
// Each bound is asserted before the run: within it, and one more entry over it.
// After (a), (b), (c) and (e) the same book is rendered once more in text mode (no
// `--json`): the whole block goes through the document escape (NFR-15).
import { execFileSync, spawnSync } from "node:child_process";
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import {
  bareSha256,
  entryLine,
  makeEntry,
  readLedger,
} from "../../src/core/book/ledger.js";
import { VERSION_FILE_MAX_BYTES } from "../../src/core/book/read.js";
import { storedUnknown, syncUnknowns } from "../../src/core/book/unknowns.js";
import {
  PARSE_WORK_MAX,
  parseWork,
  stringifyBook,
} from "../../src/core/model/yaml.js";
import { policyVersion, type Policy } from "../../src/core/policy/schema.js";
import { buildPricesFile } from "../../src/core/prices/file.js";
import {
  serializeVersion,
  type PositionVersion,
} from "../../src/core/positions/version.js";
import { startRun } from "../../src/core/run/commands.js";
import {
  checkManifestWrite,
  MANIFEST_FULL,
  MANIFEST_RESERVE,
  manifestFile,
  manifestText,
  readManifest,
} from "../../src/core/run/manifest.js";
import { HOST, makeBook, NOW, recordHandEdit } from "../helpers/book.js";

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../dist", rel)).href;
const HEAD_MAX_BYTES = 6291456;
const RATES = 201366;
const DATE = "2026-11-27";
const LIMIT = VERSION_FILE_MAX_BYTES;
/** The child's SIGKILL timer: a safety net, not a speed claim (gf-arch72 rule 4). */
const KILL_MS = 240_000;

const BUILDER_A = `
const [{ serializeVersion }, { parseWork, PARSE_WORK_MAX }, ledger, { policyVersion },
  { buildPricesFile }, fs, path] = await Promise.all([
  import(${JSON.stringify(DIST("core/positions/version.js"))}),
  import(${JSON.stringify(DIST("core/model/yaml.js"))}),
  import(${JSON.stringify(DIST("core/book/ledger.js"))}),
  import(${JSON.stringify(DIST("core/policy/schema.js"))}),
  import(${JSON.stringify(DIST("core/prices/file.js"))}),
  import("node:fs"), import("node:path")]);
const { root, headMax, rates, date } = JSON.parse(process.argv[1]);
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

// The master: the JSON-flow rows of the policy-heap test, the most within the budget.
const irow = (i) => '{"id":"I' + i.toString(36).toUpperCase().padStart(5, "0") +
  '","name":"n","type":"etf","currency":"EUR"}';
const instrumentsOf = (k) => "[" + Array.from({ length: k }, (_, i) => irow(i)).join(",") + "]";
const w1 = count(instrumentsOf(1000));
const iper = (count(instrumentsOf(2000)) - w1) / 1000;
const m = 1000 + Math.floor((PARSE_WORK_MAX - w1) / iper);
const master = instrumentsOf(m);
put("instruments.yaml", master);
const instruments = { rows: m, work: count(master), workNext: count(instrumentsOf(m + 1)) };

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

/** (e): the two versions of positions-diff-heap.test.ts (copied), V2 the head. */
const BUILDER_E = `
const [{ serializeVersion }, { parseWork, PARSE_WORK_MAX }, ledger, fs, path] = await Promise.all([
  import(${JSON.stringify(DIST("core/positions/version.js"))}),
  import(${JSON.stringify(DIST("core/model/yaml.js"))}),
  import(${JSON.stringify(DIST("core/book/ledger.js"))}),
  import("node:fs"), import("node:path")]);
const { root } = JSON.parse(process.argv[1]);
const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CURRENCIES = [];
for (const a of L) for (const b of L) for (const c of L) CURRENCIES.push(a + b + c);
const FILE = "sha256:" + "1".repeat(64);
const version = (accounts, nRows, parent, source) => {
  const cash = [];
  for (let i = 0; i < nRows; i++) {
    cash.push({ account: accounts[Math.floor(i / CURRENCIES.length)],
      currency: CURRENCIES[i % CURRENCIES.length], amount: "1" });
  }
  const used = accounts.slice(0, Math.ceil(nRows / CURRENCIES.length));
  return { schema: 1, parent, as_of: "2026-11-02",
    origin: { kind: "import", account: used[0], file: FILE, format: "csv", source },
    accounts: used.map((a) => ({ account: a, as_of: "2026-11-02" })),
    positions: [], cash };
};
const count = (accounts, n, parent) => parseWork(new TextDecoder().decode(
  serializeVersion(version(accounts, n, parent, "x")).bytes), Number.POSITIVE_INFINITY);
// The largest version the writer accepts (CAP-094): the most rows whose parse work
// is at most PARSE_WORK_MAX. count(A, N) = c11 + (A-1)*acct + (N-1)*row, measured
// on small versions, then checked on the full text (N fits, N + 1 does not).
function largest(accounts, parent) {
  const per = CURRENCIES.length;
  const c11 = count(accounts, 1, parent);
  const row = count(accounts, 2, parent) - c11;
  const acct = count(accounts, per + 1, parent) - count(accounts, per, parent) - row;
  const model = (n) => c11 + (Math.ceil(n / per) - 1) * acct + (n - 1) * row;
  let n = Math.floor((PARSE_WORK_MAX - c11) / row) + 1;
  while (model(n) > PARSE_WORK_MAX) n--;
  while (count(accounts, n, parent) > PARSE_WORK_MAX) n--;
  while (count(accounts, n + 1, parent) <= PARSE_WORK_MAX) n++;
  if (Math.ceil(n / per) > accounts.length) throw new Error("too few accounts");
  const out = serializeVersion(version(accounts, n, parent, "x"));
  const work = parseWork(new TextDecoder().decode(out.bytes));
  const workNext = count(accounts, n + 1, parent);
  return { ...out, rows: n, accounts: Math.ceil(n / per), work, workNext };
}
const lower = [..."abcdefghijklmnopqrstuvwxyz"];
const upper = [...L];
const v1 = largest(lower, null);
const v2 = largest(upper, v1.id);
const put = (rel, bytes) => fs.writeFileSync(path.join(root, rel), bytes);
fs.mkdirSync(path.join(root, "positions"), { recursive: true });
const f1 = "positions/0001-" + v1.id.slice(7, 23) + ".yaml";
const f2 = "positions/0002-" + v2.id.slice(7, 23) + ".yaml";
put(f1, v1.bytes);
put(f2, v2.bytes);
put(".capdesk/state.yaml", 'policy: null\\npositions: "' + v2.id + '"\\n');
const files = [f1, f2, ".capdesk/state.yaml"].map((rel) =>
  ({ op: "write", path: rel, sha256: ledger.bareSha256(fs.readFileSync(path.join(root, rel))) }));
ledger.appendEntry(root, ledger.makeEntry(ledger.readLedger(root).at(-1), {
  at: "2026-11-28T12:00:00.000Z", command: "test record", profile: "interactive",
  run: null, files }));
const shown = (v, file) => ({ id: v.id, file, rows: v.rows, work: v.work, workNext: v.workNext });
process.stdout.write(JSON.stringify({ v1: shown(v1, f1), v2: shown(v2, f2) }));
`;

/** Runs run(argv) from dist; reports the exit, a summary of data, maxRSS and wall. */
const CHILD = `
const { run } = await import(${JSON.stringify(DIST("cli/main.js"))});
const { argv } = JSON.parse(process.argv[1]);
const t0 = performance.now();
const r = await run(argv, { now: new Date(${JSON.stringify(NOW)}), env: {},
  cwd: "/", host: "test-host", pid: process.pid });
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
let summary = null;
if (r.code === 0 && argv.includes("--json")) {
  const body = JSON.parse(r.stdout);
  summary = { kind: body.data.kind, refs: Object.keys(body.data.refs),
    instruments: body.data.refs.instruments ?? null,
    blockBytes: Buffer.byteLength(body.data.block),
    blockLines: body.data.block.split("\\n").length - 1,
    warnings: body.warnings.map((w) => w.code) };
}
process.stdout.write(JSON.stringify({ code: r.code, stdoutBytes: r.stdout.length,
  stderr: r.stderr.slice(0, 2000), summary, wallMs, maxRssMiB }));
`;

interface Got {
  code: number;
  stdoutBytes: number;
  stderr: string;
  summary: {
    kind: string;
    refs: string[];
    instruments: string | null;
    blockBytes: number;
    blockLines: number;
    warnings: string[];
  } | null;
  wallMs: number;
  maxRssMiB: number;
}

const builder = (heap: number, script: string, arg: unknown) =>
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
      timeout: KILL_MS,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );

/** One render child under 1536 MiB; a heap abort fails the status assert, never skips. */
function renderChild(
  label: string,
  argv: string[],
  annotate: (m: string) => unknown,
): Got {
  const out = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=1536",
      "--input-type=module",
      "-e",
      CHILD,
      JSON.stringify({ argv }),
    ],
    {
      encoding: "utf8",
      timeout: KILL_MS,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );
  const head = `${label}: child exit ${String(out.status)}, signal ${String(out.signal)}`;
  expect(out.status, `${head}\n${out.stderr.slice(0, 2000)}`).toBe(0);
  const got = JSON.parse(out.stdout) as Got;
  const line = `${head}; render exit ${got.code}, maxRSS ${got.maxRssMiB} MiB, wall ${got.wallMs} ms, stdout ${got.stdoutBytes} bytes, block ${got.summary?.blockBytes ?? 0} bytes (heap limit 1536 MiB)`;
  console.log(`CAP-030 criterion 15 ${line}`);
  void annotate(line);
  return got;
}

/** The same render in text mode: exit 0, and the whole block is stdout (ASCII blocks). */
function renderText(
  label: string,
  argv: string[],
  blockBytes: number | undefined,
  stderr: string | RegExp,
  annotate: (m: string) => unknown,
): void {
  const got = renderChild(`${label}, text mode`, argv, annotate);
  expect(got.code).toBe(0);
  expect(got.stdoutBytes).toBe(blockBytes);
  if (typeof stderr === "string") expect(got.stderr).toBe(stderr);
  else expect(got.stderr).toMatch(stderr);
}

const count = (text: string) => parseWork(text, Number.MAX_SAFE_INTEGER);
const bytes = (text: string) => Buffer.byteLength(text);
const id = (prefix: string, i: number) =>
  `${prefix}${i.toString(36).toUpperCase().padStart(5, "0")}`;

/** stringifyBook of the whole list, written 1024 entries at a time (the writer's form). */
function bookList<T>(items: readonly T[], map: (t: T) => unknown): string {
  if (items.length === 0) return stringifyBook([]);
  const parts: string[] = [];
  for (let i = 0; i < items.length; i += 1024) {
    parts.push(stringifyBook(items.slice(i, i + 1024).map(map)));
  }
  return parts.join("");
}

/** The most `k` with count(make(k)) within the budget: a linear guess, then exact. */
function most(
  make: (k: number) => string,
  within: (t: string) => boolean,
): number {
  const w1 = count(make(1000));
  const per = (count(make(2000)) - w1) / 1000;
  let k = 1000 + Math.floor((PARSE_WORK_MAX - w1) / per);
  while (!within(make(k))) k -= 1;
  while (within(make(k + 1))) k += 1;
  return k;
}

const gapFree = (i: number) => ({
  id: id("H", i),
  name: "n",
  type: "etf",
  currency: "EUR",
  sleeve: "growth",
  exposures: { sector: { a: 1 }, country: { a: 1 }, currency: { a: 1 } },
});

const POLICY: Policy = {
  schema: 1,
  base_currency: "EUR",
  sleeves: [{ id: "growth", target: 1 }],
  drift_band: { abs_pp: 5, rel_pct: 25 },
  cash: { floor: 0.05, excess_must_be_labelled: false },
  limits: {
    position_max_at_cost: 1,
    position_max_at_market: 1,
    sector_max: 1,
    country_max: 1,
    non_base_currency_max: 1,
  },
  monitoring: { stale_price_days: 7, stale_positions_days: 45 },
};

/** `unknowns.yaml` with the most entries the writer accepts within the byte bound. */
function fullUnknowns(): { text: string; entries: number } {
  const minimal = (i: number) => ({
    id: id("G", i),
    name: "n",
    type: "etf",
    currency: "EUR",
  });
  const unknownsOf = (k: number) =>
    bookList(
      syncUnknowns(
        [],
        Array.from({ length: k }, (_, i) => minimal(i)),
        2,
      ).unknowns,
      storedUnknown,
    );
  const uPer = (bytes(unknownsOf(2000)) - bytes(unknownsOf(1000))) / 1000;
  const g = Math.floor(LIMIT / uPer);
  const text = unknownsOf(g);
  expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
  expect(bytes(unknownsOf(g + 1))).toBeGreaterThan(LIMIT);
  expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
  return { text, entries: g * 4 };
}

interface BuiltA {
  positions: { file: string; rows: number; work: number; workNext: number };
  policy: { file: string; sleeves: number; bytes: number; bytesNext: number };
  instruments: { rows: number; work: number; workNext: number };
  prices: { bytes: number; work: number };
}
let bookOfA: { root: string; built: BuiltA } | undefined;
afterAll(() => {
  if (bookOfA !== undefined) {
    rmSync(bookOfA.root, { recursive: true, force: true });
  }
});

/** The CAP-022 criterion 18 book, built once; moved out of the per-test clean-up. */
function buildA(): { root: string; built: BuiltA } {
  if (bookOfA === undefined) {
    const root = mkdtempSync(path.join(tmpdir(), "capdesk-heap-a-"));
    renameSync(makeBook(), root);
    const built = JSON.parse(
      builder(4096, BUILDER_A, {
        root,
        headMax: HEAD_MAX_BYTES,
        rates: RATES,
        date: DATE,
      }),
    ) as BuiltA;
    bookOfA = { root, built };
  }
  return bookOfA;
}

/** Runs run(argv) from dist with --json; what (f) needs of the envelope. */
const PACK_CHILD = `
const { run } = await import(${JSON.stringify(DIST("cli/main.js"))});
const { argv } = JSON.parse(process.argv[1]);
const t0 = performance.now();
const r = await run([...argv, "--json"], { now: new Date(${JSON.stringify(NOW)}), env: {},
  cwd: "/", host: "test-host", pid: process.pid });
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
const { data, errors, warnings } = JSON.parse(r.stdout);
process.stdout.write(JSON.stringify({ code: r.code, stdoutBytes: r.stdout.length,
  errors: errors.map((e) => e.code), warnings: warnings.map((w) => w.code),
  pack: data.pack ?? null, path: data.path ?? null, bytes: data.bytes ?? null,
  wallMs, maxRssMiB }));
`;

interface PackGot {
  code: number;
  stdoutBytes: number;
  errors: string[];
  warnings: string[];
  pack: string | null;
  path: string | null;
  bytes: number | null;
  wallMs: number;
  maxRssMiB: number;
}

/** One child of (f) under 1536 MiB; a heap abort fails the status assert, never skips. */
function packChild(
  label: string,
  argv: string[],
  annotate: (m: string) => unknown,
): PackGot {
  const out = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=1536",
      "--input-type=module",
      "-e",
      PACK_CHILD,
      JSON.stringify({ argv }),
    ],
    {
      encoding: "utf8",
      timeout: KILL_MS,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );
  const head = `(f) ${label}: child exit ${String(out.status)}, signal ${String(out.signal)}`;
  expect(out.status, `${head}\n${out.stderr.slice(0, 2000)}`).toBe(0);
  const got = JSON.parse(out.stdout) as PackGot;
  const line = `${head}; exit ${got.code}, maxRSS ${got.maxRssMiB} MiB, wall ${got.wallMs} ms, stdout ${got.stdoutBytes} bytes (heap limit 1536 MiB)`;
  console.log(`CAP-028 criterion 10 ${line}`);
  void annotate(line);
  return got;
}

/** CAP-046 criterion 16: `render stale` and `render inbox` on the book of (a) or (b). */
function staleAndInbox(
  label: string,
  root: string,
  annotate: (m: string) => unknown,
): void {
  for (const [kind, refs] of [
    ["stale", ["policy", "positions", "prices"]],
    ["inbox", ["policy", "positions", "prices", "unknowns"]],
  ] as const) {
    const got = renderChild(
      `${label} render ${kind} --json (CAP-046 criterion 16)`,
      ["render", kind, "--book", root, "--as-of", DATE, "--json"],
      annotate,
    );
    expect(got.stderr).toBe("");
    expect(got.code).toBe(0);
    expect(got.summary).toMatchObject({ kind, refs, warnings: [] });
  }
}

/** One account, one row per instrument of `ids`. */
const versionOf = (ids: readonly string[]): PositionVersion => ({
  schema: 1,
  parent: null,
  as_of: "2026-11-02",
  origin: {
    kind: "import",
    account: "a",
    file: `sha256:${"1".repeat(64)}`,
    format: "csv",
    source: "x",
  },
  accounts: [{ account: "a", as_of: "2026-11-02" }],
  positions: ids.map((instrument) => ({
    account: "a",
    instrument,
    quantity: "1",
    cost_basis: "1",
    currency: "EUR",
  })),
  cash: [],
});

const positionsText = (ids: readonly string[]) =>
  new TextDecoder().decode(serializeVersion(versionOf(ids)).bytes);

describe("criterion 15: NFR-15, render under 1536 MiB", () => {
  it("(a) the CAP-022 criterion 18 book: render weights --json exits 0", ({
    annotate,
  }) => {
    const { root, built } = buildA();
    const { positions, policy, instruments, prices } = built;
    expect(positions.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(positions.workNext).toBeGreaterThan(PARSE_WORK_MAX);
    expect(statSync(path.join(root, positions.file)).size).toBeLessThanOrEqual(
      LIMIT,
    );
    expect(policy.bytes).toBeLessThanOrEqual(HEAD_MAX_BYTES);
    expect(policy.bytesNext).toBeGreaterThan(HEAD_MAX_BYTES);
    expect(instruments.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(instruments.workNext).toBeGreaterThan(PARSE_WORK_MAX);
    expect(prices.bytes).toBe(15303837);
    expect(prices.work).toBe(144178491);

    const got = renderChild(
      `(a) render weights --json, ${positions.rows} cash rows, ${policy.sleeves} sleeves, ${instruments.rows} master rows, ${RATES} rates`,
      ["render", "weights", "--book", root, "--as-of", DATE, "--json"],
      annotate,
    );
    expect(got.stderr).toBe("");
    expect(got.code).toBe(0);
    expect(got.summary).toMatchObject({
      kind: "weights",
      refs: ["instruments", "policy", "positions", "prices"],
      warnings: [],
    });
    renderText(
      `(a) render weights`,
      ["render", "weights", "--book", root, "--as-of", DATE],
      got.summary?.blockBytes,
      "",
      annotate,
    );
    // `inbox` reads unknowns.yaml too, so it is put at its bound first.
    writeFileSync(path.join(root, "unknowns.yaml"), fullUnknowns().text);
    recordHandEdit(root, "unknowns.yaml");
    staleAndInbox("(a)", root, annotate);
  }, 900_000);

  it("(b) the most held master entries in instruments=: render weights --json exits 0", ({
    annotate,
  }) => {
    const masterOf = (k: number) =>
      bookList(
        Array.from({ length: k }, (_, i) => i),
        gapFree,
      );
    const masterWithin = (t: string) =>
      count(t) <= PARSE_WORK_MAX && bytes(t) <= LIMIT;
    const n = most(masterOf, masterWithin);
    const master = masterOf(n);
    expect(masterWithin(master)).toBe(true);
    expect(masterWithin(masterOf(n + 1))).toBe(false);

    const ids = Array.from({ length: n }, (_, i) => id("H", i));
    const posWithin = (t: string) =>
      count(t) <= PARSE_WORK_MAX && bytes(t) <= LIMIT;
    const rowsOf = (k: number) => positionsText(ids.slice(0, k));
    const p = posWithin(rowsOf(n)) ? n : most(rowsOf, posWithin);
    expect(posWithin(rowsOf(p))).toBe(true);
    // Either every instrument is held, or one more row is over the store's bound.
    expect(
      p === n || !posWithin(positionsText([...ids.slice(0, p), id("Z", 0)])),
    ).toBe(true);

    const root = makeBook();
    const pv = policyVersion(POLICY);
    const v = serializeVersion(versionOf(ids.slice(0, p)));
    const policyFile = `policy/0001-${pv.id.slice(7, 23)}.yaml`;
    const positionsFile = `positions/0001-${v.id.slice(7, 23)}.yaml`;
    writeFileSync(path.join(root, policyFile), pv.bytes);
    writeFileSync(path.join(root, positionsFile), v.bytes);
    writeFileSync(path.join(root, "instruments.yaml"), master);
    writeFileSync(path.join(root, "unknowns.yaml"), "[]\n");
    writeFileSync(
      path.join(root, ".capdesk/state.yaml"),
      `policy: "${pv.id}"\npositions: "${v.id}"\n`,
    );
    recordHandEdit(
      root,
      policyFile,
      positionsFile,
      "instruments.yaml",
      "unknowns.yaml",
      ".capdesk/state.yaml",
    );

    const got = renderChild(
      `(b) render weights --json, ${n} gap-free master entries (${bytes(master)} bytes, count ${count(master)}), ${p} held`,
      ["render", "weights", "--book", root, "--as-of", DATE, "--json"],
      annotate,
    );
    expect(got.stderr).toBe("");
    expect(got.code).toBe(0);
    expect(got.summary?.refs).toEqual([
      "instruments",
      "policy",
      "positions",
      "prices",
    ]);
    expect(got.summary?.instruments).toMatch(/^sha256:[0-9a-f]{64}$/);
    // No prices file: every row is PRICE_NEVER (ADR-0017 decision 9).
    expect(got.summary?.warnings).toEqual(["WEIGHTS_UNAVAILABLE"]);
    renderText(
      `(b) render weights`,
      ["render", "weights", "--book", root, "--as-of", DATE],
      got.summary?.blockBytes,
      /^capdesk: WEIGHTS_UNAVAILABLE: /,
      annotate,
    );
    staleAndInbox("(b)", root, annotate);
  }, 900_000);

  it("(c) unknowns.yaml at the writer's bound: render unknowns --json exits 0", ({
    annotate,
  }) => {
    const { text, entries } = fullUnknowns();
    const root = makeBook();
    writeFileSync(path.join(root, "unknowns.yaml"), text);
    recordHandEdit(root, "unknowns.yaml");
    const got = renderChild(
      `(c) render unknowns --json, ${entries} unknowns (${bytes(text)} bytes, count ${count(text)})`,
      ["render", "unknowns", "--book", root, "--as-of", DATE, "--json"],
      annotate,
    );
    expect(got.stderr).toBe("");
    expect(got.code).toBe(0);
    expect(got.summary).toMatchObject({
      kind: "unknowns",
      refs: ["unknowns"],
      warnings: [],
    });
    // Header, separator and one row per unknown.
    expect(got.summary?.blockLines).toBe(entries + 4);
    renderText(
      `(c) render unknowns`,
      ["render", "unknowns", "--book", root, "--as-of", DATE],
      got.summary?.blockBytes,
      "",
      annotate,
    );
  }, 900_000);

  it("(d) 16 sector names of about 1 MiB of pipes, all in breach: render concentration (text) exits 0", ({
    annotate,
  }) => {
    const HELD = 16;
    const PIPES = 1_048_174;
    // A distinct letter, U+0101 (two-byte strings in the engine), then the pipes.
    const sector = (i: number) =>
      `${String.fromCharCode(65 + i)}${String.fromCodePoint(0x101)}${"|".repeat(PIPES)}`;
    const entry = (i: number) => ({
      ...gapFree(i),
      exposures: {
        sector: { [sector(i)]: 1 },
        country: { a: 1 },
        currency: { a: 1 },
      },
    });
    const masterOf = (k: number) =>
      bookList(
        Array.from({ length: k }, (_, i) => i),
        entry,
      );
    const master = masterOf(HELD);
    // Within the writer's bounds, one more entry over the bytes, each entry alone
    // within the input-file bound.
    expect(bytes(master)).toBeLessThanOrEqual(LIMIT);
    expect(count(master)).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(bytes(masterOf(HELD + 1))).toBeGreaterThan(LIMIT);
    for (let i = 0; i < HELD; i++)
      expect(bytes(bookList([i], entry))).toBeLessThanOrEqual(1_048_576);

    const ids = Array.from({ length: HELD }, (_, i) => id("H", i));
    const root = makeBook();
    const pv = policyVersion({
      ...POLICY,
      limits: { ...POLICY.limits, sector_max: 0 },
    });
    const v = serializeVersion(versionOf(ids));
    const prices = buildPricesFile({
      closes: ids.map((instrument) => ({
        instrument,
        close: "1",
        currency: "EUR",
        source: "manual" as const,
      })),
      fx: [],
    });
    const policyFile = `policy/0001-${pv.id.slice(7, 23)}.yaml`;
    const positionsFile = `positions/0001-${v.id.slice(7, 23)}.yaml`;
    const pricesFile = `prices/${DATE}.yaml`;
    writeFileSync(path.join(root, policyFile), pv.bytes);
    writeFileSync(path.join(root, positionsFile), v.bytes);
    writeFileSync(path.join(root, "instruments.yaml"), master);
    writeFileSync(path.join(root, "unknowns.yaml"), "[]\n");
    writeFileSync(path.join(root, pricesFile), prices);
    writeFileSync(
      path.join(root, ".capdesk/state.yaml"),
      `policy: "${pv.id}"\npositions: "${v.id}"\n`,
    );
    recordHandEdit(
      root,
      policyFile,
      positionsFile,
      "instruments.yaml",
      "unknowns.yaml",
      pricesFile,
      ".capdesk/state.yaml",
    );

    const got = renderChild(
      `(d) render concentration, ${HELD} held sector names of ${PIPES + 2} characters (master ${bytes(master)} bytes, count ${count(master)})`,
      ["render", "concentration", "--book", root, "--as-of", DATE],
      annotate,
    );
    expect(got.stderr).toBe("");
    expect(got.code).toBe(0);
    // Each name is doubled by the markdown escape and written twice, in breach.
    expect(got.stdoutBytes).toBeGreaterThanOrEqual(4 * HELD * PIPES);
  }, 900_000);

  it("(e) CAP-046 criteria 16 and 22: two versions and a status manifest at their bounds: render changes exits 0", ({
    annotate,
  }) => {
    const root = makeBook();
    const started = startRun(
      root,
      {
        command: "run start",
        profile: "interactive",
        now: NOW,
        pid: process.pid,
        host: HOST,
      },
      {
        asOf: DATE,
        workflow: "status",
        dispatch: "role-load",
        harness: null,
        coreVersion: "0.0.0",
      },
    );
    expect(started.ok).toBe(true);
    const read = readManifest(root, "0001-status");
    if (!read.ok) throw new Error("(e): the started manifest");
    const { v1, v2 } = JSON.parse(builder(4096, BUILDER_E, { root })) as Record<
      "v1" | "v2",
      { id: string; file: string; rows: number; work: number; workNext: number }
    >;
    for (const v of [v1, v2]) {
      expect(v.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(v.workNext).toBeGreaterThan(PARSE_WORK_MAX);
      expect(statSync(path.join(root, v.file)).size).toBeLessThanOrEqual(LIMIT);
    }

    // The finished run names V1; its `omitted[]` fills it to the byte limit exactly,
    // with 4-letter items: near the parse-work limit too.
    const finished = (items: number, last: number) =>
      manifestText({
        ...read.manifest,
        status: "finished",
        finished_at: NOW,
        positions: v1.id,
        roles: [
          {
            role: "pad",
            pack: "p",
            pack_bytes: 0,
            omitted: [...Array<string>(items).fill("aaaa"), "a".repeat(last)],
          },
        ],
      });
    const base = bytes(finished(0, 0));
    const per = bytes(finished(1, 0)) - base;
    const items = Math.floor((LIMIT - base) / per);
    const last = LIMIT - base - items * per;
    const text = finished(items, last);
    const check = (t: string) =>
      checkManifestWrite(t, new TextEncoder().encode(t), MANIFEST_FULL);
    expect(bytes(text)).toBe(LIMIT);
    expect(check(text)).toBeNull();
    expect(check(finished(items, last + 1))?.code).toBe("VERSION_TOO_LARGE");
    const file = manifestFile("0001-status");
    writeFileSync(path.join(root, file), text);
    recordHandEdit(root, file);

    const argv = ["render", "changes", "--book", root, "--as-of", DATE];
    const rows = `${v1.rows} and ${v2.rows} cash rows, none in common`;
    const since = renderChild(
      `(e) render changes --since <base> --json, ${rows} (CAP-046 criterion 16)`,
      [...argv, "--since", v1.id, "--json"],
      annotate,
    );
    const walked = renderChild(
      `(e) render changes --json, ${rows}, a manifest of ${LIMIT} bytes (count ${count(text)}) (CAP-046 criterion 22)`,
      [...argv, "--json"],
      annotate,
    );
    for (const got of [since, walked]) {
      expect(got.stderr).toBe("");
      expect(got.code).toBe(0);
      expect(got.summary).toMatchObject({
        kind: "changes",
        refs: ["base", "positions"],
        warnings: [],
      });
      // Begin, title, empty line, header, separator, one row per change, end.
      expect(got.summary?.blockLines).toBe(v1.rows + v2.rows + 6);
    }
    expect(walked.summary?.blockBytes).toBe(since.summary?.blockBytes);
    renderText(
      `(e) render changes`,
      argv,
      walked.summary?.blockBytes,
      "",
      annotate,
    );
  }, 900_000);

  it("(f) CAP-028 criterion 10: every file the two packs read at its bound: context and show keep within the heap", ({
    annotate,
  }) => {
    const { root, built } = buildA();
    const put = (rel: string, text: string) => {
      mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      writeFileSync(path.join(root, rel), text);
      return rel;
    };
    // U+0001 is the densest escape: one byte becomes four.
    const dense = String.fromCodePoint(1).repeat(1_048_576);
    recordHandEdit(
      root,
      put("unknowns.yaml", fullUnknowns().text),
      put("strategy.md", dense),
      put(`reports/strategy-digest/${DATE}-0001.md`, dense),
      put(`reports/profile/${DATE}-0001.md`, dense),
    );

    const run = "0001-setup";
    const opened = packChild(
      "run start (set-up)",
      [
        ...["run", "start", "--workflow", "setup", "--dispatch", "role-load"],
        ...["--as-of", DATE, "--book", root],
      ],
      annotate,
    );
    expect(opened.errors).toEqual([]);
    const read = readManifest(root, run);
    if (!read.ok) throw new Error("(f): the started manifest");
    // Many short items, so it is near the parse-work reserve too; 4096 bytes are
    // left for the entries of the two packs stored below.
    const padded = (items: number) =>
      manifestText({
        ...read.manifest,
        roles: [
          {
            role: "pad",
            pack: "p",
            pack_bytes: 0,
            omitted: Array<string>(items).fill("aaaa"),
          },
        ],
      });
    const base = bytes(padded(0));
    const per = bytes(padded(1001)) - bytes(padded(1000));
    const room = MANIFEST_RESERVE.maxBytes - 4096;
    const text = padded(Math.floor((room - base) / per));
    expect(bytes(text)).toBeLessThanOrEqual(room + per);
    expect(bytes(text)).toBeGreaterThan(room - 1024);
    expect(
      checkManifestWrite(
        text,
        new TextEncoder().encode(text),
        MANIFEST_RESERVE,
      ),
    ).toBeNull();
    recordHandEdit(root, put(manifestFile(run), text));

    // Three years at ten entries a day: the ledger has no bound.
    let last = readLedger(root).at(-1);
    const files = [
      "unknowns.yaml",
      built.policy.file,
      built.positions.file,
    ].map((rel) => ({
      op: "write" as const,
      path: rel,
      sha256: bareSha256(readFileSync(path.join(root, rel))),
    }));
    const lines: string[] = [];
    for (let i = 0; i < 11_000; i++) {
      last = makeEntry(last, {
        at: NOW,
        command: "test record",
        profile: "interactive",
        run: null,
        files,
      });
      lines.push(entryLine(last));
    }
    appendFileSync(path.join(root, ".capdesk/ledger.jsonl"), lines.join(""));

    const at = ["--as-of", DATE, "--book", root];
    const records = new Map<string, string>();
    for (const role of ["desk-lead", "strategist"]) {
      const argv = ["context", role, "--workflow", "setup", ...at];
      const stored = packChild(
        `context ${role} --run`,
        [...argv, "--run", run],
        annotate,
      );
      const printed = packChild(`context ${role}`, argv, annotate);
      for (const got of [stored, printed]) {
        expect(got.errors).toEqual([]);
        expect(got.warnings).toEqual([]);
        expect(got.code).toBe(0);
      }
      expect(stored.path).toMatch(new RegExp(`^runs/${run}/packs/${role}-`));
      expect(printed.pack).toBe(stored.pack);
      const listed = (printed.pack ?? "").matchAll(
        /`capdesk show '(([^:]+):[^']+)'/g,
      );
      for (const [, record = "", kind = ""] of listed)
        records.set(kind, record);
    }
    expect([...records.keys()]).toEqual([
      "desk-lead-digest",
      "desk-lead-profile",
      "desk-lead-unknowns",
      "strategist-strategy",
      "strategist-policy",
      "strategist-profile",
    ]);
    for (const [kind, record] of records) {
      const got = packChild(`show ${kind}`, ["show", record, ...at], annotate);
      expect(got.errors).toEqual([]);
      expect(got.code).toBe(0);
      expect(got.bytes).toBeGreaterThan(1_048_576);
    }
    // The inbox was placed, so it has no record: with a wrong hash it is built in
    // full and then refused.
    const inbox = packChild(
      "show desk-lead-inbox, a wrong hash",
      [
        "show",
        "desk-lead-inbox:desk-lead-inbox/current@0000000000000000",
        ...at,
      ],
      annotate,
    );
    expect([inbox.code, inbox.errors]).toEqual([2, ["REF_NOT_FOUND"]]);
  }, 2_940_000);
});
