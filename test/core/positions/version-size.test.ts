// CAP-067 criterion 4 (ADR-0006 gf-arch39, the per-input size check): the canonical
// size of a position version built by the real buildScoped(null, null, change) and
// serializeVersion from a change scoped to one account whose rows, written as the
// generic CSV (header plus rows, LF line ends), total at most 1048576 bytes. The
// test is the measurement of record: each shape's byte size is in a test annotation
// and on stdout. The policy half waits for CAP-010; it has no case and no skip.
import { describe, expect, it } from "vitest";
import {
  buildScoped,
  serializeVersion,
  type PositionRow,
} from "../../../src/core/positions/version.js";
import { importOrigin } from "../../helpers/versions.js";

/**
 * The bound criterion 4 asserts per costliest single-input shape (ADR-0006
 * gf-arch39: 6 MiB, in place of gf-arch32's 4 MiB). One place only. It guards the
 * per-input ratio; it is not a bound on what the core can write.
 */
const VERSION_SIZE_LIMIT = 6291456;
/** The import bound: the generic CSV of the rows totals at most this (CAP-057). */
const CSV_BUDGET = 1048576;

const HEADER = "account,type,instrument,quantity,cost_basis,currency\n";
const utf8 = (s: string) => Buffer.byteLength(s, "utf8");

/**
 * The most position rows for `account` whose generic CSV (header plus rows, LF)
 * fits the budget: short rows `<account>,position,<id>,1,1,USD` with the shortest
 * unique instrument ids (base 36). `account` holds no comma, quote, CR or LF, so
 * no field is quoted.
 */
function scopedChange(account: string) {
  let size = utf8(HEADER);
  const positions: PositionRow[] = [];
  for (let i = 0; ; i++) {
    const instrument = i.toString(36).toUpperCase();
    const line = `${account},position,${instrument},1,1,USD\n`;
    if (size + utf8(line) > CSV_BUDGET) break;
    size += utf8(line);
    positions.push({
      account,
      instrument,
      quantity: "1",
      cost_basis: "1",
      currency: "USD",
    });
  }
  return {
    csvBytes: size,
    change: {
      account,
      asOf: "2026-11-29",
      positions,
      cash: [],
      origin: importOrigin(account),
    },
  };
}

function measure(account: string) {
  const { csvBytes, change } = scopedChange(account);
  const built = buildScoped(null, null, change);
  if (built.kind !== "version") throw new Error("setup");
  const { bytes } = serializeVersion(built.version);
  return { csvBytes, rows: change.positions.length, size: bytes.length };
}

// Every account is well-formed text: no unpaired surrogate (CAP-072), no NUL
// (the CSV reader refuses it). Every escape is written visibly (CAP-058).

/** Criterion 4's three named shapes, (a), (b) and (c): the asserted cases. */
const CRITERION_SHAPES: [string, string][] = [
  ["(a) a 1-character ASCII account with short rows", "A"],
  ["(b) the same rows with the account U+0001", "\u0001"],
  ["(c) an account of 50 U+0085 characters", "\u0085".repeat(50)],
];

/** Extra measured shapes: recorded, and held to the same limit. */
const EXTRA_SHAPES: [string, string][] = [
  ["a 1-character C1 account (U+0080, escape set)", "\u0080"],
  ["a 1-character C1 account (U+0085)", "\u0085"],
  ["a 1-character tag account (U+E0001, escape set)", "\u{E0001}"],
  ["a 50-character C1 account (U+0080)", "\u0080".repeat(50)],
  ["a 50-character zero-width account (U+200B)", "\u200b".repeat(50)],
  ["a 50-character C0 account (U+0001)", "\u0001".repeat(50)],
];

function record(
  name: string,
  account: string,
  annotate: (message: string) => unknown,
) {
  const m = measure(account);
  const line = `${name}: ${m.rows} rows, CSV ${m.csvBytes} bytes, version ${m.size} bytes`;
  // The measurement of record (CAP-067 criterion 4).
  console.log(`CAP-067 criterion 4: ${line}`);
  void annotate(line);
  return m;
}

describe("criterion 4: a version from one scoped CSV of at most 1048576 bytes (ADR-0006 gf-arch39)", () => {
  it("each shape's CSV fits the 1048576-byte budget", () => {
    for (const [, account] of [...CRITERION_SHAPES, ...EXTRA_SHAPES]) {
      const { csvBytes } = scopedChange(account);
      expect(csvBytes).toBeLessThanOrEqual(CSV_BUDGET);
      expect(csvBytes).toBeGreaterThan(CSV_BUDGET - 200);
    }
  });

  for (const [name, account] of CRITERION_SHAPES) {
    it(`${name}: the version is at most 6291456 bytes`, ({ annotate }) => {
      const m = record(name, account, annotate);
      expect(m.csvBytes).toBeLessThanOrEqual(CSV_BUDGET);
      expect(m.size).toBeLessThanOrEqual(VERSION_SIZE_LIMIT);
    }, 60_000);
  }

  it("extra measured shapes: each is recorded and at most the same limit", ({
    annotate,
  }) => {
    for (const [name, account] of EXTRA_SHAPES) {
      const m = record(name, account, annotate);
      expect(m.size).toBeLessThanOrEqual(VERSION_SIZE_LIMIT);
    }
  }, 120_000);
});
