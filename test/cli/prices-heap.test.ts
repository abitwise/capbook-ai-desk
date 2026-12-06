// CAP-021 T6, the heavy file (ADR-0001 "Heavy-child test harness", gf-arch72):
// criterion 13, NFR-15 for `prices set` (ADR-0026 gf-arch81 Consequences, W1
// owner-approved). Each case runs run() from dist in a child process under
// `node --max-old-space-size=1536`, one at a time, with a 120 s SIGKILL safety
// timer. Every fixture is built at test time with the core builder and recorded
// in the ledger, never committed; its counts are asserted before the run. The
// parent never parses a fixture: it compares the written file's sha256 with the
// text it built. The child's exit is asserted; maxRSS and wall time are
// recorded, never asserted. A heap abort is an NFR-15 finding for the Architect,
// never a test edit.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  PARSE_WORK_MAX,
  parseWork,
  stringifyBook,
} from "../../src/core/model/yaml.js";
import {
  buildPricesFile,
  type Close,
  type Rate,
} from "../../src/core/prices/file.js";
import { makeBook, NOW, recordHandEdit } from "../helpers/book.js";

const MAIN = fileURLToPath(new URL("../../dist/cli/main.js", import.meta.url));
const LIMIT = 16777216;
const DATE = "2026-11-27";
const FILE = `prices/${DATE}.yaml`;
/** The child's SIGKILL timer: a safety net, not a speed claim (gf-arch72 rule 4). */
const KILL_MS = 120_000;
/** A test's timeout: its children's timers plus 60 s, plus the parent's fixture work. */
const timeout = (children: number) => children * KILL_MS + 60_000 + 120_000;

const count = (text: string) => parseWork(text, Number.MAX_SAFE_INTEGER);
const bytes = (text: string) => Buffer.byteLength(text);
const sha = (b: string | Uint8Array) =>
  createHash("sha256").update(b).digest("hex");

/** The n-th three-capital code, AAA first. */
const code = (n: number) =>
  String.fromCharCode(
    65 + Math.floor(n / 676),
    65 + (Math.floor(n / 26) % 26),
    65 + (n % 26),
  );
const CODES = 26 ** 3;
/** The i-th pair: base by i / (CODES - 1), the quote any other code. */
function rate(i: number): Rate {
  const b = Math.floor(i / (CODES - 1));
  const q = i % (CODES - 1);
  return {
    base: code(b),
    quote: code(q >= b ? q + 1 : q),
    rate: "1",
    source: "manual",
  };
}
/** Four-character ids, fixed width, so each close adds the same bytes. */
const id = (i: number) => i.toString(36).toUpperCase().padStart(4, "0");
const close = (i: number): Close => ({
  instrument: id(i),
  close: "1",
  currency: "EUR",
  source: "manual",
});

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

interface Ran {
  code: number;
  ms: number;
  maxRSS: number;
  out?: string;
}

/** Runs run(argv) from dist in a child under the 1536 MiB heap limit, SIGKILL at KILL_MS. */
function child(argv: string[]) {
  const script = `
    const { run } = await import(${JSON.stringify(MAIN)});
    const t0 = Date.now();
    const r = await run(${JSON.stringify(argv)}, { now: new Date(${JSON.stringify(NOW)}), env: {}, cwd: "/", host: "h", pid: process.pid });
    const ms = Date.now() - t0;
    process.stdout.write(JSON.stringify({ code: r.code, ms, maxRSS: process.resourceUsage().maxRSS, ...(r.code === 0 ? {} : { out: r.stdout + r.stderr }) }));
  `;
  const t0 = Date.now();
  const out = spawnSync(
    process.execPath,
    ["--max-old-space-size=1536", "--input-type=module", "-e", script],
    {
      encoding: "utf8",
      maxBuffer: 1 << 24,
      timeout: KILL_MS,
      killSignal: "SIGKILL",
    },
  );
  return {
    status: out.status,
    signal: out.signal,
    stdout: out.stdout,
    stderr: out.stderr,
    wallMs: Date.now() - t0,
  };
}

/** Records the run (never asserted) and returns what the child reported, or undefined. */
function record(
  label: string,
  r: ReturnType<typeof child>,
  annotate: (m: string) => unknown,
): Ran | undefined {
  const got = r.status === 0 ? (JSON.parse(r.stdout) as Ran) : undefined;
  const line =
    got === undefined
      ? `${label}: no result: child exit ${String(r.status)}, signal ${String(r.signal)}, ${r.wallMs} ms; stderr ${r.stderr.slice(0, 400)}`
      : `${label}: exit ${got.code}, ${got.ms} ms in run, ${r.wallMs} ms wall, maxRSS ${Math.round(got.maxRSS / 1024)} MiB`;
  console.log(`CAP-021 ${line}`);
  void annotate(line);
  return got;
}

const set = (root: string, subject: string, currency = "EUR") => [
  "prices",
  "set",
  subject,
  "1",
  "--date",
  DATE,
  "--currency",
  currency,
  "--book",
  root,
  "--json",
];

describe("criterion 13: NFR-15, prices set in a 1536 MiB heap", () => {
  it(
    "case 1: one more minimal rate on a date holding 201365 rates; the file holds 201366",
    ({ annotate }) => {
      const N = 201365;
      const before = buildPricesFile({
        closes: [],
        fx: Array.from({ length: N }, (_, i) => rate(i)),
      });
      const after = buildPricesFile({
        closes: [],
        fx: Array.from({ length: N + 1 }, (_, i) => rate(i)),
      });
      const per = count(after) - count(before);
      expect(bytes(after)).toBe(15303837);
      expect(count(after)).toBe(144178491);
      expect(count(after)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(count(after) + per).toBeGreaterThan(PARSE_WORK_MAX);
      const root = makeBook();
      writeFileSync(path.join(root, FILE), before);
      recordHandEdit(root, FILE);
      const fixture = `fixture: ${FILE} ${bytes(before)} bytes (${N} rates); built ${bytes(after)} bytes, count ${count(after)} of ${PARSE_WORK_MAX}`;
      console.log(`CAP-021 criterion 13 case 1: ${fixture}`);
      void annotate(fixture);
      const { base, quote } = rate(N);
      const got = record(
        "criterion 13 case 1 (201366 rates)",
        child(set(root, `${base}/${quote}`, quote)),
        annotate,
      );
      expect(got?.out).toBeUndefined();
      expect(got?.code).toBe(0);
      expect(sha(readFileSync(path.join(root, FILE)))).toBe(sha(after));
    },
    timeout(1),
  );

  it(
    "case 2: one more close on a date holding 192840 closes, the master holding them and the new one; the file holds 192841",
    ({ annotate }) => {
      const N = 192840;
      const master = masterText(N + 1);
      expect(bytes(master)).toBeLessThanOrEqual(LIMIT);
      expect(count(master)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      const before = buildPricesFile({
        closes: Array.from({ length: N }, (_, i) => close(i)),
        fx: [],
      });
      const after = buildPricesFile({
        closes: Array.from({ length: N + 1 }, (_, i) => close(i)),
        fx: [],
      });
      const per = bytes(after) - bytes(before);
      expect(bytes(after)).toBe(16777188);
      expect(count(after)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(bytes(after) + per).toBeGreaterThan(LIMIT);
      const root = makeBook();
      writeFileSync(path.join(root, "instruments.yaml"), master);
      writeFileSync(path.join(root, FILE), before);
      recordHandEdit(root, "instruments.yaml", FILE);
      const fixture = `fixture: instruments.yaml ${bytes(master)} bytes (${N + 1} entries, count ${count(master)}), ${FILE} ${bytes(before)} bytes (${N} closes); built ${bytes(after)} bytes, count ${count(after)}`;
      console.log(`CAP-021 criterion 13 case 2: ${fixture}`);
      void annotate(fixture);
      const got = record(
        "criterion 13 case 2 (192841 closes)",
        child(set(root, id(N))),
        annotate,
      );
      expect(got?.out).toBeUndefined();
      expect(got?.code).toBe(0);
      expect(sha(readFileSync(path.join(root, FILE)))).toBe(sha(after));
    },
    timeout(1),
  );
});
