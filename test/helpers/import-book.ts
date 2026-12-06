// Books, files and runners for the `positions import` tests (CAP-017). The
// master goes through `instruments set` and every position version through the
// guarded writer, so each book is ledgered and the out-of-band scan is clean.
// Synthetic data only: ZZ-prefixed ISIN-shaped ids belong to no real security.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { run, type Io } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import { readHeads } from "../../src/core/book/versions.js";
import { HOST, makeBook, NOW, snapshot, tempDir } from "./book.js";
import { setList } from "./instruments.js";

export interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}
export interface Envelope {
  ok: boolean;
  as_of: string;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

export const AS_OF = "2026-11-27";

/** One master entry with every identifier. */
export const entry = (
  id: string,
  isin: string | undefined,
  symbol: string | undefined,
  currency = "EUR",
): Record<string, unknown> => ({
  id,
  name: `Instrument ${id}`,
  type: "etf",
  currency,
  ...(isin === undefined ? {} : { isin }),
  ...(symbol === undefined ? {} : { symbol }),
});

/** The default master: two EUR ETFs and a USD bond fund. */
export const MASTER = [
  entry("ETF-WORLD", "ZZ0TEST00011", "WRLD"),
  entry("ETF-EM", "ZZ0TEST00029", "EMKT"),
  entry("BOND-USD", "ZZ0TEST00037", "BUSD", "USD"),
];

/** A fresh book whose master holds `master`, through the `instruments set` apply. */
export function importBook(master: unknown[] = MASTER): string {
  const root = makeBook();
  if (master.length > 0) {
    const r = setList(root, master);
    if (!r.ok) throw new Error(`importBook: ${JSON.stringify(r.errors)}`);
  }
  return root;
}

export const HEADER =
  "account,type,instrument,isin,symbol,quantity,cost_basis,currency,amount";

/** A position row in HEADER order. */
export const pos = (
  account: string,
  ids: { instrument?: string; isin?: string; symbol?: string },
  quantity = "10",
  cost = "1000.00",
  currency = "EUR",
) =>
  [
    account,
    "position",
    ids.instrument ?? "",
    ids.isin ?? "",
    ids.symbol ?? "",
    quantity,
    cost,
    currency,
    "",
  ].join(",");

/** A cash row in HEADER order. */
export const cash = (account: string, amount: string, currency = "EUR") =>
  [account, "cash", "", "", "", "", "", currency, amount].join(",");

/** A CSV text: HEADER, then the rows, LF after each line. */
export const csv = (...rows: string[]) => `${[HEADER, ...rows].join("\n")}\n`;

/** A working directory holding one import file; returns its dir and name. */
export function inputFile(
  content: string | Uint8Array,
  name = "import.csv",
): { cwd: string; name: string; abs: string } {
  const cwd = tempDir();
  const abs = path.join(cwd, name);
  writeFileSync(abs, content);
  return { cwd, name, abs };
}

export const ioAt = (cwd: string): Io => ({
  now: new Date(NOW),
  env: {},
  cwd,
  host: HOST,
  pid: process.pid,
});

/** run() in `cwd`; `--json` put before any `--`. */
export async function runIn(cwd: string, argv: string[], json = true) {
  const end = argv.includes("--") ? argv.indexOf("--") : argv.length;
  const args = json
    ? [...argv.slice(0, end), "--json", ...argv.slice(end)]
    : argv;
  const r = await run(args, ioAt(cwd));
  return {
    code: r.code,
    stdout: r.stdout,
    stderr: r.stderr,
    body: json ? (JSON.parse(r.stdout) as Envelope) : undefined,
  };
}

/** `positions import <file> --account <a> --as-of <d> --book <root>` and extras. */
export const importArgv = (
  root: string,
  file: string,
  account: string,
  ...extra: string[]
) => [
  "positions",
  "import",
  file,
  "--account",
  account,
  ...(extra.includes("--as-of") ? [] : ["--as-of", AS_OF]),
  "--book",
  root,
  ...extra,
];

/** The dry run of `content` for `account` in a fresh working dir, `--json`. */
export async function dryRun(
  root: string,
  content: string | Uint8Array,
  account = "A",
  ...extra: string[]
) {
  const f = inputFile(content);
  const r = await runIn(
    f.cwd,
    importArgv(root, f.name, account, "--dry-run", ...extra),
  );
  return { ...r, body: r.body as Envelope, file: f };
}

/** The apply of `content` for `account` against the current head, with an approval. */
export async function apply(
  root: string,
  content: string | Uint8Array,
  account = "A",
  ...extra: string[]
) {
  const f = inputFile(content);
  const r = await runIn(
    f.cwd,
    importArgv(
      root,
      f.name,
      account,
      "--expect-head",
      headId(root) ?? "none",
      "--approval",
      "approved",
      ...extra,
    ),
  );
  return { ...r, body: r.body as Envelope, file: f };
}

/** The positions head id, or null. */
export function headId(root: string): string | null {
  const heads = readHeads(root);
  if (!heads.ok) throw new Error("headId: unreadable heads");
  return heads.positions;
}

/** The NFR-10 compare: file hashes, HEAD and commit count, and the ledger. */
export const state = (root: string) => ({
  ...snapshot(root),
  ledger: readFileSync(path.join(root, ".capdesk/ledger.jsonl"), "utf8"),
  entries: readLedger(root).length,
});

export const brief = (errors: Problem[]) =>
  errors.map((e) =>
    [e.code, e.line, e.field].filter((x) => x !== undefined).join(" "),
  );
