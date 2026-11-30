// CAP-062 T7: NFR-15 for `positions diff`, as restated by the owner-approved P3
// (gf-arch44 P3): the command completes under a V8 heap limit of 1536 MiB when
// every book file it parses is the largest file the core writes, in the densest
// shape the core writes. For positions that is cash rows only: one-character
// account ids, three-letter currencies, amount "1", every row distinct, built
// with the core serializer. V1 and V2 have no row in common (V1 on lower-case
// accounts, V2 on upper-case ones), so every row is in added or removed: the
// largest data and output. state.yaml and config.yaml are padded to 65536 bytes.
// Pass: the measurement child exits 0 and run() returns 0. maxRSS and wall time
// are recorded, never asserted. The test is never skipped.
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { VERSION_FILE_MAX_BYTES } from "../../src/core/book/read.js";
import { BOOK_FILE_MAX_BYTES } from "../../src/core/book/config.js";
import { makeBook } from "../helpers/book.js";

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../dist", rel)).href;

// The fixture builder runs in its own child (heap 4096 MiB), so the test worker
// never holds a 16 MiB version. It places the files by hand and records them in
// the ledger (CAP-009).
const BUILDER = `
const [{ serializeVersion }, ledger, fs, path] = await Promise.all([
  import(${JSON.stringify(DIST("core/positions/version.js"))}),
  import(${JSON.stringify(DIST("core/book/ledger.js"))}),
  import("node:fs"), import("node:path")]);
const { root, bound, smallBound } = JSON.parse(process.argv[1]);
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
const size = (accounts, n, parent, source = "x") =>
  serializeVersion(version(accounts, n, parent, source)).bytes.length;
// The largest version at or below the bound: size(A, N) = s11 + (A-1)*acct + (N-1)*row,
// measured on small versions; the origin source takes the last few bytes.
function largest(accounts, parent) {
  const per = CURRENCIES.length;
  const s11 = size(accounts, 1, parent);
  const row = size(accounts, 2, parent) - s11;
  const acct = size(accounts, per + 1, parent) - size(accounts, per, parent) - row;
  const model = (n) => s11 + (Math.ceil(n / per) - 1) * acct + (n - 1) * row;
  let n = Math.floor((bound - s11) / row) + 1;
  while (model(n) > bound) n--;
  if (Math.ceil(n / per) > accounts.length) throw new Error("too few accounts");
  const v = version(accounts, n, parent, "x".repeat(1 + bound - model(n)));
  const out = serializeVersion(v);
  return { ...out, rows: n, accounts: Math.ceil(n / per), row };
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
// A YAML comment pads a file to exactly smallBound bytes.
const pad = (text) => text + "#" + "x".repeat(smallBound - Buffer.byteLength(text) - 2) + "\\n";
put(".capdesk/state.yaml", pad('policy: null\\npositions: "' + v2.id + '"\\n'));
put(".capdesk/config.yaml", pad(fs.readFileSync(path.join(root, ".capdesk/config.yaml"), "utf8")));
// The hand-placed files are recorded as one ledger entry (command "test record",
// as test/helpers/book.ts recordHandEdit does), so CAP-009's read-side scan finds
// the book consistent and adds no warning. It runs here, so the worker never holds
// a 16 MiB version.
const files = [f1, f2, ".capdesk/state.yaml", ".capdesk/config.yaml"].map((rel) =>
  ({ op: "write", path: rel, sha256: ledger.bareSha256(fs.readFileSync(path.join(root, rel))) }));
ledger.appendEntry(root, ledger.makeEntry(ledger.readLedger(root).at(-1), {
  at: "2026-11-28T12:00:00.000Z", command: "test record", profile: "interactive",
  run: null, files }));
process.stdout.write(JSON.stringify({ v1: { id: v1.id, file: f1, rows: v1.rows,
  accounts: v1.accounts, row: v1.row }, v2: { id: v2.id, file: f2, rows: v2.rows,
  accounts: v2.accounts, row: v2.row } }));
`;

// The measurement child: the built run(), as the bin calls it, with a kill timer.
const CHILD = `
const { run } = await import(${JSON.stringify(DIST("cli/main.js"))});
const { argv } = JSON.parse(process.argv[1]);
const t0 = performance.now();
const r = await run(argv, { now: new Date("2026-11-28T12:00:00.000Z"), env: {},
  cwd: "/", host: "test-host", pid: process.pid });
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
const lines = r.stdout.split("\\n").length - 1;
let summary = null;
if (argv.includes("--json") && r.code === 0) {
  const d = JSON.parse(r.stdout).data;
  summary = Object.fromEntries(["positions", "cash", "accounts"].map((k) =>
    [k, [d[k].added.length, d[k].removed.length, d[k].changed.length]]));
  summary.from = d.from && d.from.id;
}
process.stdout.write(JSON.stringify({ code: r.code, stdoutBytes: r.stdout.length,
  stderr: r.stderr.slice(0, 2000), lines, summary, wallMs, maxRssMiB }));
`;

interface Fixture {
  id: string;
  file: string;
  rows: number;
  accounts: number;
  row: number;
}

interface Measured {
  code: number;
  stdoutBytes: number;
  stderr: string;
  lines: number;
  summary: Record<string, unknown> | null;
  wallMs: number;
  maxRssMiB: number;
}

/** Runs `positions diff` in a child under --max-old-space-size=1536 (NFR-15). */
function measure(argv: string[]): Measured {
  const out = execFileSync(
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
      // The kill timer: a hung child is killed, and the test fails.
      timeout: 240_000,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );
  return JSON.parse(out) as Measured;
}

describe("NFR-15: positions diff on two 16 MiB cash-only versions under 1536 MiB", () => {
  it("H1 (no argument, --json) and H2 (<V1 full> <V2 id16>, text) complete with exit 0", ({
    annotate,
  }) => {
    const root = makeBook();
    const built = JSON.parse(
      execFileSync(
        process.execPath,
        [
          "--max-old-space-size=4096",
          "--input-type=module",
          "-e",
          BUILDER,
          JSON.stringify({
            root,
            bound: VERSION_FILE_MAX_BYTES,
            smallBound: BOOK_FILE_MAX_BYTES,
          }),
        ],
        {
          encoding: "utf8",
          timeout: 240_000,
          killSignal: "SIGKILL",
          maxBuffer: 1 << 20,
        },
      ),
    ) as { v1: Fixture; v2: Fixture };
    const { v1, v2 } = built;
    for (const v of [v1, v2]) {
      const size = statSync(path.join(root, v.file)).size;
      // The largest version at or below the bound (NFR-15 "Verified by").
      expect(size).toBeLessThanOrEqual(VERSION_FILE_MAX_BYTES);
      expect(size).toBeGreaterThan(VERSION_FILE_MAX_BYTES - v.row);
      expect(size).toBeGreaterThanOrEqual(16_000_000);
    }
    for (const rel of [".capdesk/state.yaml", ".capdesk/config.yaml"]) {
      expect(statSync(path.join(root, rel)).size).toBe(BOOK_FILE_MAX_BYTES);
    }

    const h1 = measure(["positions", "diff", "--book", root, "--json"]);
    void annotate(
      `H1 positions diff --json: exit ${h1.code}, maxRSS ${h1.maxRssMiB} MiB, wall ${h1.wallMs} ms, stdout ${h1.stdoutBytes} bytes (heap limit 1536 MiB)`,
    );
    console.log(
      `NFR-15 H1: maxRSS ${h1.maxRssMiB} MiB, wall ${h1.wallMs} ms, v1 ${v1.rows} rows, v2 ${v2.rows} rows`,
    );
    expect(h1.stderr).toBe("");
    expect(h1.code).toBe(0);
    expect(h1.summary).toEqual({
      positions: [0, 0, 0],
      cash: [v2.rows, v1.rows, 0],
      accounts: [v2.accounts, v1.accounts, 0],
      from: v1.id,
    });

    const h2 = measure([
      "positions",
      "diff",
      v1.id,
      v2.id.slice(7, 23),
      "--book",
      root,
    ]);
    void annotate(
      `H2 positions diff <V1 full> <V2 id16> (text): exit ${h2.code}, maxRSS ${h2.maxRssMiB} MiB, wall ${h2.wallMs} ms, stdout ${h2.stdoutBytes} bytes (heap limit 1536 MiB)`,
    );
    console.log(`NFR-15 H2: maxRSS ${h2.maxRssMiB} MiB, wall ${h2.wallMs} ms`);
    expect(h2.stderr).toBe("");
    expect(h2.code).toBe(0);
    expect(h2.lines).toBe(v1.rows + v2.rows + v1.accounts + v2.accounts);
  }, 600_000);
});
