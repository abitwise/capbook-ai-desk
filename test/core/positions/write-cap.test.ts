// CAP-074: storeScopedVersion refuses a built version over VERSION_FILE_MAX_BYTES
// with VERSION_TOO_LARGE, before the self-parse and before any write (ADR-0006
// "The write cap", ADR-0026 gf-arch39). Fixtures are built at test time in
// temporary books and never committed; every length is asserted before the call.
// Wall time is never asserted. Each timeout is declared per case: the refused
// cases serialise a 16 MiB version twice (about 17 s on a quiet machine), the
// accepted case runs in a child under --max-old-space-size=1536 (NFR-15).
import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { readHeads } from "../../../src/core/book/versions.js";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import {
  buildScoped,
  serializeVersion,
  type PositionVersion,
  type ScopedChange,
} from "../../../src/core/positions/version.js";
import { git, HOST, makeBook, NOW, snapshot } from "../../helpers/book.js";
import { IMPORT_FILE, importOrigin } from "../../helpers/versions.js";

const LIMIT = 16777216;
const MARK = "ZZMARK";

const ctx: WriteContext = {
  command: "test write cap",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;

type Head = { version: PositionVersion; id: string } | null;

/** One short row; a fixed-width instrument id, so every row has the same byte count. */
function rows(account: string, n: number): ScopedChange["positions"] {
  return Array.from({ length: n }, (_, i) => ({
    account,
    instrument: `${MARK}-${i.toString(36).toUpperCase().padStart(6, "0")}`,
    quantity: "1",
    cost_basis: "1",
    currency: "USD",
  }));
}

function changeOf(
  account: string,
  n: number,
  source: string,
  asOf = "2026-11-02",
): ScopedChange {
  return {
    account,
    asOf,
    positions: rows(account, n),
    cash: [],
    origin: {
      kind: "import",
      account,
      file: IMPORT_FILE,
      format: "csv",
      source,
    },
  };
}

function lengthOf(head: Head, change: ScopedChange): number {
  const built = buildScoped(head?.version ?? null, head?.id ?? null, change);
  if (built.kind !== "version") throw new Error("the change is not a version");
  return serializeVersion(built.version).bytes.length;
}

/**
 * A change whose built version is exactly `target` bytes: the length is
 * base + n * R, with base and R taken from builds of 1 and 2 rows, and the
 * origin source (one ASCII field) padded for the rest.
 */
function sized(account: string, target: number, head: Head): ScopedChange {
  const one = lengthOf(head, changeOf(account, 1, "x"));
  const rowBytes = lengthOf(head, changeOf(account, 2, "x")) - one;
  const base = one - rowBytes;
  const n = Math.floor((target - base - 1) / rowBytes);
  const pad = "x".repeat(1 + target - (base + n * rowBytes));
  return changeOf(account, n, pad);
}

const REFUSAL = {
  ok: false,
  errors: [
    {
      code: "VERSION_TOO_LARGE",
      message: `the new version would be larger than ${LIMIT} bytes`,
      hint: `a version holds every account's rows, or the whole policy; the limit is ${LIMIT} bytes (16 MiB)`,
    },
  ],
  warnings: [],
};

/** The refusal's whole shape, and that the book did not change (NFR-10). */
function expectRefusedAndUnchanged(
  root: string,
  result: unknown,
  before: ReturnType<typeof snapshot>,
): void {
  expect(result).toStrictEqual(REFUSAL);
  const r = result as { errors: object[] };
  expect(Object.keys(r.errors[0] ?? {}).sort()).toEqual([
    "code",
    "hint",
    "message",
  ]);
  expect(Object.hasOwn(r, "data")).toBe(false);
  expect(snapshot(root)).toEqual(before);
  expect(git(root, "rev-parse", "HEAD").trim()).toBe(before.head);
  expect(git(root, "status", "--porcelain")).toBe("");
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
}

describe("criterion 1 and 2 (refused), 5: a version of 16777217 bytes", () => {
  it("(a) refuses it on a book with no head, writes nothing and leaks no text", () => {
    const root = makeBook();
    const change = sized(`${MARK}-B`, LIMIT + 1, null);
    expect(lengthOf(null, change)).toBe(LIMIT + 1);
    const before = snapshot(root);
    const result = storeScopedVersion(root, ctx, change);
    expectRefusedAndUnchanged(root, result, before);
    expect(JSON.stringify(result)).not.toContain(MARK);
  }, 120_000);

  it("(b) refuses it on top of a stored head, writes nothing and leaks no text", () => {
    const root = makeBook();
    const changeA: ScopedChange = {
      account: "A1",
      asOf: "2026-11-01",
      positions: rows("A1", 1),
      cash: [],
      origin: importOrigin("A1"),
    };
    const stored = storeScopedVersion(root, ctx, changeA);
    const builtA = buildScoped(null, null, changeA);
    if (builtA.kind !== "version") throw new Error("A is not a version");
    const head = {
      version: builtA.version,
      id: serializeVersion(builtA.version).id,
    };
    expect(stored.ok && stored.id).toBe(head.id);
    const change = sized(`${MARK}-B`, LIMIT + 1, head);
    expect(lengthOf(head, change)).toBe(LIMIT + 1);
    const before = snapshot(root);
    const result = storeScopedVersion(root, ctx, change);
    expectRefusedAndUnchanged(root, result, before);
    expect(JSON.stringify(result)).not.toContain(MARK);
    expect(readHeads(root)).toMatchObject({ ok: true, positions: head.id });
  }, 120_000);
});

describe("criterion 3: the cap comes before the self-parse", () => {
  it("returns VERSION_TOO_LARGE, and throws no TypeError, for an oversized lone-surrogate account", () => {
    const root = makeBook();
    // Built in code, never a raw byte in a file (ledger-surrogate-qe.test.ts).
    const change = sized(
      `${MARK}-${String.fromCharCode(0xd800)}`,
      LIMIT + 1,
      null,
    );
    expect(lengthOf(null, change)).toBeGreaterThan(LIMIT);
    const before = snapshot(root);
    let result: unknown;
    expect(() => {
      result = storeScopedVersion(root, ctx, change);
    }).not.toThrow();
    expectRefusedAndUnchanged(root, result, before);
  }, 120_000);
});

// The same sizing logic as `sized`, in plain JS, for the child that imports dist.
const CHILD = `
const [{ storeScopedVersion }, { buildScoped, serializeVersion }, { readVersion }] =
  await Promise.all([import(${JSON.stringify(DIST("core/positions/store.js"))}),
    import(${JSON.stringify(DIST("core/positions/version.js"))}),
    import(${JSON.stringify(DIST("core/book/versions.js"))})]);
const { root, ctx, target, account, mark, origin } = JSON.parse(process.argv[1]);
const rows = (n) => Array.from({ length: n }, (_, i) => ({ account,
  instrument: mark + "-" + i.toString(36).toUpperCase().padStart(6, "0"),
  quantity: "1", cost_basis: "1", currency: "USD" }));
const changeOf = (n, source) => ({ account, asOf: "2026-11-02", positions: rows(n),
  cash: [], origin: { ...origin, source } });
const lengthOf = (c) => serializeVersion(buildScoped(null, null, c).version).bytes.length;
const one = lengthOf(changeOf(1, "x"));
const rowBytes = lengthOf(changeOf(2, "x")) - one;
const base = one - rowBytes;
const n = Math.floor((target - base - 1) / rowBytes);
const change = changeOf(n, "x".repeat(1 + target - (base + n * rowBytes)));
const stored = storeScopedVersion(root, ctx, change);
let read = false;
if (stored.ok) read = readVersion(root, "positions", stored.id, "positions").ok;
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ ok: stored.ok, id: stored.id, file: stored.file, read, maxRssMiB }));
`;

describe("criterion 2 (accepted): a version of exactly 16777216 bytes, NFR-15", () => {
  it("stores it, and its read accepts it, in a child under --max-old-space-size=1536", ({
    annotate,
  }) => {
    const root = makeBook();
    const out = execFileSync(
      process.execPath,
      [
        "--max-old-space-size=1536",
        "--input-type=module",
        "-e",
        CHILD,
        JSON.stringify({
          root,
          ctx,
          target: LIMIT,
          account: `${MARK}-B`,
          mark: MARK,
          origin: importOrigin(`${MARK}-B`),
        }),
      ],
      {
        encoding: "utf8",
        timeout: 50_000,
        killSignal: "SIGKILL",
        maxBuffer: 1 << 20,
      },
    );
    const child = JSON.parse(out) as {
      ok: boolean;
      id: string;
      file: string;
      read: boolean;
      maxRssMiB: number;
    };
    expect(child.ok).toBe(true);
    expect(child.read).toBe(true);
    expect(statSync(path.join(root, child.file)).size).toBe(LIMIT);
    expect(readHeads(root)).toMatchObject({ ok: true, positions: child.id });
    // Recorded for NFR-15, never asserted.
    void annotate(
      `child maxRSS ${child.maxRssMiB} MiB under --max-old-space-size=1536`,
    );
  }, 60_000);
});
