// CAP-103 QE: more 1 MiB evidence for criterion 6 (Security/NFR C3; ADR-0001
// "YAML parse work (P4)" part f, gf-arch65; NFR-15). CAP-010 QE (note
// 9174293d) measured a one-line flow list of tags that is quadratic on the
// CAP-094 path: 512 KiB 9.0 s, 1 MiB killed at 10 s (QE re-measured 26.3 s
// and 601 MiB at 1048573 bytes on 8333e22). Through part f it is one warning,
// then the tag pass refuses it. The densest 1 MiB text, one line of [ (the
// 1126.4-unit shape), is refused too. Each parse runs from dist in a child
// under --max-old-space-size=1536, one child at a time, with a 120 s safety
// kill, wall recorded, not asserted (gf-arch72). This is a heavy file
// (vitest.config.ts HEAVY_TEST_FILES). A child passes only when it exits
// normally (signal null, status 0) with the same byte length and the pinned
// literal result. Messages are literals, never the src constants.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";

const DIST = pathToFileURL(
  path.resolve(import.meta.dirname, "../../../dist/core/model/yaml.js"),
).href;

/** 120 s safety kill, wall recorded, not asserted (gf-arch72). */
const KILL_MS = 120_000;
const TAGS = "explicit YAML tags are not allowed";
const INVALID = "the file is not valid YAML";
const MIB = 1048576;

// One-line builders. The child gets the same functions as source text.
const SHAPES: Record<string, (n: number) => string> = {
  "tag-flow": (n) => "[" + "!a a,".repeat(n) + "]\n",
  "open-line": (n) => "[".repeat(n) + "\n",
};
const BUILD = `const SHAPES = {${Object.entries(SHAPES)
  .map(([k, f]) => `${JSON.stringify(k)}: ${f.toString()}`)
  .join(", ")}};`;

const PARSE_CHILD = `
const { parseBook } = await import(${JSON.stringify(DIST)});
${BUILD}
const { shape, n } = JSON.parse(process.argv[1]);
const text = SHAPES[shape](n);
const t0 = performance.now();
const r = parseBook(text);
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ result: r.ok ? { ok: true } : r,
  bytes: Buffer.byteLength(text), maxRssMiB, wallMs }));
`;

/** One parseBook in a 1536 MiB child with the 120 s safety kill. */
function parseInChild(
  shape: string,
  n: number,
  log: (s: string) => void,
): unknown {
  const bytes = Buffer.byteLength((SHAPES[shape] as (n: number) => string)(n));
  const child = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=1536",
      "--input-type=module",
      "-e",
      PARSE_CHILD,
      JSON.stringify({ shape, n }),
    ],
    {
      encoding: "utf8",
      timeout: KILL_MS,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );
  // SIGABRT or exit 134 with "heap out of memory" is a heap abort; SIGKILL is
  // the 120 s safety kill or the OS.
  const fault = `${shape} n ${String(n)}, node ${process.version} ${process.platform}: status ${String(child.status)}, signal ${String(child.signal)}, stderr ${child.stderr.slice(-2000)}`;
  expect(child.signal, fault).toBeNull();
  expect(child.status, fault).toBe(0);
  const out = JSON.parse(child.stdout) as Record<string, unknown>;
  const where = `CAP-103 QE child ${shape} n ${String(n)} (${String(bytes)} bytes): maxRSS ${String(out.maxRssMiB)} MiB, wall ${String(out.wallMs)} ms`;
  log(where);
  console.log(where);
  expect(out.bytes, fault).toBe(bytes);
  return out.result;
}

describe("criterion 6, QE: more 1 MiB inputs are refused, never aborted (Security/NFR C3)", () => {
  it("a one-line flow list of tags at the largest n of at most 1 MiB: explicit tags refused at line 1", ({
    annotate,
  }) => {
    // 1 + 5n + 2 bytes: n = (1048576 - 3) / 5, rounded down
    const n = Math.floor((MIB - 3) / 5);
    const build = SHAPES["tag-flow"] as (n: number) => string;
    expect(Buffer.byteLength(build(n))).toBe(1048573);
    expect(Buffer.byteLength(build(n + 1))).toBeGreaterThan(MIB);
    // Far under the budget: no 1 MiB input can reach it (ADR-0001 P4b).
    expect(parseWork(build(n))).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(parseInChild("tag-flow", n, (s) => void annotate(s))).toStrictEqual({
      ok: false,
      reason: TAGS,
      line: 1,
    });
    // timeout: one parse child (KILL_MS) + 60 s
  }, 180_000);

  it("one line of [ at 1048576 bytes, the densest 1 MiB text: not valid YAML at line 1", ({
    annotate,
  }) => {
    const n = MIB - 1;
    const build = SHAPES["open-line"] as (n: number) => string;
    expect(Buffer.byteLength(build(n))).toBe(MIB);
    expect(parseWork(build(n))).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(parseInChild("open-line", n, (s) => void annotate(s))).toStrictEqual(
      { ok: false, reason: INVALID, line: 1 },
    );
    // timeout: one parse child (KILL_MS) + 60 s
  }, 180_000);
});

// CAP-103 QE re-check (cap-103-qe2), ADR-0001 "YAML parse work (P4)" part g
// (gf-arch73, owner-approved): collections nested in flow collections, in
// forms the gf-arch73 list and the calibration file do not hold: anchors on
// every level of a 32-level nest (in block items and in a flow list), empty
// implicit pairs 8 levels down, a multi-line CRLF flow list of 8-level nests,
// a flow map of 8-level flow lists (distinct keys), and flow maps holding flow
// lists inside block items. Each at the largest n within PARSE_WORK_MAX (n + 1
// is over), the full parseBook in a 1536 MiB child, one child at a time, with
// the 120 s safety kill. QE measured each at ec8124b, maxRSS 1281 to 1513 MiB
// (note cap-103 qe-e2e, cap-103-qe2). Without part g the 8-level nests are
// the G1-QE class. Results are literals.
const G_SHAPES: Record<string, (n: number) => string> = {
  "anchor-nest-32-items": (n) =>
    "- ".concat("&a [".repeat(32), "a", "]".repeat(32), "\n").repeat(n),
  "anchor-nest-32-flow-list": (n) =>
    "[" + "&a [".repeat(32).concat("a", "]".repeat(32), ",").repeat(n) + "]\n",
  "empty-pair-nest-8-items": (n) => "- [[[[[[[[:]]]]]]]]\n".repeat(n),
  "nest-8-flow-list-crlf-lines": (n) =>
    "[\r\n" + "[[[[[[[[a]]]]]]]],\r\n".repeat(n) + "]\r\n",
  "flow-map-of-nest-8": (n) =>
    "{" +
    Array.from(
      { length: n },
      (_, i) => "k" + String(i) + ": [[[[[[[[a]]]]]]]]",
    ).join(", ") +
    "}\n",
  "flow-map-list-in-flow-list-items": (n) => "- [{a: [a]}]\n".repeat(n),
};
const G_CHILD = `
const { parseBook } = await import(${JSON.stringify(DIST)});
const SHAPES = {${Object.entries(G_SHAPES)
  .map(([k, f]) => `${JSON.stringify(k)}: ${f.toString()}`)
  .join(", ")}};
const { shape, n } = JSON.parse(process.argv[1]);
const text = SHAPES[shape](n);
const t0 = performance.now();
const r = parseBook(text);
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ result: r.ok ? { ok: true } : r,
  bytes: Buffer.byteLength(text), maxRssMiB, wallMs }));
`;

/** The largest n whose text counts at most PARSE_WORK_MAX (all under 16 MiB). */
function gSolve(build: (n: number) => string): number {
  const fits = (n: number) => parseWork(build(n)) <= PARSE_WORK_MAX;
  const n0 = 2000;
  const c0 = parseWork(build(n0), Number.POSITIVE_INFINITY);
  const slope = (parseWork(build(2 * n0), Number.POSITIVE_INFINITY) - c0) / n0;
  let n = n0 + Math.floor((PARSE_WORK_MAX - c0) / slope);
  while (!fits(n)) n--;
  while (fits(n + 1)) n++;
  return n;
}

describe("part g, QE: flow nests the gf-arch73 list does not hold complete at the budget under 1536 MiB", () => {
  for (const shape of Object.keys(G_SHAPES)) {
    it(`${shape}: the full parseBook exits normally and accepts it`, ({
      annotate,
    }) => {
      const build = G_SHAPES[shape] as (n: number) => string;
      const n = gSolve(build);
      const bytes = Buffer.byteLength(build(n));
      expect(bytes).toBeLessThanOrEqual(16777216);
      expect(parseWork(build(n))).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(parseWork(build(n + 1))).toBeGreaterThan(PARSE_WORK_MAX);
      const child = spawnSync(
        process.execPath,
        [
          "--max-old-space-size=1536",
          "--input-type=module",
          "-e",
          G_CHILD,
          JSON.stringify({ shape, n }),
        ],
        {
          encoding: "utf8",
          timeout: KILL_MS,
          killSignal: "SIGKILL",
          maxBuffer: 1 << 20,
        },
      );
      const fault = `${shape} n ${String(n)}, node ${process.version} ${process.platform}: status ${String(child.status)}, signal ${String(child.signal)}, stderr ${child.stderr.slice(-2000)}`;
      expect(child.signal, fault).toBeNull();
      expect(child.status, fault).toBe(0);
      const out = JSON.parse(child.stdout) as Record<string, unknown>;
      const where = `CAP-103 QE part g child ${shape} n ${String(n)} (${String(bytes)} bytes): maxRSS ${String(out.maxRssMiB)} MiB, wall ${String(out.wallMs)} ms`;
      void annotate(where);
      console.log(where);
      expect(out.bytes, fault).toBe(bytes);
      expect(out.result, fault).toStrictEqual({ ok: true });
      // timeout: one parse child (KILL_MS) + 60 s
    }, 180_000);
  }
});
