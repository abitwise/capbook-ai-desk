// CAP-024 T6 and T8, the heavy file (ADR-0001 "Heavy-child test harness",
// gf-arch72). Criterion 19 (NFR-15 for `run start`) and criterion 20 (the write
// check's reserve, at the real constants). Never skipped. maxRSS and wall time are
// recorded, never asserted. A heap abort is an NFR-15 finding for the Architect,
// never a test edit.
// - Criterion 19: the compute-heap.test.ts book minus instruments.yaml (run start
//   never reads it), built in a builder child (heap 4096 MiB) with the core
//   builders from dist, placed by hand and recorded in the ledger: the policy head
//   with the most sleeves in 6291456 bytes, the cash-only positions head at
//   PARSE_WORK_MAX, one prices file of 201366 rates on the as-of. Then
//   `run start --json` in a child under `node --max-old-space-size=1536`.
// - Criterion 20: an open run whose stored manifest is padded (one role's
//   `omitted[]`, plain ASCII) to about 10 bytes under 15728640, written with its
//   ledger entry. Then, each in a child under 1536 MiB: (a) an addition refused at
//   15728640, (b) `run finish` writing a manifest over 15728640 and at most
//   16777216, (c) `run status` reading it. These are also the near-limit heap
//   measurements of `run finish`, an addition and the reader (NFR-15).
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { VERSION_FILE_MAX_BYTES } from "../../src/core/book/read.js";
import { PARSE_WORK_MAX, parseWork } from "../../src/core/model/yaml.js";
import { startRun } from "../../src/core/run/commands.js";
import {
  MANIFEST_RESERVE,
  manifestText,
  readManifest,
  type Manifest,
} from "../../src/core/run/manifest.js";
import { HOST, ledger, makeBook, NOW, snapshot } from "../helpers/book.js";
import { testWrite } from "../helpers/doctor.js";

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../dist", rel)).href;
const HEAD_MAX_BYTES = 6291456;
const RATES = 201366;
const DATE = "2026-11-27";
const RESERVE = MANIFEST_RESERVE.maxBytes;
const MANIFEST = "runs/0001-status/manifest.yaml";

const BUILDER = `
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
const files = [positionsFile, policyFile, pricesFile, ".capdesk/state.yaml"]
  .map((rel) => ({ op: "write", path: rel,
    sha256: ledger.bareSha256(fs.readFileSync(path.join(root, rel))) }));
ledger.appendEntry(root, ledger.makeEntry(ledger.readLedger(root).at(-1), {
  at: "2026-11-28T12:00:00.000Z", command: "test record", profile: "interactive",
  run: null, files }));
process.stdout.write(JSON.stringify({ positions, policy, prices }));
`;

const MEASURE = `
const t0 = performance.now();
const done = (out) => process.stdout.write(JSON.stringify({ ...out,
  wallMs: Math.round(performance.now() - t0),
  maxRssMiB: Math.round(process.resourceUsage().maxRSS / 1024) }));
`;

/** run(argv) from dist in the child; the exit code, the JSON body, stderr. */
const RUN_CHILD = `${MEASURE}
const { run } = await import(${JSON.stringify(DIST("cli/main.js"))});
const { argv } = JSON.parse(process.argv[1]);
const r = await run(argv, { now: new Date("2026-11-28T12:00:00.000Z"), env: {},
  cwd: "/", host: "test-host", pid: process.pid });
done({ code: r.code, body: r.code === 0 || r.code === 2 ? JSON.parse(r.stdout) : null,
  stderr: r.stderr.slice(0, 2000) });
`;

/** addToRun from dist in the child: one proposal on run 0001-status. */
const ADD_CHILD = `${MEASURE}
const { addToRun } = await import(${JSON.stringify(DIST("core/run/commands.js"))});
const { root } = JSON.parse(process.argv[1]);
const r = addToRun(root, "2026-11-27", { command: "test add", profile: "interactive",
  now: "2026-11-28T12:00:00.000Z", pid: process.pid, host: "test-host" },
  "0001-status", "proposals", { kind: "policy", id: "abc", path: "runs/0001-status/proposals/p" });
done({ result: r });
`;

interface Measured {
  wallMs: number;
  maxRssMiB: number;
}
interface RunOut extends Measured {
  code: number;
  body: {
    data: Record<string, unknown>;
    errors: Record<string, unknown>[];
  } | null;
  stderr: string;
}

// Each hook or test that spawns children declares children x 240_000 + 60_000 (ADR-0001 heavy-child rule 4; compute-heap precedent).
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

const record = (
  annotate: (m: string) => Promise<unknown>,
  what: string,
  m: Measured,
) => {
  const line = `${what}: maxRSS ${m.maxRssMiB} MiB, wall ${m.wallMs} ms (heap limit 1536 MiB)`;
  console.log(`CAP-024: ${line}`);
  void annotate(line);
};

describe("criterion 19: NFR-15, run start with every parsed file at its writer's bound, under 1536 MiB", () => {
  let root = "";
  let built: {
    positions: { file: string; rows: number; work: number; workNext: number };
    policy: { file: string; sleeves: number; bytes: number; bytesNext: number };
    prices: { file: string; bytes: number; work: number };
  };

  beforeAll(() => {
    root = makeBook();
    built = JSON.parse(
      spawn(4096, BUILDER, {
        root,
        headMax: HEAD_MAX_BYTES,
        rates: RATES,
        date: DATE,
      }),
    ) as typeof built;
  }, 300_000);

  it("run start --json exits 0 in a child under --max-old-space-size=1536", ({
    annotate,
  }) => {
    const { positions, policy, prices } = built;
    expect(positions.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(positions.workNext).toBeGreaterThan(PARSE_WORK_MAX);
    expect(statSync(path.join(root, positions.file)).size).toBeLessThanOrEqual(
      VERSION_FILE_MAX_BYTES,
    );
    expect(policy.bytes).toBeGreaterThanOrEqual(6000000);
    expect(policy.bytes).toBeLessThanOrEqual(HEAD_MAX_BYTES);
    expect(policy.bytesNext).toBeGreaterThan(HEAD_MAX_BYTES);
    expect(prices.bytes).toBe(15303837);
    expect(prices.work).toBe(144178491);
    const got = JSON.parse(
      spawn(1536, RUN_CHILD, {
        argv: [
          "run",
          "start",
          "--workflow",
          "status",
          "--dispatch",
          "role-load",
          "--as-of",
          DATE,
          "--book",
          root,
          "--json",
        ],
      }),
    ) as RunOut;
    record(annotate, "criterion 19 run start --json", got);
    expect(got.stderr).toBe("");
    expect(got.code).toBe(0);
    expect(got.body?.data.run).toBe("0001-status");
  }, 300_000);
});

describe("criterion 20: the reserve leaves room for run finish, at the real constants", () => {
  let root = "";
  let before: ReturnType<typeof snapshot>;
  const ctx = {
    command: "run start",
    profile: "interactive" as const,
    now: NOW,
    pid: process.pid,
    host: HOST,
  };

  beforeAll(() => {
    root = makeBook();
    const started = startRun(root, ctx, {
      asOf: DATE,
      workflow: "status",
      dispatch: "role-load",
      harness: null,
      coreVersion: "0.0.0",
    });
    expect(started.ok).toBe(true);
    const read = readManifest(root, "0001-status");
    if (!read.ok) throw new Error("criterion 20: the started manifest");
    const padded = (k: number): Manifest => ({
      ...read.manifest,
      roles: [
        {
          role: "pad",
          pack: "p",
          pack_bytes: 0,
          omitted: [
            ...Array<string>(14).fill("a".repeat(1 << 20)),
            "a".repeat(k),
          ],
        },
      ],
    });
    const len = (m: Manifest) => Buffer.byteLength(manifestText(m));
    const k = RESERVE - 10 - len(padded(0));
    const m = padded(k);
    const text = manifestText(m);
    const finished = manifestText({
      ...m,
      status: "finished",
      finished_at: NOW,
    });
    const addition = manifestText({
      ...m,
      proposals: [
        { kind: "policy", id: "abc", path: "runs/0001-status/proposals/p" },
      ],
    });
    const work = (t: string) => parseWork(t, Number.MAX_SAFE_INTEGER);
    // Before the calls: the stored manifest under the reserve and close to it,
    // the finished one over the reserve and under the full limits, the addition over.
    expect(Buffer.byteLength(text)).toBe(RESERVE - 10);
    expect(work(text)).toBeLessThanOrEqual(MANIFEST_RESERVE.parseWorkBudget);
    expect(Buffer.byteLength(finished)).toBeGreaterThan(RESERVE);
    expect(Buffer.byteLength(finished)).toBeLessThanOrEqual(
      VERSION_FILE_MAX_BYTES,
    );
    expect(work(finished)).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(Buffer.byteLength(addition)).toBeGreaterThan(RESERVE);
    testWrite(root, { [MANIFEST]: text });
    before = snapshot(root);
  }, 10_000);

  // One test, in order, on the one book: the helper's afterEach removes every temp
  // book after each test, and (b) finishes the run that (a) was refused on.
  it("(a) an addition is refused at 15728640 with exactly 1 VERSION_TOO_LARGE and the book is unchanged; (b) run finish then exits 0 with a manifest over 15728640 and at most 16777216, 1 ledger entry; (c) run status reads it back finished", ({
    annotate,
  }) => {
    const added = JSON.parse(spawn(1536, ADD_CHILD, { root })) as Measured & {
      result: { ok: boolean; errors: unknown[]; data: unknown };
    };
    record(annotate, "criterion 20 (a) addToRun near 15728640", added);
    expect(added.result.ok).toBe(false);
    expect(added.result.errors).toEqual([
      {
        code: "VERSION_TOO_LARGE",
        message: "the new run manifest would be larger than 15728640 bytes",
        hint: "a run manifest holds one run's records; finish or abandon this run and start a new one",
      },
    ]);
    expect(added.result.data).toEqual({});
    expect(snapshot(root)).toEqual(before);

    const entries = ledger(root).length;
    const got = JSON.parse(
      spawn(1536, RUN_CHILD, {
        argv: ["run", "finish", "0001-status", "--book", root, "--json"],
      }),
    ) as RunOut;
    record(annotate, "criterion 20 (b) run finish near 15728640", got);
    expect(got.stderr).toBe("");
    expect(got.code).toBe(0);
    expect(got.body?.data.status).toBe("finished");
    const size = readFileSync(path.join(root, MANIFEST)).length;
    expect(size).toBeGreaterThan(RESERVE);
    expect(size).toBeLessThanOrEqual(VERSION_FILE_MAX_BYTES);
    expect(ledger(root).length).toBe(entries + 1);

    const read = JSON.parse(
      spawn(1536, RUN_CHILD, {
        argv: ["run", "status", "0001-status", "--book", root, "--json"],
      }),
    ) as RunOut;
    record(annotate, "criterion 20 (c) run status near 16777216", read);
    expect(read.code).toBe(0);
    expect(read.body?.data.status).toBe("finished");
  }, 780_000);
});

// CAP-025 criterion 19 (ADR-0030 decision 7 limit (b), decision 14): the reserve
// holds `run abandon` with the reason that writes the most bytes, at the real
// constants. The stored manifest is padded as criterion 20's is, to exactly 15728640
// bytes, and written with its ledger entry. Then `run abandon` and the read-back,
// each in a child under 1536 MiB.
describe("CAP-025 criterion 19: the reserve leaves room for run abandon with the longest reason", () => {
  const REASON = "\u007F".repeat(4096);
  let root = "";

  beforeAll(() => {
    root = makeBook();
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
    if (!read.ok) throw new Error("criterion 19: the started manifest");
    const padded = (k: number): string =>
      manifestText({
        ...read.manifest,
        roles: [
          {
            role: "pad",
            pack: "p",
            pack_bytes: 0,
            omitted: [
              ...Array<string>(14).fill("a".repeat(1 << 20)),
              "a".repeat(k),
            ],
          },
        ],
      });
    const text = padded(RESERVE - Buffer.byteLength(padded(0)));
    expect(Buffer.byteLength(text)).toBe(15728640);
    expect(parseWork(text, Number.MAX_SAFE_INTEGER)).toBeLessThanOrEqual(
      MANIFEST_RESERVE.parseWorkBudget,
    );
    testWrite(root, { [MANIFEST]: text });
  }, 10_000);

  it("run abandon --reason with 4096 x U+007F exits 0 from a manifest of 15728640 bytes, and run status reads back exactly that reason", ({
    annotate,
  }) => {
    const entries = ledger(root).length;
    const got = JSON.parse(
      spawn(1536, RUN_CHILD, {
        argv: [
          "run",
          "abandon",
          "0001-status",
          "--reason",
          REASON,
          "--book",
          root,
          "--json",
        ],
      }),
    ) as RunOut;
    record(annotate, "CAP-025 criterion 19 run abandon at 15728640", got);
    expect(got.stderr).toBe("");
    expect(got.code).toBe(0);
    expect(got.body?.data.status).toBe("abandoned");
    // Six bytes a character: the longest escape.
    expect(statSync(path.join(root, MANIFEST)).size).toBeGreaterThan(
      RESERVE + 6 * 4096,
    );
    expect(ledger(root).length).toBe(entries + 1);

    const read = JSON.parse(
      spawn(1536, RUN_CHILD, {
        argv: ["run", "status", "0001-status", "--book", root, "--json"],
      }),
    ) as RunOut;
    record(annotate, "CAP-025 criterion 19 run status after it", read);
    expect(read.code).toBe(0);
    expect(read.body?.data).toMatchObject({
      status: "abandoned",
      reason: REASON,
      outcome_reasons: [],
    });
  }, 540_000);
});
