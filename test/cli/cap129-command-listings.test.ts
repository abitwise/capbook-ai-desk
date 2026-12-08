// CAP-129 criterion 2 (G-QE3-1): each book-opening command lists prices/ the
// same number of times at 1 and at 64 ledgered prices files. Each command runs
// as a child process of the dist bin with test/helpers/listing-counter.mjs
// preloaded, which counts readdirSync per path in the whole process. Pinned:
// policy show 1 and doctor 1 (the scan's walk), compute 2 (the scan's walk and
// compute's own listing, ADR-0017 decision 14), prices set 2 (the scan's walk
// under the lock, and readPricesFile's own locate). The total listing count is
// equal on the two books. The read commands leave the book byte-identical.
// Wall time is never asserted. Synthetic data only.
import { spawnSync } from "node:child_process";
import { cpSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { tempDir } from "../helpers/book.js";
import {
  AS_OF,
  close,
  computeBook,
  inst,
  policyOf,
  pos,
  putPrices,
} from "../helpers/compute-book.js";
import { fullSnapshot } from "../helpers/doctor.js";

const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const counter = pathToFileURL(
  fileURLToPath(new URL("../helpers/listing-counter.mjs", import.meta.url)),
).href;

/** `n` consecutive dates ending at AS_OF, ascending. */
const datesBefore = (n: number): string[] =>
  Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(2026, 10, 27 - (n - 1 - i))).toISOString().slice(0, 10),
  );

function bookWith(n: number): string {
  const root = computeBook({
    policy: policyOf([["core", 1]]),
    instruments: [inst("X", "core")],
    positions: [pos("X", "10")],
  });
  datesBefore(n).forEach((d, i) =>
    putPrices(root, d, { closes: [close("X", `${i + 1}.00`)], fx: [] }),
  );
  return root;
}

interface Counted {
  code: number | null;
  prices: number;
  total: number;
}

/** One command on a fresh copy of `book`, counted; a read leaves the copy unchanged. */
function counted(book: string, argv: string[], read: boolean): Counted {
  const root = path.join(tempDir(), "book");
  cpSync(book, root, { recursive: true });
  const out = path.join(tempDir(), "listed.json");
  const before = fullSnapshot(root);
  const r = spawnSync(
    process.execPath,
    [`--import=${counter}`, bin, ...argv, "--book", root],
    {
      encoding: "utf8",
      timeout: 60_000,
      killSignal: "SIGKILL",
      env: { ...process.env, CAPDESK_TEST_LISTING_OUT: out },
    },
  );
  expect(r.error).toBeUndefined();
  if (read) expect(fullSnapshot(root)).toEqual(before);
  const { listed } = JSON.parse(readFileSync(out, "utf8")) as {
    listed: Record<string, number>;
  };
  return {
    code: r.status,
    prices: listed[path.join(root, "prices")] ?? 0,
    total: Object.values(listed).reduce((a, b) => a + b, 0),
  };
}

const COMMANDS: [string, string[], boolean, number][] = [
  ["policy show", ["policy", "show", "--json"], true, 1],
  ["compute", ["compute", "--json", "--as-of", AS_OF], true, 2],
  ["doctor", ["doctor", "--json"], true, 1],
  [
    "prices set",
    [
      "prices",
      "set",
      "X",
      "1.00",
      "--date",
      "2026-11-28",
      "--currency",
      "EUR",
      "--json",
    ],
    false,
    2,
  ],
];

describe("CAP-129 criterion 2: each command lists prices/ the same at 1 and 64 files", () => {
  it.each(COMMANDS)(
    "%s lists prices/ the same number of times on both books, and exits 0",
    (_name, argv, read, pricesListings) => {
      const one = counted(bookWith(1), argv, read);
      const many = counted(bookWith(64), argv, read);
      expect([one.code, many.code]).toEqual([0, 0]);
      expect([one.prices, many.prices]).toEqual([
        pricesListings,
        pricesListings,
      ]);
      expect(many.total).toBe(one.total);
      // Timeout below: two books and two child runs; a bound, never an assertion.
    },
    120_000,
  );
});
