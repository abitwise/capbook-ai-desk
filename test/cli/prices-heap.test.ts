// CAP-021 T6, the heavy file (ADR-0001 "Heavy-child test harness", gf-arch72):
// criterion 13, NFR-15 for `prices set` (ADR-0026 gf-arch81 Consequences, W1
// owner-approved). Each case runs run() from dist in a child process under
// `node --max-old-space-size=1536`, one at a time, with a 120 s SIGKILL safety
// timer. Every fixture is built at test time with the core builder and recorded
// in the ledger, never committed; its counts are asserted before the run. The
// parent never parses a fixture: it compares the written file's sha256 with the
// text the builder child built. The child's exit is asserted; maxRSS and wall time are
// recorded, never asserted. A heap abort is an NFR-15 finding for the Architect,
// never a test edit.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PARSE_WORK_MAX } from "../../src/core/model/yaml.js";
import { makeBook, NOW, recordHandEdit } from "../helpers/book.js";

const MAIN = fileURLToPath(new URL("../../dist/cli/main.js", import.meta.url));
const LIMIT = 16777216;
const DATE = "2026-11-27";
const FILE = `prices/${DATE}.yaml`;
/** The child's SIGKILL timer: a safety net, not a speed claim (gf-arch72 rule 4). */
const KILL_MS = 120_000;
/** A test's timeout: its children's timers plus 60 s, plus the parent's fixture work. */
const timeout = (children: number) => children * KILL_MS + 60_000 + 120_000;
/** The builder child's SIGKILL timer: inside the 120 s "parent's fixture work" slot of timeout(). */
const BUILDER_KILL_MS = 100_000;

const sha = (b: string | Uint8Array) =>
  createHash("sha256").update(b).digest("hex");

const DIST = (rel: string) =>
  new URL(`../../dist/${rel}`, import.meta.url).href;

// The fixture builder runs in its own plain child (heap 4096 MiB, no coverage),
// so the test worker never builds, counts or holds a fixture. It builds each file
// with the core writer (buildPricesFile, and stringifyBook 1024 entries at a
// time for the master), writes the files the command reads, and returns the
// byte lengths, the parse-work counts and the sha-256 of the text the command
// must write.
const BUILDER = `
const [{ parseWork, stringifyBook }, { buildPricesFile }, fs, path, crypto] = await Promise.all([
  import(${JSON.stringify(DIST("core/model/yaml.js"))}),
  import(${JSON.stringify(DIST("core/prices/file.js"))}),
  import("node:fs"), import("node:path"), import("node:crypto")]);
const { which, root, file } = JSON.parse(process.argv[1]);
const count = (text) => parseWork(text, Number.MAX_SAFE_INTEGER);
const bytes = (text) => Buffer.byteLength(text);
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
// The n-th three-capital code, AAA first.
const code = (n) => String.fromCharCode(
  65 + Math.floor(n / 676), 65 + (Math.floor(n / 26) % 26), 65 + (n % 26));
const CODES = 26 ** 3;
// The i-th pair: base by i / (CODES - 1), the quote any other code.
const rate = (i) => {
  const b = Math.floor(i / (CODES - 1));
  const q = i % (CODES - 1);
  return { base: code(b), quote: code(q >= b ? q + 1 : q), rate: "1", source: "manual" };
};
// Four-character ids, fixed width, so each close adds the same bytes.
const id = (i) => i.toString(36).toUpperCase().padStart(4, "0");
const close = (i) => ({ instrument: id(i), close: "1", currency: "EUR", source: "manual" });
// The master as the writer writes it: stringifyBook 1024 entries at a time.
const masterText = (n) => {
  const parts = [];
  for (let i = 0; i < n; i += 1024) {
    const ids = Array.from({ length: Math.min(1024, n - i) }, (_, k) => i + k);
    parts.push(stringifyBook(ids.map((k) => ({ id: id(k), name: "n", type: "etf", currency: "EUR" }))));
  }
  return parts.join("");
};
let out;
if (which === 1) {
  const N = 201365;
  const before = buildPricesFile({ closes: [], fx: Array.from({ length: N }, (_, i) => rate(i)) });
  const after = buildPricesFile({ closes: [], fx: Array.from({ length: N + 1 }, (_, i) => rate(i)) });
  fs.writeFileSync(path.join(root, file), before);
  const { base, quote } = rate(N);
  out = { subject: base + "/" + quote, currency: quote,
    bytesBefore: bytes(before), bytesAfter: bytes(after),
    countBefore: count(before), countAfter: count(after), shaAfter: sha(after) };
} else {
  const N = 192840;
  const master = masterText(N + 1);
  const before = buildPricesFile({ closes: Array.from({ length: N }, (_, i) => close(i)), fx: [] });
  const after = buildPricesFile({ closes: Array.from({ length: N + 1 }, (_, i) => close(i)), fx: [] });
  fs.writeFileSync(path.join(root, "instruments.yaml"), master);
  fs.writeFileSync(path.join(root, file), before);
  out = { subject: id(N), bytesMaster: bytes(master), countMaster: count(master),
    bytesBefore: bytes(before), bytesAfter: bytes(after), countAfter: count(after),
    shaAfter: sha(after) };
}
process.stdout.write(JSON.stringify(out));
`;

interface Built1 {
  subject: string;
  currency: string;
  bytesBefore: number;
  bytesAfter: number;
  countBefore: number;
  countAfter: number;
  shaAfter: string;
}

interface Built2 {
  subject: string;
  bytesMaster: number;
  countMaster: number;
  bytesBefore: number;
  bytesAfter: number;
  countAfter: number;
  shaAfter: string;
}

/** Builds a case's fixture files in `root` in the builder child, SIGKILL at BUILDER_KILL_MS. */
function build<T>(which: 1 | 2, root: string): T {
  const t0 = Date.now();
  const out = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=4096",
      "--input-type=module",
      "-e",
      BUILDER,
      JSON.stringify({ which, root, file: FILE }),
    ],
    {
      encoding: "utf8",
      maxBuffer: 1 << 20,
      timeout: BUILDER_KILL_MS,
      killSignal: "SIGKILL",
    },
  );
  console.log(
    `CAP-152 builder child case ${which}: exit ${String(out.status)}, ${Date.now() - t0} ms wall`,
  );
  if (out.status !== 0) {
    throw new Error(
      `builder child exit ${String(out.status)}, signal ${String(out.signal)}: ${out.stderr.slice(0, 400)}`,
    );
  }
  return JSON.parse(out.stdout) as T;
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
      const root = makeBook();
      const built = build<Built1>(1, root);
      const countAfter = built.countAfter;
      const per = countAfter - built.countBefore;
      expect(built.bytesAfter).toBe(15303837);
      expect(countAfter).toBe(144178491);
      expect(countAfter).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(countAfter + per).toBeGreaterThan(PARSE_WORK_MAX);
      recordHandEdit(root, FILE);
      const fixture = `fixture: ${FILE} ${built.bytesBefore} bytes (${N} rates); built ${built.bytesAfter} bytes, count ${countAfter} of ${PARSE_WORK_MAX}`;
      console.log(`CAP-021 criterion 13 case 1: ${fixture}`);
      void annotate(fixture);
      const got = record(
        "criterion 13 case 1 (201366 rates)",
        child(set(root, built.subject, built.currency)),
        annotate,
      );
      expect(got?.out).toBeUndefined();
      expect(got?.code).toBe(0);
      expect(sha(readFileSync(path.join(root, FILE)))).toBe(built.shaAfter);
    },
    timeout(1),
  );

  it(
    "case 2: one more close on a date holding 192840 closes, the master holding them and the new one; the file holds 192841",
    ({ annotate }) => {
      const N = 192840;
      const root = makeBook();
      const built = build<Built2>(2, root);
      expect(built.bytesMaster).toBeLessThanOrEqual(LIMIT);
      expect(built.countMaster).toBeLessThanOrEqual(PARSE_WORK_MAX);
      const per = built.bytesAfter - built.bytesBefore;
      expect(built.bytesAfter).toBe(16777188);
      expect(built.countAfter).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(built.bytesAfter + per).toBeGreaterThan(LIMIT);
      recordHandEdit(root, "instruments.yaml", FILE);
      const fixture = `fixture: instruments.yaml ${built.bytesMaster} bytes (${N + 1} entries, count ${built.countMaster}), ${FILE} ${built.bytesBefore} bytes (${N} closes); built ${built.bytesAfter} bytes, count ${built.countAfter}`;
      console.log(`CAP-021 criterion 13 case 2: ${fixture}`);
      void annotate(fixture);
      const got = record(
        "criterion 13 case 2 (192841 closes)",
        child(set(root, built.subject)),
        annotate,
      );
      expect(got?.out).toBeUndefined();
      expect(got?.code).toBe(0);
      expect(sha(readFileSync(path.join(root, FILE)))).toBe(built.shaAfter);
    },
    timeout(1),
  );
});
