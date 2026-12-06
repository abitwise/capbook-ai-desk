// CAP-094 criteria 4 and 6: storeScopedVersion counts the parse work of the built
// bytes right after the CAP-074 byte check and before nextNumber, the self-parse
// and any write (ADR-0006 "The write cap", P4 line; ADR-0026 VERSION_TOO_LARGE
// second message). The book holds a hand-placed head of 14 one-character
// accounts a..n with 17576 cash rows each; the change adds k cash rows on the one
// account ZZMARK (criterion 6), every row distinct, amount "1". k is the largest
// row count whose built version counts at most PARSE_WORK_MAX, solved with the
// exported counter, never hard-coded (gf-arch57: about 258846 rows in total).
// The builder runs in a child (heap 4096 MiB, kill timer); each store runs from
// dist in a child under --max-old-space-size=1536 (NFR-15) with a kill timer.
// Messages are pinned as literals. maxRSS and wall time are recorded, never
// asserted.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { initBook } from "../../../src/core/book/init.js";
import { readHeads } from "../../../src/core/book/versions.js";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { git, HOST, ledger, NOW, snapshot } from "../../helpers/book.js";

const MARK = "ZZMARK";
const LIMIT = 16777216;
const HINT = `a version holds every account's rows, or the whole policy; the limit is ${String(LIMIT)} bytes (16 MiB)`;
const BYTE_REFUSAL = {
  ok: false,
  errors: [
    {
      code: "VERSION_TOO_LARGE",
      message: `the new version would be larger than ${String(LIMIT)} bytes`,
      hint: HINT,
    },
  ],
  warnings: [],
};
const P4_REFUSAL = {
  ok: false,
  errors: [
    {
      code: "VERSION_TOO_LARGE",
      message:
        "the new version would need more parse work than the read limit allows",
      hint: HINT,
    },
  ],
  warnings: [],
};

const ctx: WriteContext = {
  command: "test parse work write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;

// Shared by the builder and the store child: the change of n ZZMARK cash rows.
const CHANGE = `
const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CURRENCIES = [];
for (const a of L) for (const b of L) for (const c of L) CURRENCIES.push(a + b + c);
const FILE = "sha256:" + "1".repeat(64);
const changeOf = (account, n, source) => ({ account, asOf: "2026-11-03", positions: [],
  cash: Array.from({ length: n }, (_, i) => ({ account, currency: CURRENCIES[i], amount: "1" })),
  origin: { kind: "import", account, file: FILE, format: "csv", source } });
`;

// The builder: hand-places and commits the head through the guarded writer, then
// solves k with the exported counter on the full built text.
const BUILDER = `
const [{ serializeVersion, buildScoped }, { applyChanges }, { stateYaml, STATE_YAML },
  { parseWork, PARSE_WORK_MAX }] = await Promise.all([
  import(${JSON.stringify(DIST("core/positions/version.js"))}),
  import(${JSON.stringify(DIST("core/book/writer.js"))}),
  import(${JSON.stringify(DIST("core/book/versions.js"))}),
  import(${JSON.stringify(DIST("core/model/yaml.js"))})]);
const { root, limit, mark, ctx } = JSON.parse(process.argv[1]);
${CHANGE}
const accounts = [..."abcdefghijklmn"];
const cash = [];
for (const a of accounts) for (const c of CURRENCIES) cash.push({ account: a, currency: c, amount: "1" });
const head = { schema: 1, parent: null, as_of: "2026-11-02",
  origin: { kind: "import", account: "a", file: FILE, format: "csv", source: "x" },
  accounts: accounts.map((a) => ({ account: a, as_of: "2026-11-02" })), positions: [], cash };
const h = serializeVersion(head);
const file = "positions/0001-" + h.id.slice(7, 23) + ".yaml";
const w = applyChanges(root, ctx, () => new Map([[file, h.bytes],
  [STATE_YAML, new TextEncoder().encode(stateYaml({ policy: null, positions: h.id }))]]));
if (!w.ok) throw new Error("builder: " + w.errors[0].code);
const text = (n, source = "x") => {
  const b = buildScoped(head, h.id, changeOf(mark, n, source));
  if (b.kind !== "version") throw new Error("builder: not a version");
  return new TextDecoder().decode(serializeVersion(b.version).bytes);
};
const count = (n) => parseWork(text(n), Number.POSITIVE_INFINITY);
// The count is linear in the change's rows: solve from 1 and 2, then check.
const c1 = count(1);
const per = count(2) - c1;
let k = 1 + Math.floor((PARSE_WORK_MAX - c1) / per);
while (count(k) > PARSE_WORK_MAX) k--;
while (count(k + 1) <= PARSE_WORK_MAX) k++;
if (k + 1 > CURRENCIES.length) throw new Error("builder: too many rows for one account");
const tk = text(k), tk1 = text(k + 1);
const bytesK = Buffer.byteLength(tk), bytesK1 = Buffer.byteLength(tk1);
const padLen = 1 + limit + 1 - bytesK1;
const tPad = text(k + 1, "x".repeat(padLen));
process.stdout.write(JSON.stringify({ k, headRows: cash.length, headBytes: h.bytes.length,
  bytesK, bytesK1, countK: parseWork(tk), countK1: parseWork(tk1),
  padLen, bytesPad: Buffer.byteLength(tPad), countPad: parseWork(tPad, Number.POSITIVE_INFINITY) }));
`;

// One store from dist, as a command would run it, under the NFR-15 heap limit.
const STORE = `
const [{ storeScopedVersion }, { readVersion }, { parseVersion }] = await Promise.all([
  import(${JSON.stringify(DIST("core/positions/store.js"))}),
  import(${JSON.stringify(DIST("core/book/versions.js"))}),
  import(${JSON.stringify(DIST("core/positions/version.js"))})]);
const { root, ctx, mark, n, padLen } = JSON.parse(process.argv[1]);
${CHANGE}
const t0 = performance.now();
const result = storeScopedVersion(root, ctx, changeOf(mark, n, "x".repeat(padLen)));
let read = null;
if (result.ok && result.id !== undefined) {
  const r = readVersion(root, "positions", result.id, "positions");
  read = { read: r.ok, parse: r.ok && parseVersion(r.bytes, r.file).ok };
}
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ result, read, wallMs, maxRssMiB }));
`;

interface Built {
  k: number;
  headRows: number;
  headBytes: number;
  bytesK: number;
  bytesK1: number;
  countK: number;
  countK1: number;
  padLen: number;
  bytesPad: number;
  countPad: number;
}

interface Stored {
  result: unknown;
  read: { read: boolean; parse: boolean } | null;
  wallMs: number;
  maxRssMiB: number;
}

let root = "";
let built: Built;

function store(n: number, padLen: number): Stored {
  const out = execFileSync(
    process.execPath,
    [
      "--max-old-space-size=1536",
      "--input-type=module",
      "-e",
      STORE,
      JSON.stringify({ root, ctx, mark: MARK, n, padLen }),
    ],
    {
      encoding: "utf8",
      timeout: 150_000,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );
  return JSON.parse(out) as Stored;
}

function state(): {
  snap: ReturnType<typeof snapshot>;
  entries: number;
} {
  return { snap: snapshot(root), entries: ledger(root).length };
}

/** The refusal's whole shape, and that the book did not change (NFR-10). */
function expectRefused(
  got: Stored,
  want: unknown,
  before: ReturnType<typeof state>,
): void {
  expect(got.result).toStrictEqual(want);
  const r = got.result as { errors: object[] };
  expect(Object.keys(r.errors[0] ?? {}).sort()).toEqual([
    "code",
    "hint",
    "message",
  ]);
  expect(Object.hasOwn(r, "data")).toBe(false);
  expect(state()).toEqual(before);
  expect(git(root, "rev-parse", "HEAD").trim()).toBe(before.snap.head);
  expect(git(root, "status", "--porcelain")).toBe("");
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  // criterion 6: no file text
  expect(JSON.stringify(got.result)).not.toContain(MARK);
}

describe("criteria 4 and 6: the store refuses a built version over the parse-work budget", () => {
  beforeAll(() => {
    root = realpathSync(mkdtempSync(path.join(tmpdir(), "capdesk-book-")));
    const made = initBook({
      book: root,
      dispatch: undefined,
      profile: "interactive",
      now: NOW,
      pid: process.pid,
      host: HOST,
    });
    if (!made.ok) throw new Error(`initBook: ${made.errors[0].code}`);
    built = JSON.parse(
      execFileSync(
        process.execPath,
        [
          "--max-old-space-size=4096",
          "--input-type=module",
          "-e",
          BUILDER,
          JSON.stringify({ root, limit: LIMIT, mark: MARK, ctx }),
        ],
        {
          encoding: "utf8",
          timeout: 240_000,
          killSignal: "SIGKILL",
          maxBuffer: 1 << 20,
        },
      ),
    ) as Built;
    expect(git(root, "status", "--porcelain")).toBe("");
  }, 300_000);

  afterAll(() => {
    if (root !== "") rmSync(root, { recursive: true, force: true });
  });

  it("the fixture: k rows count at most PARSE_WORK_MAX, k + 1 over it, both under 16777216 bytes", ({
    annotate,
  }) => {
    const MAX = 144179200;
    void annotate(
      `head ${String(built.headRows)} rows (${String(built.headBytes)} bytes); k ${String(built.k)}: ${String(built.headRows + built.k)} rows, ${String(built.bytesK)} bytes, count ${String(built.countK)}; k + 1: ${String(built.bytesK1)} bytes, count ${String(built.countK1)}`,
    );
    console.log(
      `CAP-094 c4 fixture: ${String(built.headRows + built.k)} rows, ${String(built.bytesK)} bytes, count ${String(built.countK)} (k ${String(built.k)})`,
    );
    expect(built.countK).toBeLessThanOrEqual(MAX);
    expect(built.countK1).toBeGreaterThan(MAX);
    expect(built.bytesK1).toBeLessThanOrEqual(LIMIT);
    expect(built.bytesPad).toBe(LIMIT + 1);
    expect(built.countPad).toBeGreaterThan(MAX);
  });

  it("(i) a version over both 16777216 bytes and the budget gets the byte message", () => {
    const before = state();
    const got = store(built.k + 1, built.padLen);
    expectRefused(got, BYTE_REFUSAL, before);
  }, 300_000);

  it("(ii) k + 1 rows: exactly 1 VERSION_TOO_LARGE with the parse-work message, the book unchanged", () => {
    const before = state();
    const got = store(built.k + 1, 1);
    expectRefused(got, P4_REFUSAL, before);
  }, 300_000);

  it("(iii) k rows: stored, and its read accepts it (the store path's NFR-15 evidence after P4)", ({
    annotate,
  }) => {
    const got = store(built.k, 1);
    void annotate(
      `store child: maxRSS ${String(got.maxRssMiB)} MiB, wall ${String(got.wallMs)} ms under --max-old-space-size=1536`,
    );
    console.log(
      `CAP-094 c4 (iii): maxRSS ${String(got.maxRssMiB)} MiB, wall ${String(got.wallMs)} ms`,
    );
    const result = got.result as { ok: boolean; id: string; file: string };
    expect(result.ok).toBe(true);
    expect(got.read).toEqual({ read: true, parse: true });
    expect(statSync(path.join(root, result.file)).size).toBe(built.bytesK);
    expect(built.bytesK).toBeLessThanOrEqual(LIMIT);
    expect(readHeads(root)).toMatchObject({ ok: true, positions: result.id });
    expect(JSON.stringify(got.result)).not.toContain(MARK);
  }, 300_000);
});
