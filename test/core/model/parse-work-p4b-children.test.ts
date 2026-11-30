// CAP-103 criteria 2, 6 and B3: parseBook's outcomes on large texts (ADR-0001
// "YAML parse work (P4)", P4b parts a to f, gf-arch65; NFR-15, NFR-10). Every
// parse of a large text runs from dist in a child under
// --max-old-space-size=1536, one child at a time (Security/NFR C3), with a
// 120 s safety kill, wall recorded, not asserted (gf-arch72: KILL_MS ends a hung
// child; it is not a CPU or wall bound). This is a heavy file (vitest.config.ts
// HEAVY_TEST_FILES). The worker only counts (the Lexer, no CST, no nodes). Each
// child builds its text from the shape source below and reports the byte length
// it built. A child passes only when it exits normally (signal null, status 0)
// with the same byte length and the pinned literal result. maxRSS and wall time
// are logged, never asserted. Each size comes from a count spelled out from the
// ADR-0001 weights at test time, and the exported counter confirms it. Red at
// the branch base: there these texts are under the budget and parsed in full.
// Messages are literals, never the src constants.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Lexer } from "yaml";
import { describe, expect, it } from "vitest";
import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";
import { makeBook } from "../../helpers/book.js";

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;

const P4_REASON = "the file needs more parse work than the limit allows";
const P4_STORED =
  "the stored version needs more parse work than the limit allows";
const HINT_MODIFIED =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const INVALID = "the file is not valid YAML";
/** 120 s safety kill, wall recorded, not asserted (gf-arch72). */
const KILL_MS = 120_000;
const ALIASES = "YAML aliases (*name) are not allowed";

// One-line builders. The children get the same functions as source text.
const SHAPES: Record<string, (n: number) => string> = {
  "alias-flow": (n) => "[" + "*a,".repeat(n) + "]\n",
  "close-80": (n) => ("]".repeat(79) + "\n").repeat(n),
  "close-line": (n) => "]".repeat(n) + "\n",
  "b-flow-in-block": (n) => "- [a]\n".repeat(n),
  "c-blank-block": (n) => "k: |\n" + "\n".repeat(n) + "  x\n",
  "d-long-quote": (n) =>
    'a: "' + "x".repeat(4000000) + '"\nb: [' + "0,".repeat(n) + "]\n",
  "e-key-value-lines": (n) =>
    Array.from({ length: n }, (_, i) => "k" + String(i) + ":\n  v\n").join(""),
};
const BUILD = `const SHAPES = {${Object.entries(SHAPES)
  .map(([k, f]) => `${JSON.stringify(k)}: ${f.toString()}`)
  .join(", ")}};`;

const PARSE_CHILD = `
const { parseBook } = await import(${JSON.stringify(DIST("core/model/yaml.js"))});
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

// Hand-places the text as a stored position version named by its own hash.
const BUILD_CHILD = `
const { mkdirSync, writeFileSync } = await import("node:fs");
const { sha256 } = await import(${JSON.stringify(DIST("core/model/hash.js"))});
${BUILD}
const { root, shape, n } = JSON.parse(process.argv[1]);
const bytes = new TextEncoder().encode(SHAPES[shape](n));
const id = sha256(bytes);
const file = "positions/0001-" + id.slice(7, 23) + ".yaml";
mkdirSync(root + "/positions", { recursive: true });
writeFileSync(root + "/" + file, bytes);
process.stdout.write(JSON.stringify({ id, file, bytes: bytes.length }));
`;

const READ_CHILD = `
const [{ readVersion }, { parseVersion }] = await Promise.all([
  import(${JSON.stringify(DIST("core/book/versions.js"))}),
  import(${JSON.stringify(DIST("core/positions/version.js"))})]);
const { root, id } = JSON.parse(process.argv[1]);
const t0 = performance.now();
const read = readVersion(root, "positions", id, "positions");
const parsed = read.ok ? parseVersion(read.bytes, read.file) : null;
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ read: read.ok ? { ok: true, file: read.file } : read,
  parsed: parsed === null || !parsed.ok ? parsed : { ok: true }, maxRssMiB, wallMs }));
`;

function run(
  script: string,
  arg: unknown,
  heapMiB: number,
  timeout: number,
): { out: Record<string, unknown>; fault: string } {
  const child = spawnSync(
    process.execPath,
    [
      `--max-old-space-size=${String(heapMiB)}`,
      "--input-type=module",
      "-e",
      script,
      JSON.stringify(arg),
    ],
    { encoding: "utf8", timeout, killSignal: "SIGKILL", maxBuffer: 1 << 20 },
  );
  // SIGABRT or exit 134 with "heap out of memory" is a heap abort; SIGKILL is
  // the timer (the 120 s safety kill for a parse child) or the OS.
  const fault = `${JSON.stringify(arg)}, node ${process.version} ${process.platform}: status ${String(child.status)}, signal ${String(child.signal)}, stderr ${child.stderr.slice(-2000)}`;
  expect(child.signal, fault).toBeNull();
  expect(child.status, fault).toBe(0);
  return {
    out: JSON.parse(child.stdout) as Record<string, unknown>,
    fault,
  };
}

/** One parseBook in a 1536 MiB child with the 120 s safety kill. */
function parseInChild(
  shape: string,
  n: number,
  log: (s: string) => void,
): unknown {
  const bytes = Buffer.byteLength((SHAPES[shape] as (n: number) => string)(n));
  const { out, fault } = run(PARSE_CHILD, { shape, n }, 1536, KILL_MS);
  const where = `CAP-103 child ${shape} n ${String(n)} (${String(bytes)} bytes): maxRSS ${String(out.maxRssMiB)} MiB, wall ${String(out.wallMs)} ms`;
  log(where);
  console.log(where);
  expect(out.bytes, fault).toBe(bytes);
  return out.result;
}

describe("criterion 2: a flow list of aliases at the budget", () => {
  it("the smallest n over the budget gives the P4 reason with no line; n - 1 gives the alias reason at line 1", ({
    annotate,
  }) => {
    // \x02 15, [ 55, n x (*a 110 + , 30), ] 6, \n 15, the line's bare 65 (the [)
    const count = (n: number) => 15 + 55 + n * (110 + 30) + 6 + 15 + 65;
    expect([...new Lexer().lex(SHAPES["alias-flow"]?.(2) ?? "")]).toEqual([
      "\x02",
      "[",
      "*a",
      ",",
      "*a",
      ",",
      "]",
      "\n",
    ]);
    const n = Math.floor((PARSE_WORK_MAX - count(0)) / 140) + 1;
    expect(count(n)).toBeGreaterThan(PARSE_WORK_MAX);
    expect(count(n - 1)).toBeLessThanOrEqual(PARSE_WORK_MAX);
    const log = (s: string) => void annotate(s);
    expect(parseInChild("alias-flow", n, log)).toStrictEqual({
      ok: false,
      reason: P4_REASON,
    });
    expect(parseInChild("alias-flow", n - 1, log)).toStrictEqual({
      ok: false,
      reason: ALIASES,
      line: 1,
    });
    const build = SHAPES["alias-flow"] as (n: number) => string;
    expect(parseWork(build(n), Number.POSITIVE_INFINITY)).toBe(count(n));
    expect(parseWork(build(n - 1), Number.POSITIVE_INFINITY)).toBe(
      count(n - 1),
    );
    // timeout: two parse children (2 x KILL_MS) + 60 s
  }, 300_000);
});

describe("criterion 6: the 1 MiB stray ] inputs are refused, never aborted (Security/NFR C3)", () => {
  const cases: [string, number, number][] = [
    // 80-column lines at the largest n of at most 1048576 bytes
    ["close-80", Math.floor(1048576 / 80), 1048560],
    // one line of ] at 1048576 bytes
    ["close-line", 1048575, 1048576],
    // one line of ] at 65536 bytes, the worst measured 64 KiB error shape
    ["close-line", 65535, 65536],
  ];
  for (const [shape, n, bytes] of cases) {
    it(`${shape} at ${String(bytes)} bytes: not valid YAML at line 1`, ({
      annotate,
    }) => {
      const build = SHAPES[shape] as (n: number) => string;
      expect(Buffer.byteLength(build(n))).toBe(bytes);
      expect(parseWork(build(n))).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(parseInChild(shape, n, (s) => void annotate(s))).toStrictEqual({
        ok: false,
        reason: INVALID,
        line: 1,
      });
      // timeout: one parse child (KILL_MS) + 60 s
    }, 180_000);
  }
});

interface Class {
  name: string;
  shape: string;
  /** The tokens of build(2), pinned on yaml 2.9.1. */
  tokens: string[];
  /** The count spelled out from the ADR-0001 weights. */
  count: (n: number) => number;
  /** The count per item, so the smallest n over the budget is solved. */
  per: number;
}

const CLASSES: Class[] = [
  {
    name: "(b) a list of - [a] items",
    shape: "b-flow-in-block",
    tokens: [
      "\x02",
      "-",
      " ",
      "[",
      "\x1f",
      "a",
      "]",
      "\n",
      "-",
      " ",
      "[",
      "\x1f",
      "a",
      "]",
      "\n",
    ],
    // \x02 15; per item: - 65, ws 15, [ 55, a 90, ] 6, \n 15 (a dash line: no bare)
    count: (n) => 15 + n * (65 + 15 + 55 + 90 + 6 + 15),
    per: 65 + 15 + 55 + 90 + 6 + 15,
  },
  {
    name: "(c) a block scalar of blank lines",
    shape: "c-blank-block",
    tokens: ["\x02", "\x1f", "k", ":", " ", "|", "\n", "\x1f", "\n\n  x\n"],
    // \x02 15, k 12, : 90, ws 15, | 15, \n 15 (a colon line: no bare), the body
    // marker 12 (not a node), its n + 1 line breaks 22 each
    count: (n) => 15 + 12 + 90 + 15 + 15 + 15 + 12 + 22 * (n + 1),
    per: 22,
  },
  {
    name: "(d) a long double-quoted value beside a flow list",
    shape: "d-long-quote",
    tokens: [
      "\x02",
      "\x1f",
      "a",
      ":",
      " ",
      '"' + "x".repeat(4000000) + '"',
      "\n",
      "\x1f",
      "b",
      ":",
      " ",
      "[",
      "\x1f",
      "0",
      ",",
      "\x1f",
      "0",
      ",",
      "]",
      "\n",
    ],
    // \x02 15, a 12, : 90, ws 15, the quoted token 12 + 4 x (4000002 - 128),
    // \n 15, b 12, : 90, ws 15, [ 55, n x (0 90 + , 30), ] 6, \n 15 (colon lines)
    count: (n) =>
      15 +
      12 +
      90 +
      15 +
      (12 + 4 * (4000002 - 128)) +
      15 +
      12 +
      90 +
      15 +
      55 +
      n * (90 + 30) +
      6 +
      15,
    per: 90 + 30,
  },
  {
    name: "(e) a map whose values sit on the line after their key",
    shape: "e-key-value-lines",
    tokens: [
      "\x02",
      "\x1f",
      "k0",
      ":",
      "\n",
      "  ",
      "\x1f",
      "v",
      "\n",
      "\x1f",
      "k1",
      ":",
      "\n",
      "  ",
      "\x1f",
      "v",
      "\n",
    ],
    // \x02 15; per item: key 12, : 90, \n 15, ws 15, v 12, \n 15, then the
    // value line's bare 65 (no -, ? or : on it)
    count: (n) => 15 + n * (12 + 90 + 15 + 15 + 12 + 15 + 65),
    per: 12 + 90 + 15 + 15 + 12 + 15 + 65,
  },
];

describe("B3: what b to e newly refuse, at the smallest size over the budget", () => {
  for (const c of CLASSES) {
    it(`${c.name}: parseBook gives the P4 reason with no line; the stored version gives one FILE_MODIFIED`, ({
      annotate,
    }) => {
      const build = SHAPES[c.shape] as (n: number) => string;
      expect([...new Lexer().lex(build(2))]).toEqual(c.tokens);
      expect(c.count(2) - c.count(1)).toBe(c.per);
      const n = Math.floor((PARSE_WORK_MAX - c.count(0)) / c.per) + 1;
      expect(c.count(n)).toBeGreaterThan(PARSE_WORK_MAX);
      expect(c.count(n - 1)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      const log = (s: string) => void annotate(s);

      const r = parseInChild(c.shape, n, log);
      expect(r).toStrictEqual({ ok: false, reason: P4_REASON });

      const root = makeBook();
      const built = run(BUILD_CHILD, { root, shape: c.shape, n }, 4096, 60_000)
        .out as { id: string; file: string; bytes: number };
      expect(built.bytes).toBeLessThanOrEqual(16777216);
      const { out, fault } = run(
        READ_CHILD,
        { root, id: built.id },
        1536,
        KILL_MS,
      );
      const where = `CAP-103 read child ${c.shape} n ${String(n)} (${String(built.bytes)} bytes): maxRSS ${String(out.maxRssMiB)} MiB, wall ${String(out.wallMs)} ms`;
      log(where);
      console.log(where);
      expect(out.read, fault).toStrictEqual({ ok: true, file: built.file });
      expect(out.parsed, fault).toStrictEqual({
        ok: false,
        error: {
          code: "FILE_MODIFIED",
          message: P4_STORED,
          file: built.file,
          hint: HINT_MODIFIED,
        },
      });

      expect(parseWork(build(n), Number.POSITIVE_INFINITY)).toBe(c.count(n));
      expect(parseWork(build(n - 1), Number.POSITIVE_INFINITY)).toBe(
        c.count(n - 1),
      );
      // timeout: a parse child and a read child (2 x KILL_MS), the 60 s
      // builder child, + 60 s
    }, 360_000);
  }
});
