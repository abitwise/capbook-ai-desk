// CAP-074 QE: the write cap counts bytes, not characters, and it comes before
// nextNumber, the self-parse and every write (ADR-0006 "The write cap", ADR-0026
// gf-arch39). Multi-byte UTF-8 content is built in code at test time; nothing is
// committed. Spies wrap the real functions (they never change behaviour) so the
// order is observed, and a control case proves the spies see store.ts's calls.
// Wall time is never asserted; each timeout is declared per case.
import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import {
  buildScoped,
  serializeVersion,
  type ScopedChange,
} from "../../../src/core/positions/version.js";
import { git, HOST, makeBook, NOW, snapshot } from "../../helpers/book.js";
import { IMPORT_FILE } from "../../helpers/versions.js";

const calls = vi.hoisted(() => ({
  nextNumber: 0,
  parseVersion: 0,
  takeLock: 0,
  releaseLock: 0,
}));

vi.mock("../../../src/core/book/versions.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/book/versions.js")>();
  return {
    ...real,
    nextNumber: (...a: Parameters<typeof real.nextNumber>) => {
      calls.nextNumber++;
      return real.nextNumber(...a);
    },
  };
});
vi.mock("../../../src/core/positions/version.js", async (importOriginal) => {
  const real =
    await importOriginal<
      typeof import("../../../src/core/positions/version.js")
    >();
  return {
    ...real,
    parseVersion: (...a: Parameters<typeof real.parseVersion>) => {
      calls.parseVersion++;
      return real.parseVersion(...a);
    },
  };
});
vi.mock("../../../src/core/book/lock.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/book/lock.js")>();
  return {
    ...real,
    takeLock: (...a: Parameters<typeof real.takeLock>) => {
      calls.takeLock++;
      return real.takeLock(...a);
    },
    releaseLock: (...a: Parameters<typeof real.releaseLock>) => {
      calls.releaseLock++;
      real.releaseLock(...a);
    },
  };
});

const LIMIT = 16777216;
const MARK = "ZZQE74";
// 4 bytes and 2 UTF-16 units each; 3 bytes and 1 unit; 2 bytes and 1 unit.
const WIDE = "\u{1F600}";
const EURO = "€";
const E_ACUTE = "é";

const ctx: WriteContext = {
  command: "test write cap qe",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;

function changeOf(account: string, n: number, source: string): ScopedChange {
  return {
    account,
    asOf: "2026-11-02",
    positions: Array.from({ length: n }, (_, i) => ({
      account,
      instrument: `${MARK}-${i.toString(36).toUpperCase().padStart(6, "0")}`,
      quantity: "1",
      cost_basis: "1",
      currency: "USD",
    })),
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

function bytesOf(change: ScopedChange): Uint8Array {
  const built = buildScoped(null, null, change);
  if (built.kind !== "version") throw new Error("the change is not a version");
  return serializeVersion(built.version).bytes;
}

/** `b` bytes of multi-byte UTF-8: mostly 4-byte characters, the rest 1 to 3 bytes. */
function multiBytePad(b: number): string {
  return WIDE.repeat(Math.floor(b / 4)) + ["", "x", E_ACUTE, EURO][b % 4];
}

/**
 * A change on a book with no head whose built version is exactly `target`
 * bytes, about 4 MB of them in multi-byte characters in the origin source (the
 * account and instrument ids carry multi-byte text too).
 */
function sizedMultiByte(target: number): ScopedChange {
  const account = `${MARK}-${EURO}${E_ACUTE}`;
  const one = bytesOf(changeOf(account, 1, "x")).length;
  const rowBytes = bytesOf(changeOf(account, 2, "x")).length - one;
  const base = one - rowBytes;
  const n = Math.floor((target - base - 1 - 4_000_000) / rowBytes);
  return changeOf(account, n, multiBytePad(1 + target - (base + n * rowBytes)));
}

const REFUSAL = {
  ok: false,
  errors: [
    {
      code: "VERSION_TOO_LARGE",
      message: "the new version would be larger than 16777216 bytes",
      hint: "a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)",
    },
  ],
  warnings: [],
};

beforeEach(() => {
  calls.nextNumber = 0;
  calls.parseVersion = 0;
  calls.takeLock = 0;
  calls.releaseLock = 0;
});

describe("CAP-074 QE: the spies see store.ts's calls (control)", () => {
  it("a small stored change calls nextNumber and the self-parse once, and takes and releases the lock once", () => {
    const root = makeBook();
    calls.nextNumber = 0;
    calls.parseVersion = 0;
    calls.takeLock = 0;
    calls.releaseLock = 0;
    const result = storeScopedVersion(root, ctx, changeOf("A1", 1, "generic"));
    expect(result.ok).toBe(true);
    expect(calls).toEqual({
      nextNumber: 1,
      parseVersion: 1,
      takeLock: 1,
      releaseLock: 1,
    });
  }, 30_000);
});

describe("CAP-074 QE: bytes, not characters, and the order", () => {
  it("refuses 16777217 bytes whose text is far under 16777216 characters, before nextNumber, the self-parse and any write", () => {
    const root = makeBook();
    const change = sizedMultiByte(LIMIT + 1);
    const bytes = bytesOf(change);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    expect(bytes.length).toBe(LIMIT + 1);
    // A character count (UTF-16 units or code points) would accept this.
    expect(text.length).toBeLessThan(LIMIT - 1_000_000);
    expect([...text].length).toBeLessThan(LIMIT - 1_000_000);
    const before = snapshot(root);
    calls.nextNumber = 0;
    calls.parseVersion = 0;
    calls.takeLock = 0;
    calls.releaseLock = 0;
    const result = storeScopedVersion(root, ctx, change);
    expect(result).toStrictEqual(REFUSAL);
    // The cap ran before nextNumber and the self-parse; the lock was released.
    expect(calls).toEqual({
      nextNumber: 0,
      parseVersion: 0,
      takeLock: 1,
      releaseLock: 1,
    });
    // Nothing created: no positions/ file or dir, no temp file, no state.yaml or
    // ledger change, no commit, no lock (snapshot holds every file and dir).
    expect(snapshot(root)).toEqual(before);
    expect(git(root, "status", "--porcelain", "--ignored")).toBe("");
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
    const json = JSON.stringify(result);
    for (const t of [MARK, WIDE, EURO, E_ACUTE, "positions/", ".yaml"]) {
      expect(json).not.toContain(t);
    }
  }, 120_000);
});

// The same multi-byte sizing in plain JS, for the child that imports dist.
const CHILD = `
const [{ storeScopedVersion }, { buildScoped, serializeVersion }, { readVersion }] =
  await Promise.all([import(${JSON.stringify(DIST("core/positions/store.js"))}),
    import(${JSON.stringify(DIST("core/positions/version.js"))}),
    import(${JSON.stringify(DIST("core/book/versions.js"))})]);
const { root, ctx, target, mark, file } = JSON.parse(process.argv[1]);
const account = mark + "-\\u20AC\\u00E9";
const changeOf = (n, source) => ({ account, asOf: "2026-11-02",
  positions: Array.from({ length: n }, (_, i) => ({ account,
    instrument: mark + "-" + i.toString(36).toUpperCase().padStart(6, "0"),
    quantity: "1", cost_basis: "1", currency: "USD" })),
  cash: [], origin: { kind: "import", account, file, format: "csv", source } });
const lengthOf = (c) => serializeVersion(buildScoped(null, null, c).version).bytes.length;
const pad = (b) => "\\u{1F600}".repeat(Math.floor(b / 4)) + ["", "x", "\\u00E9", "\\u20AC"][b % 4];
const one = lengthOf(changeOf(1, "x"));
const rowBytes = lengthOf(changeOf(2, "x")) - one;
const base = one - rowBytes;
const n = Math.floor((target - base - 1 - 4000000) / rowBytes);
const change = changeOf(n, pad(1 + target - (base + n * rowBytes)));
const stored = storeScopedVersion(root, ctx, change);
let read = false;
let chars = -1;
if (stored.ok) {
  const r = readVersion(root, "positions", stored.id, "positions");
  read = r.ok;
  if (r.ok) chars = new TextDecoder("utf-8", { fatal: true }).decode(r.bytes).length;
}
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ ok: stored.ok, id: stored.id, file: stored.file, read, chars, maxRssMiB }));
`;

describe("CAP-074 QE: exactly 16777216 bytes of multi-byte text is accepted", () => {
  it("stores it and its read accepts it, in a child under --max-old-space-size=1536", ({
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
          mark: MARK,
          file: IMPORT_FILE,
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
      chars: number;
      maxRssMiB: number;
    };
    expect(child.ok).toBe(true);
    expect(child.read).toBe(true);
    expect(statSync(path.join(root, child.file)).size).toBe(LIMIT);
    expect(child.chars).toBeGreaterThan(0);
    expect(child.chars).toBeLessThan(LIMIT - 1_000_000);
    // Recorded, never asserted.
    void annotate(
      `child maxRSS ${child.maxRssMiB} MiB under --max-old-space-size=1536`,
    );
  }, 60_000);
});
