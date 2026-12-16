// CAP-103 criteria 7 and B4: the P4b calibration guard (ADR-0001 "YAML parse
// work (P4)", P4b "Measured at the budget", gf-arch65; NFR-15). Not a red test;
// CAP-094's calibration file stays as it is. For each shape below (gf-arch65's
// last 7 of 26, from "dq-long", gf-arch73's collections nested in flow
// collections (CAP-103 QE G1-QE), a block list of cash-like rows, and
// gf-arch75's block collections; CAP-119 moved them here from
// parse-work-calibration-p4b.test.ts, which holds the rest) a plain child (no
// coverage, 4096 MiB, a 50 s SIGKILL timer, wall logged, not asserted) solves
// from dist, with the exported counter, the largest n whose text
// counts at most PARSE_WORK_MAX, or the largest n of
// at most 16777216 bytes when that comes first, and the parent asserts the exact
// boundary on the counts it returns
// (n + 1 is over the budget or over the byte bound). The counts are affine in n
// only for large n (the double-quote weight starts at 128 characters), so the
// slope comes from two large sample points and the boundary is then checked on
// the full texts. A child under --max-old-space-size=1536, one at a time, runs
// the full parseBook from dist (every pass, and toJS for an accepted shape) and
// must exit normally with the pinned result. Its SIGKILL timer, KILL_MS, is a
// 120 s safety kill, wall recorded, not asserted (gf-arch72): it ends a hung
// child, it is not a CPU or wall bound. maxRSS and wall time are logged, never
// asserted. This is a heavy file (vitest.config.ts HEAVY_TEST_FILES). Never
// skipped: it runs on every CI leg, and a yaml or Node upgrade re-runs it. A
// heap abort or a kill on any leg stops the ticket for the Architect; no
// weight, budget or shape is loosened.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { PARSE_WORK_MAX } from "../../../src/core/model/yaml.js";

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;
const BYTES_MAX = 16777216;
/** 120 s safety kill, wall recorded, not asserted (gf-arch72). */
const KILL_MS = 120_000;
/** 50 s safety kill of a counting child, inside the 60 s of the parent's work. */
const COUNT_KILL_MS = 50_000;
const ALIASES = "YAML aliases (*name) are not allowed";
const DUPLICATE = "a key appears twice in one map";
const COLLECTION_KEY = "a map key is a list or map";

type Result = { ok: true } | { ok: false; reason: string; line?: number };

// One-line builders. The child gets the same functions as source text, and
// checks it built the same byte length. Each shape's result at its n is pinned.
const SHAPES: Record<string, [(n: number) => string, Result]> = {
  "dq-long": [(n) => 'k: "' + "x".repeat(n) + '"\n', { ok: true }],
  "dq-escapes": [(n) => 'k: "' + "\\n".repeat(n) + '"\n', { ok: true }],
  "dq-and-aliases": [
    (n) => 'a: "' + "x".repeat(8e6) + '"\nb: [' + "*a,".repeat(n) + "]\n",
    { ok: false, reason: ALIASES, line: 2 },
  ],
  "blank-block-and-flows": [
    (n) => "a: |\n" + "\n".repeat(3e6) + "  x\nb:\n" + "- [a]\n".repeat(n),
    { ok: true },
  ],
  "literal-items": [(n) => "- |\n x\n".repeat(n), { ok: true }],
  "plain-items": [(n) => "- x\n".repeat(n), { ok: true }],
  "empty-keys": [
    (n) => "x:\n".repeat(n),
    { ok: false, reason: DUPLICATE, line: 2 },
  ],
  // gf-arch73 (CAP-103 QE G1-QE): collections nested in flow collections.
  // Without part g (ADR-0001 P4 row, owner decision pending), 8 levels and
  // deeper, in block items or a flow list, abort on heap at the budget.
  "nest-2-items": [(n) => "- [[a]]\n".repeat(n), { ok: true }],
  "nest-3-items": [(n) => "- [[[a]]]\n".repeat(n), { ok: true }],
  "nest-4-items": [(n) => "- [[[[a]]]]\n".repeat(n), { ok: true }],
  "nest-5-items": [(n) => "- [[[[[a]]]]]\n".repeat(n), { ok: true }],
  "nest-6-items": [(n) => "- [[[[[[a]]]]]]\n".repeat(n), { ok: true }],
  "nest-7-items": [(n) => "- [[[[[[[a]]]]]]]\n".repeat(n), { ok: true }],
  // With part g (gf-arch73): the G1-QE regression, QE's 8 levels and deeper.
  "nest-8-items": [(n) => "- [[[[[[[[a]]]]]]]]\n".repeat(n), { ok: true }],
  "nest-16-items": [
    (n) => "- [[[[[[[[[[[[[[[[a]]]]]]]]]]]]]]]]\n".repeat(n),
    { ok: true },
  ],
  "nest-32-items": [
    (n) =>
      "- [[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[a]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]\n".repeat(
        n,
      ),
    { ok: true },
  ],
  "nest-8-flow-list": [
    (n) => "[" + "[[[[[[[[a]]]]]]]],".repeat(n) + "]\n",
    { ok: true },
  ],
  "nested-one-flow-list": [(n) => "[" + "[a],".repeat(n) + "]\n", { ok: true }],
  "qmark-flow-keys": [
    (n) => "? [a]\n".repeat(n),
    { ok: false, reason: COLLECTION_KEY, line: 1 },
  ],
  "empty-pair-items": [(n) => "- [:]\n".repeat(n), { ok: true }],
  "flow-in-block-crlf": [(n) => "- [a]\r\n".repeat(n), { ok: true }],
  // a block list of cash-like rows
  "cash-like": [
    (n) =>
      'accounts:\n- account: "a"\n  as_of: "2026-11-02"\ncash:\n' +
      '- account: "a"\n  currency: "AAA"\n  amount: "1"\n'.repeat(n),
    { ok: true },
  ],
  // gf-arch75 (CAP-103 QE G5-QE, G6-QE, and the worst of the 542-shape
  // grammar sweep): block collections that are the whole content of a block
  // item, key or value, under part h (ADR-0001 P4 row, owner-approved
  // 2026-12-01, note d281df06). Without h, ? nests of 16 and 64 abort on heap
  // at the budget. The grammar's names: KQs-a-8, QKcs-a-8, DKs1-a-16, Ds-a-8,
  // Ks-a-8. `? [a]` is qmark-flow-keys above.
  "qmark-nest-2": [
    (n) => "? ? a\n".repeat(n),
    { ok: false, reason: COLLECTION_KEY, line: 1 },
  ],
  "qmark-nest-16": [
    (n) => ("? ".repeat(16) + "a\n").repeat(n),
    { ok: false, reason: COLLECTION_KEY, line: 1 },
  ],
  "qmark-nest-64": [
    (n) => ("? ".repeat(64) + "a\n").repeat(n),
    { ok: false, reason: COLLECTION_KEY, line: 1 },
  ],
  "dash-nest-8": [(n) => ("- ".repeat(8) + "a\n").repeat(n), { ok: true }],
  "dash-nest-64": [(n) => ("- ".repeat(64) + "a\n").repeat(n), { ok: true }],
  "dash-nest-256": [(n) => ("- ".repeat(256) + "a\n").repeat(n), { ok: true }],
  "key-qmark-staircase-8": [
    (n) => {
      let s = "";
      for (let i = 0; i < n; i++) {
        s += "k" + String(i) + ":\n  ?\n    k:\n      ?\n        k:\n";
        s += "          ?\n            k:\n              ? a\n";
      }
      return s;
    },
    { ok: false, reason: COLLECTION_KEY, line: 3 },
  ],
  "qmark-key-alternation-8": [
    (n) => "? k:\n    ? k:\n        ? k:\n            ? k: a\n".repeat(n),
    { ok: false, reason: COLLECTION_KEY, line: 1 },
  ],
  "dash-key-staircase-16": [
    (n) => {
      let s = "";
      for (let d = 0; d < 16; d++) {
        s +=
          " ".repeat(d) + (d % 2 === 0 ? "-" : "k:") + (d < 15 ? "\n" : " a\n");
      }
      return s.repeat(n);
    },
    { ok: true },
  ],
  "dash-staircase-8": [
    (n) => {
      let s = "";
      for (let d = 0; d < 8; d++)
        s += " ".repeat(2 * d) + (d < 7 ? "-\n" : "- a\n");
      return s.repeat(n);
    },
    { ok: true },
  ],
  "key-staircase-8": [
    (n) => {
      let s = "";
      for (let i = 0; i < n; i++) {
        s += "k" + String(i) + ":\n";
        for (let d = 1; d < 8; d++)
          s += " ".repeat(2 * d) + (d < 7 ? "k:\n" : "k: a\n");
      }
      return s;
    },
    { ok: true },
  ],
};
const BUILD = `const SHAPES = {${Object.entries(SHAPES)
  .map(([k, [f]]) => `${JSON.stringify(k)}: ${f.toString()}`)
  .join(", ")}};`;

const CHILD = `
const { readFileSync } = await import("node:fs");
const { parseBook } = await import(${JSON.stringify(DIST("core/model/yaml.js"))});
${BUILD}
const { shape, n, file } = JSON.parse(process.argv[1]);
const text = file === undefined ? SHAPES[shape](n) : new TextDecoder().decode(readFileSync(file));
const t0 = performance.now();
const r = parseBook(text);
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ result: r.ok ? { ok: true } : r,
  bytes: Buffer.byteLength(text), maxRssMiB, wallMs }));
`;

/**
 * The counting child: the largest n whose text is at most BYTES_MAX bytes and
 * counts at most PARSE_WORK_MAX, from dist, with no coverage. Bytes are affine
 * in n; the count is affine for large n, so its slope comes from two large
 * sample points (2000 and 4000). The estimate is then moved on the full texts
 * with the monotone count until n fits and n + 1 does not. Each n is built and
 * counted once. It returns n and the bytes and counts of n and n + 1; the
 * count is null when the bytes already decide.
 */
const COUNT_CHILD = `
const { parseWork, PARSE_WORK_MAX } = await import(${JSON.stringify(DIST("core/model/yaml.js"))});
${BUILD}
const BYTES_MAX = ${String(BYTES_MAX)};
const build = SHAPES[JSON.parse(process.argv[1]).shape];
const t0 = performance.now();
const bytes = (n) => Buffer.byteLength(build(n));
const seen = new Map();
const probe = (n) => {
  let p = seen.get(n);
  if (p === undefined) {
    const text = build(n);
    const b = Buffer.byteLength(text);
    p = { bytes: b, work: b <= BYTES_MAX ? parseWork(text) : null };
    seen.set(n, p);
  }
  return p;
};
const fits = (n) => {
  const p = probe(n);
  return p.work !== null && p.work <= PARSE_WORK_MAX;
};
const b1 = bytes(1);
const byBytes = 1 + Math.floor((BYTES_MAX - b1) / (bytes(2) - b1));
const n0 = 2000;
const c0 = parseWork(build(n0), Number.POSITIVE_INFINITY);
const slope = (parseWork(build(2 * n0), Number.POSITIVE_INFINITY) - c0) / n0;
let n = Math.min(byBytes, n0 + Math.floor((PARSE_WORK_MAX - c0) / slope));
while (!fits(n)) n--;
while (fits(n + 1)) n++;
const at = probe(n);
const next = probe(n + 1);
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ n, bytes: at.bytes, work: at.work,
  nextBytes: next.bytes, nextWork: next.work, maxRssMiB, wallMs }));
`;

type Counted = {
  n: number;
  bytes: number;
  work: number | null;
  nextBytes: number;
  nextWork: number | null;
  maxRssMiB: number;
  wallMs: number;
};

/** One counting child (4096 MiB, no coverage, 50 s SIGKILL timer); wall logged. */
function countInChild(shape: string, log: (s: string) => void): Counted {
  const child = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=4096",
      "--input-type=module",
      "-e",
      COUNT_CHILD,
      JSON.stringify({ shape }),
    ],
    {
      encoding: "utf8",
      timeout: COUNT_KILL_MS,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );
  const fault = `counting child, shape ${shape}, node ${process.version} ${process.platform}: status ${String(child.status)}, signal ${String(child.signal)}, stderr ${child.stderr.slice(-2000)}`;
  expect(child.signal, fault).toBeNull();
  expect(child.status, fault).toBe(0);
  const got = JSON.parse(child.stdout) as Counted;
  const line = `CAP-151 counting child, shape ${shape}, n ${String(got.n)}: maxRSS ${String(got.maxRssMiB)} MiB, wall ${String(got.wallMs)} ms`;
  log(line);
  console.log(line);
  return got;
}

function runChild(
  arg: { shape: string; n: number; file?: string },
  bytes: number,
  log: (s: string) => void,
): Result {
  const child = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=1536",
      "--input-type=module",
      "-e",
      CHILD,
      JSON.stringify(arg),
    ],
    {
      encoding: "utf8",
      timeout: KILL_MS,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );
  const where = `shape ${arg.shape}, n ${String(arg.n)}, ${String(bytes)} bytes, node ${process.version} ${process.platform}`;
  // SIGABRT or exit 134 with "heap out of memory" is the stop rule (the
  // Architect); SIGKILL is the 120 s safety kill or the OS.
  const fault = `${where}: status ${String(child.status)}, signal ${String(child.signal)}, stderr ${child.stderr.slice(-2000)}`;
  expect(child.signal, fault).toBeNull();
  expect(child.status, fault).toBe(0);
  const got = JSON.parse(child.stdout) as {
    result: Result;
    bytes: number;
    maxRssMiB: number;
    wallMs: number;
  };
  const line = `CAP-103 calibration ${where}: maxRSS ${String(got.maxRssMiB)} MiB, wall ${String(got.wallMs)} ms`;
  log(line);
  console.log(line);
  expect(got.bytes, fault).toBe(bytes);
  return got.result;
}

describe("criteria 7 and B4: every gf-arch65 shape at the budget completes under 1536 MiB", () => {
  for (const [shape, [, want]] of Object.entries(SHAPES)) {
    it(`${shape}: the full parseBook exits normally with its pinned result`, ({
      annotate,
    }) => {
      const counted = countInChild(shape, (s) => void annotate(s));
      const { n, bytes } = counted;
      expect(bytes).toBeLessThanOrEqual(BYTES_MAX);
      expect(counted.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(
        counted.nextBytes > BYTES_MAX ||
          (counted.nextWork ?? 0) > PARSE_WORK_MAX,
      ).toBe(true);
      expect(runChild({ shape, n }, bytes, (s) => void annotate(s))).toEqual(
        want,
      );
      // timeout: one parse child (KILL_MS) + 60 s for the parent's work
    }, 180_000);
  }
});
