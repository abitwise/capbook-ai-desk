// CAP-123, the heavy file (ADR-0001 "Heavy-child test harness", gf-arch72):
// `positions import` at the write bounds, each run in a child process from dist.
// Criterion 1: a built version over 16777216 bytes (the byte message), and one at
// most 16777216 bytes but over PARSE_WORK_MAX (the P4 message), refuse on the dry
// run and on the apply with exactly 1 VERSION_TOO_LARGE and 0 bytes changed.
// Criterion 2 (NFR-15, F-074-1): the accepted and the refused apply, on the
// densest head the writer accepts and an instrument master at its bound, under
// `node --max-old-space-size=1536`. The refused apply of criterion 2 is also
// criterion 1's P4 case, asserted once against both.
// Every fixture is built at test time, in a builder child (heap 4096 MiB) so this
// worker never parses a 16 MiB version: heads go through storeScopedVersion, every
// size and count is measured with the core's buildScoped, serializeVersion and
// parseWork, and the parent asserts them. Nothing is committed. The children's
// exit is asserted; maxRSS and wall time are recorded, never asserted. A heap
// abort is an NFR-15 finding for the Architect, never a test edit.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import {
  PARSE_WORK_MAX,
  parseWork,
  stringifyBook,
} from "../../src/core/model/yaml.js";
import {
  git,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import { mostEntriesWithin } from "../helpers/policy.js";

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../dist", rel)).href;
const MAIN = fileURLToPath(new URL("../../dist/cli/main.js", import.meta.url));
const LIMIT = 16777216;
const INPUT_MAX = 1048576;
const AS_OF = "2026-11-27";
/** The import's account, and the one-character account ids of the dense head. */
const ACCOUNT = "Z";
/** A child's SIGKILL timer: a safety net, not a speed claim (gf-arch72 rule 4). */
const KILL_MS = 120_000;
/** The builder child's SIGKILL timer, set above its measured time (see the notes). */
const BUILD_KILL_MS = 600_000;
/** A test's timeout: the builder, its children's timers, plus the parent's work. */
const timeout = (children: number) =>
  BUILD_KILL_MS + children * KILL_MS + 180_000;

const BYTES_MSG = `the new version would be larger than ${LIMIT} bytes`;
const WORK_MSG =
  "the new version would need more parse work than the read limit allows";
const HINT = `a version holds every account's rows, or the whole policy; the limit is ${LIMIT} bytes (16 MiB)`;

const count = (text: string) => parseWork(text, Number.MAX_SAFE_INTEGER);
const bytes = (text: string) => Buffer.byteLength(text);

// The builder child. It places a head through storeScopedVersion, writes the
// import files, and builds each import's version with the core (buildScoped,
// serializeVersion, parseWork) on the head it read back from the book.
//   mode "bytes": 3 accounts of long position rows (bytes bind long before the
//     parse-work count), then a cash import for a 4th account whose version is
//     over 16777216 bytes (criterion 1, the byte case);
//   mode "dense": the densest cash-only head (one-character accounts, three
//     capital-letter currencies, amount "1") that still lets the import fit in
//     PARSE_WORK_MAX, and the import (a) and (a) plus one more row (b).
const BUILDER = `
const [{ storeScopedVersion }, { buildScoped, serializeVersion, parseVersion },
  { parseWork, PARSE_WORK_MAX }, { readHeads, readVersion }, fs, path, crypto] =
  await Promise.all([
    import(${JSON.stringify(DIST("core/positions/store.js"))}),
    import(${JSON.stringify(DIST("core/positions/version.js"))}),
    import(${JSON.stringify(DIST("core/model/yaml.js"))}),
    import(${JSON.stringify(DIST("core/book/versions.js"))}),
    import("node:fs"), import("node:path"), import("node:crypto")]);
const spec = JSON.parse(process.argv[1]);
const { root, dir, limit, now } = spec;
const ctx = { command: "test import heap", profile: "interactive", run: null,
  now, pid: process.pid, host: "test-host" };
const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CURRENCIES = [];
for (const a of L) for (const b of L) for (const c of L) CURRENCIES.push(a + b + c);
const FILE = "sha256:" + "1".repeat(64);
const HEAD_AS_OF = "2026-11-02";
const text = (v) => new TextDecoder().decode(serializeVersion(v).bytes);
const work = (v) => parseWork(text(v), Number.MAX_SAFE_INTEGER);
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const store = (account, positions, cash) => {
  const r = storeScopedVersion(root, ctx, { account, asOf: HEAD_AS_OF, positions, cash,
    origin: { kind: "import", account, file: FILE, format: "csv", source: "x" } });
  if (!r.ok) throw new Error("store " + account + ": " + JSON.stringify(r.errors));
};
const header = "account,type,instrument,isin,symbol,quantity,cost_basis,currency,amount\\n";
const readHead = () => {
  const heads = readHeads(root);
  const read = readVersion(root, "positions", heads.positions, "positions");
  const parsed = parseVersion(read.bytes, read.file);
  return { id: heads.positions, file: read.file, version: parsed.version,
    bytes: read.bytes.length, work: parseWork(new TextDecoder().decode(read.bytes), Number.MAX_SAFE_INTEGER) };
};
const importChange = (cashRows, positionRows, csvBytes) => ({ account: spec.account,
  asOf: spec.asOf, positions: positionRows, cash: cashRows,
  origin: { kind: "import", account: spec.account, file: "sha256:" + sha(csvBytes),
    format: "csv", source: "generic" } });
const measure = (head, change) => {
  const built = buildScoped(head.version, head.id, change);
  if (built.kind !== "version") throw new Error("the import is not a version");
  const out = serializeVersion(built.version);
  return { id: out.id, bytes: out.bytes.length,
    work: parseWork(new TextDecoder().decode(out.bytes), Number.MAX_SAFE_INTEGER) };
};
const cashOf = (account, codes, amount) => codes.map((currency) => ({ account, currency, amount }));
const cashCsv = (account, codes, amount) =>
  codes.map((c) => [account, "cash", "", "", "", "", "", c, amount].join(",") + "\\n").join("");
const out = {};

if (spec.mode === "bytes") {
  // Long position rows: a long instrument id and fixed-width suffix, so each row adds
  // the same bytes and the bytes bind far below PARSE_WORK_MAX.
  const heads = ["H1", "H2", "H3"];
  const rows = (account, n) => Array.from({ length: n }, (_, i) => ({ account,
    instrument: "H" + i.toString(36).toUpperCase().padStart(6, "0") + "-" + "X".repeat(spec.pad),
    quantity: "1", cost_basis: "1", currency: "USD" }));
  const amount = "1" + "0".repeat(spec.amountDigits);
  const codes = CURRENCIES.slice(0, spec.cashRows);
  const csv = Buffer.from(header + cashCsv(spec.account, codes, amount));
  fs.writeFileSync(path.join(dir, "import.csv"), csv);
  const change = importChange(cashOf(spec.account, codes, amount), [], csv);
  // The bytes the import adds to any head, and the bytes of one head row.
  const lengthOf = (c) => serializeVersion(buildScoped(null, null, c).version).bytes.length;
  const addedByImport = lengthOf(change);
  const rowChange = (n) => ({ account: heads[0], asOf: HEAD_AS_OF, positions: rows(heads[0], n),
    cash: [], origin: { kind: "import", account: heads[0], file: FILE, format: "csv", source: "x" } });
  const rowBytes = (lengthOf(rowChange(200)) - lengthOf(rowChange(100))) / 100;
  // The head ends about half of the import's bytes below the limit.
  const perAccount = Math.floor((limit - Math.floor(addedByImport / 2)) / heads.length / rowBytes);
  for (const account of heads) store(account, rows(account, perAccount), []);
  const head = readHead();
  out.head = { id: head.id, bytes: head.bytes, work: head.work, accounts: head.version.accounts.length,
    positions: head.version.positions.length, rowBytes };
  out.built = measure(head, change);
  out.csvBytes = csv.length;
  out.cashRows = codes.length;
} else {
  const accounts = [..."abcdefghijklmnopqrstuvwxyz"];
  const per = CURRENCIES.length;
  const position = { account: spec.account, instrument: spec.instrument, quantity: "10",
    cost_basis: "100", currency: "EUR" };
  const posCsv = [spec.account, "position", spec.instrument, "", "", "10", "100", "EUR", ""].join(",") + "\\n";
  const codesA = CURRENCIES.slice(0, spec.cashRows);
  const codesB = CURRENCIES.slice(0, spec.cashRows + 1);
  const csvA = Buffer.from(header + posCsv + cashCsv(spec.account, codesA, "1"));
  const csvB = Buffer.from(header + posCsv + cashCsv(spec.account, codesB, "1"));
  fs.writeFileSync(path.join(dir, "a.csv"), csvA);
  fs.writeFileSync(path.join(dir, "b.csv"), csvB);
  const changeA = importChange(cashOf(spec.account, codesA, "1"), [position], csvA);
  const changeB = importChange(cashOf(spec.account, codesB, "1"), [position], csvB);
  // A head of n cash rows, in memory only: the same rows, in the same accounts, that
  // the stores below write, so the import's built version is measured before the stores.
  const headOf = (n) => {
    const used = accounts.slice(0, Math.ceil(n / per));
    const cash = [];
    for (let i = 0; i < n; i++) cash.push({ account: accounts[Math.floor(i / per)],
      currency: CURRENCIES[i % per], amount: "1" });
    return { id: "sha256:" + "0".repeat(64), version: { schema: 1, parent: null, as_of: HEAD_AS_OF,
      origin: { kind: "import", account: used[0], file: FILE, format: "csv", source: "x" },
      accounts: used.map((a) => ({ account: a, as_of: HEAD_AS_OF })), positions: [], cash } };
  };
  const workA = (n) => measure(headOf(n), changeA).work;
  // The most head rows with (a) at most PARSE_WORK_MAX: one row costs the same at any
  // size, so measure it on 10 and 11 rows, then correct until n fits and n + 1 does not.
  const rowWork = measure(headOf(11), changeA).work - measure(headOf(10), changeA).work;
  let n = 10 + Math.floor((PARSE_WORK_MAX - measure(headOf(10), changeA).work) / rowWork);
  for (;;) {
    const w = workA(n);
    if (w > PARSE_WORK_MAX) { n -= Math.max(1, Math.ceil((w - PARSE_WORK_MAX) / rowWork)); continue; }
    const next = workA(n + 1);
    if (next <= PARSE_WORK_MAX) { n += 1 + Math.floor((PARSE_WORK_MAX - next) / rowWork); continue; }
    break;
  }
  const used = accounts.slice(0, Math.ceil(n / per));
  for (const [k, account] of used.entries()) {
    const codes = CURRENCIES.slice(0, Math.min(per, n - k * per));
    store(account, [], cashOf(account, codes, "1"));
  }
  const head = readHead();
  out.head = { id: head.id, file: head.file, bytes: head.bytes, work: head.work,
    accounts: head.version.accounts.length, cash: head.version.cash.length };
  out.a = measure(head, changeA);
  out.b = measure(head, changeB);
  out.csvBytes = { a: csvA.length, b: csvB.length };
  out.importRows = { a: codesA.length + 1, b: codesB.length + 1 };
}
process.stdout.write(JSON.stringify(out));
`;

// The measurement child: the built run(), as the bin calls it, under the 1536 MiB
// heap limit (NFR-15). maxRSS is taken right after run() returns.
const RUN = `
const { run } = await import(${JSON.stringify(MAIN)});
const { argv, now } = JSON.parse(process.argv[1]);
const t0 = Date.now();
const r = await run(argv, { now: new Date(now), env: {}, cwd: "/", host: "test-host", pid: process.pid });
const ms = Date.now() - t0;
process.stdout.write(JSON.stringify({ code: r.code, ms, maxRSS: process.resourceUsage().maxRSS,
  stdout: r.stdout, stderr: r.stderr }));
`;

// The read-back child: the stored head, read and parsed as a reader does, in its own
// process under the same limit.
const READ_BACK = `
const [{ readHeads, readVersion }, { parseVersion }] = await Promise.all([
  import(${JSON.stringify(DIST("core/book/versions.js"))}),
  import(${JSON.stringify(DIST("core/positions/version.js"))})]);
const root = process.argv[1];
const heads = readHeads(root);
const read = readVersion(root, "positions", heads.positions, "positions");
const parsed = read.ok ? parseVersion(read.bytes, read.file) : { ok: false };
process.stdout.write(JSON.stringify({ head: heads.positions, read: read.ok, parsed: parsed.ok,
  accounts: parsed.ok ? parsed.version.accounts.length : 0,
  positions: parsed.ok ? parsed.version.positions.length : 0,
  cash: parsed.ok ? parsed.version.cash.length : 0 }));
`;

interface Built {
  id: string;
  bytes: number;
  work: number;
}
interface HeadInfo {
  id: string;
  bytes: number;
  work: number;
  accounts: number;
}

function builder(spec: Record<string, unknown>, root: string, dir: string) {
  const t0 = Date.now();
  const r = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=4096",
      "--input-type=module",
      "-e",
      BUILDER,
      JSON.stringify({ ...spec, root, dir, limit: LIMIT, now: NOW }),
    ],
    {
      encoding: "utf8",
      maxBuffer: 1 << 20,
      timeout: BUILD_KILL_MS,
      killSignal: "SIGKILL",
    },
  );
  const wallMs = Date.now() - t0;
  if (r.status !== 0) {
    throw new Error(
      `builder: exit ${String(r.status)}, signal ${String(r.signal)}\n${r.stderr.slice(0, 2000)}`,
    );
  }
  return { out: JSON.parse(r.stdout) as unknown, wallMs };
}

interface Ran {
  status: number | null;
  signal: NodeJS.Signals | null;
  wallMs: number;
  code: number;
  ms: number;
  maxRSS: number;
  stdout: string;
  stderr: string;
}

/** Runs `positions import` through run() in a child under 1536 MiB, SIGKILL at KILL_MS. */
function child(argv: string[]): Ran {
  const t0 = Date.now();
  const r = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=1536",
      "--input-type=module",
      "-e",
      RUN,
      JSON.stringify({ argv, now: NOW }),
    ],
    {
      encoding: "utf8",
      maxBuffer: 1 << 24,
      timeout: KILL_MS,
      killSignal: "SIGKILL",
    },
  );
  const wallMs = Date.now() - t0;
  const base = { status: r.status, signal: r.signal, wallMs };
  if (r.status !== 0) {
    return {
      ...base,
      code: -1,
      ms: 0,
      maxRSS: 0,
      stdout: "",
      stderr: r.stderr,
    };
  }
  return { ...base, ...(JSON.parse(r.stdout) as Omit<Ran, keyof typeof base>) };
}

/** The records the ticket asks for: maxRSS and wall time, never asserted. */
function record(label: string, r: Ran, annotate: (m: string) => unknown): void {
  const line = `${label}: child exit ${String(r.status)}, signal ${String(r.signal)}, run() exit ${r.code}, ${r.ms} ms in run, ${r.wallMs} ms wall, maxRSS ${Math.round(r.maxRSS / 1024)} MiB (heap limit 1536 MiB)`;
  console.log(`CAP-123 ${line}`);
  void annotate(line);
}

const dryArgv = (root: string, file: string) => [
  "positions",
  "import",
  file,
  "--account",
  ACCOUNT,
  "--as-of",
  AS_OF,
  "--book",
  root,
  "--dry-run",
  "--json",
];
const applyArgv = (root: string, file: string, head: string) => [
  "positions",
  "import",
  file,
  "--account",
  ACCOUNT,
  "--as-of",
  AS_OF,
  "--book",
  root,
  "--expect-head",
  head,
  "--approval",
  "x",
  "--json",
];

/** The NFR-10 compare: every file's hash, HEAD, the commit count, git status and the ledger. */
const state = (root: string) => ({
  ...snapshot(root),
  status: git(root, "status", "--porcelain"),
  ledger: readFileSync(path.join(root, ".capdesk/ledger.jsonl"), "utf8"),
});
const ledgerLines = (root: string) =>
  readFileSync(path.join(root, ".capdesk/ledger.jsonl"), "utf8")
    .split("\n")
    .filter((l) => l !== "").length;
const noLock = (root: string) =>
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);

/**
 * The refusal of one run: the child ended without a heap abort, run() exited 2
 * with exactly 1 error, VERSION_TOO_LARGE, with exactly the keys code, message and
 * hint, and an empty data (no file, line, field, errors_total, id, bytes or proposal).
 */
function expectRefusal(r: Ran, message: string): void {
  expect(r.signal).toBeNull();
  expect(r.status).toBe(0);
  expect(r.stderr).toBe("");
  expect(r.code).toBe(2);
  const body = JSON.parse(r.stdout) as {
    ok: boolean;
    data: unknown;
    errors: Record<string, unknown>[];
  };
  expect(body.ok).toBe(false);
  expect(body.errors).toHaveLength(1);
  expect(body.errors[0]).toStrictEqual({
    code: "VERSION_TOO_LARGE",
    message,
    hint: HINT,
  });
  expect(body.data).toStrictEqual({});
}

describe("criterion 1, byte case: a built version over 16777216 bytes", () => {
  it(
    "refuses on the dry run and the apply with exactly 1 VERSION_TOO_LARGE, book byte-identical",
    ({ annotate }) => {
      const root = makeBook();
      const dir = tempDir();
      const { out, wallMs } = builder(
        {
          mode: "bytes",
          account: ACCOUNT,
          asOf: AS_OF,
          pad: 200,
          cashRows: 17000,
          amountDigits: 30,
        },
        root,
        dir,
      );
      const built = out as {
        head: HeadInfo & { positions: number };
        built: Built;
        csvBytes: number;
        cashRows: number;
      };
      const fixture = `fixture (byte case): head ${built.head.accounts} accounts, ${built.head.positions} rows, ${built.head.bytes} bytes, count ${built.head.work}; import ${built.cashRows} cash rows, csv ${built.csvBytes} bytes; built ${built.built.bytes} bytes, count ${built.built.work}; builder ${wallMs} ms`;
      console.log(`CAP-123 ${fixture}`);
      void annotate(fixture);
      // The head is a version the writer accepted; the import is within the input cap;
      // its built version is over the byte limit, and only the bytes bind (count in budget).
      expect(built.head.accounts).toBe(3);
      expect(built.head.bytes).toBeLessThanOrEqual(LIMIT);
      expect(built.head.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(built.csvBytes).toBeLessThanOrEqual(INPUT_MAX);
      expect(built.built.bytes).toBeGreaterThan(LIMIT);
      expect(built.built.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
      const file = path.join(dir, "import.csv");
      const before = state(root);

      const dry = child(dryArgv(root, file));
      record("criterion 1 byte case, dry run", dry, annotate);
      expectRefusal(dry, BYTES_MSG);
      expect(state(root)).toEqual(before);
      noLock(root);

      const apply = child(applyArgv(root, file, built.head.id));
      record("criterion 1 byte case, apply", apply, annotate);
      expectRefusal(apply, BYTES_MSG);
      expect(state(root)).toEqual(before);
      noLock(root);
    },
    timeout(2),
  );
});

const id = (i: number) => `I${i.toString(36).toUpperCase().padStart(5, "0")}`;

/** The master as the writer writes it: stringifyBook 1024 entries at a time. */
function masterText(n: number): string {
  const parts: string[] = [];
  for (let i = 0; i < n; i += 1024) {
    const ids = Array.from({ length: Math.min(1024, n - i) }, (_, k) => i + k);
    parts.push(
      stringifyBook(
        ids.map((k) => ({
          id: id(k),
          name: "n",
          type: "etf",
          currency: "EUR",
        })),
      ),
    );
  }
  return parts.join("");
}

describe("criterion 2, and criterion 1 P4 case: the import at the largest version the writer accepts, NFR-15", () => {
  it(
    "refuses the one-row-over import (P4 message) on the dry run and the apply, then stores the largest, all under 1536 MiB",
    ({ annotate }) => {
      const root = makeBook();
      const dir = tempDir();
      // The master at its bound: the most canonical minimal entries within the
      // parse-work budget, as the writer writes them (CAP-011), at most 16 MiB.
      const entries = mostEntriesWithin(masterText, count, PARSE_WORK_MAX);
      const master = masterText(entries);
      const masterCount = count(master);
      expect(masterCount).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(count(masterText(entries + 1))).toBeGreaterThan(PARSE_WORK_MAX);
      expect(bytes(master)).toBeLessThanOrEqual(LIMIT);

      // The dense head and the import: the head is built before the master is placed,
      // so the writer's out-of-band scan never hashes the master during the stores.
      const { out, wallMs } = builder(
        {
          mode: "dense",
          account: ACCOUNT,
          asOf: AS_OF,
          instrument: id(0),
          cashRows: 17575,
        },
        root,
        dir,
      );
      const built = out as {
        head: HeadInfo & { cash: number; file: string };
        a: Built;
        b: Built;
        csvBytes: { a: number; b: number };
        importRows: { a: number; b: number };
      };
      writeFileSync(path.join(root, "instruments.yaml"), master);
      recordHandEdit(root, "instruments.yaml");
      const fixture = `fixture: head ${built.head.cash} cash rows in ${built.head.accounts} accounts, ${built.head.bytes} bytes, count ${built.head.work}; master ${entries} entries, ${bytes(master)} bytes, count ${masterCount}; (a) ${built.importRows.a} rows, csv ${built.csvBytes.a} bytes, built ${built.a.bytes} bytes, count ${built.a.work}; (b) ${built.importRows.b} rows, built ${built.b.bytes} bytes, count ${built.b.work}; PARSE_WORK_MAX ${PARSE_WORK_MAX}; builder ${wallMs} ms`;
      console.log(`CAP-123 ${fixture}`);
      void annotate(fixture);
      // (a) is the largest the writer accepts, (b) is one import row more; both inside the byte bound.
      expect(built.head.bytes).toBeLessThanOrEqual(LIMIT);
      expect(built.head.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(built.a.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(built.b.work).toBeGreaterThan(PARSE_WORK_MAX);
      expect(built.a.bytes).toBeLessThanOrEqual(LIMIT);
      expect(built.b.bytes).toBeLessThanOrEqual(LIMIT);
      expect(built.importRows.b).toBe(built.importRows.a + 1);
      expect(built.csvBytes.b).toBeLessThanOrEqual(INPUT_MAX);

      const fileA = path.join(dir, "a.csv");
      const fileB = path.join(dir, "b.csv");
      const before = state(root);
      const lines = ledgerLines(root);

      // (b), criterion 1's P4 case: the dry run, then the apply (criterion 2 (b)).
      const dryB = child(dryArgv(root, fileB));
      record("criterion 1 P4 case, dry run of (b)", dryB, annotate);
      expectRefusal(dryB, WORK_MSG);
      expect(state(root)).toEqual(before);
      noLock(root);

      const applyB = child(applyArgv(root, fileB, built.head.id));
      record("criterion 2 (b), apply of (b)", applyB, annotate);
      expectRefusal(applyB, WORK_MSG);
      expect(state(root)).toEqual(before);
      expect(ledgerLines(root)).toBe(lines);
      noLock(root);

      // (a): stored, reads back, one ledger line, no lock.
      const applyA = child(applyArgv(root, fileA, built.head.id));
      record("criterion 2 (a), apply of (a)", applyA, annotate);
      expect(applyA.signal).toBeNull();
      expect(applyA.status).toBe(0);
      expect(applyA.stderr).toBe("");
      expect(applyA.code).toBe(0);
      const body = JSON.parse(applyA.stdout) as {
        ok: boolean;
        data: { id: string; file: string };
        errors: unknown[];
      };
      expect(body.ok).toBe(true);
      expect(body.errors).toEqual([]);
      expect(body.data.id).toBe(built.a.id);
      expect(statSync(path.join(root, body.data.file)).size).toBe(
        built.a.bytes,
      );
      expect(ledgerLines(root)).toBe(lines + 1);
      noLock(root);
      const back = spawnSync(
        process.execPath,
        [
          "--max-old-space-size=1536",
          "--input-type=module",
          "-e",
          READ_BACK,
          root,
        ],
        {
          encoding: "utf8",
          maxBuffer: 1 << 20,
          timeout: KILL_MS,
          killSignal: "SIGKILL",
        },
      );
      expect(back.signal).toBeNull();
      expect(back.status).toBe(0);
      expect(JSON.parse(back.stdout)).toEqual({
        head: built.a.id,
        read: true,
        parsed: true,
        accounts: built.head.accounts + 1,
        positions: 1,
        cash: built.head.cash + built.importRows.a - 1,
      });
    },
    timeout(4),
  );
});
