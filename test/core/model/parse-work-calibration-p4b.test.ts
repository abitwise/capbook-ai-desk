// CAP-103 criteria 7 and B4: the P4b calibration guard (ADR-0001 "YAML parse
// work (P4)", P4b "Measured at the budget", gf-arch65; NFR-15). Not a red test;
// CAP-094's calibration file stays as it is. For each shape below (CAP-094 QE's
// 9, the first 19 of gf-arch65's 26 with ">" as its own shape, up to
// "doc-starts", and the writer's cash builder; CAP-119 moved gf-arch65's last 7
// and the shapes after them to parse-work-calibration-p4b-2.test.ts) a plain
// child (no coverage, 4096 MiB, a 50 s SIGKILL timer, wall logged, not
// asserted) solves from dist, with the exported counter, the largest n whose
// text counts at most PARSE_WORK_MAX, or the largest n of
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
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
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
const INVALID = "the file is not valid YAML";
const ALIASES = "YAML aliases (*name) are not allowed";
const TAGS = "explicit YAML tags are not allowed";
const MULTIPLE = "the file holds more than one YAML document";
const DUPLICATE = "a key appears twice in one map";

type Result = { ok: true } | { ok: false; reason: string; line?: number };

// One-line builders. The child gets the same functions as source text, and
// checks it built the same byte length. Each shape's result at its n is pinned.
const SHAPES: Record<string, [(n: number) => string, Result]> = {
  // CAP-094 QE
  "blank-block": [(n) => "k: |\n" + "\n".repeat(n) + "  x\n", { ok: true }],
  "alias-flow": [
    (n) => "[" + "*a,".repeat(n) + "]\n",
    { ok: false, reason: ALIASES, line: 1 },
  ],
  "dq-short-lines": [
    (n) => 'k: "' + "x\n".repeat(n) + '"\n',
    { ok: false, reason: INVALID, line: 1 },
  ],
  "close-80": [
    (n) => ("]".repeat(79) + "\n").repeat(n),
    { ok: false, reason: INVALID, line: 1 },
  ],
  "close-line": [
    (n) => "]".repeat(n) + "\n",
    { ok: false, reason: INVALID, line: 1 },
  ],
  "tag-flow": [
    (n) => "[" + "!a a,".repeat(n) + "]\n",
    { ok: false, reason: TAGS, line: 1 },
  ],
  "tag-block": [
    (n) => "- !a a\n".repeat(n),
    { ok: false, reason: TAGS, line: 1 },
  ],
  "flow-in-block": [(n) => "- [a]\n".repeat(n), { ok: true }],
  "flow-error-lines": [
    (n) => "- [a\n".repeat(n),
    { ok: false, reason: INVALID, line: 2 },
  ],
  // gf-arch65
  "x-lines": [
    (n) => "k: v\n" + "x\n".repeat(n),
    { ok: false, reason: INVALID, line: 2 },
  ],
  "dq-lines": [
    (n) => "k: v\n" + '"x"\n'.repeat(n),
    { ok: false, reason: INVALID, line: 2 },
  ],
  "flow-lines": [
    (n) => "k: v\n" + "[]\n".repeat(n),
    { ok: false, reason: INVALID, line: 2 },
  ],
  "alias-block": [
    (n) => "- *a\n".repeat(n),
    { ok: false, reason: ALIASES, line: 1 },
  ],
  "alias-lines": [
    (n) => "k: v\n" + "*a\n".repeat(n),
    { ok: false, reason: INVALID, line: 2 },
  ],
  "anchor-flow": [(n) => "[" + "&a a,".repeat(n) + "]\n", { ok: true }],
  "anchor-block": [(n) => "- &a a\n".repeat(n), { ok: true }],
  "anchors-line": [
    (n) => "&a ".repeat(n) + "x\n",
    { ok: false, reason: INVALID, line: 1 },
  ],
  "blank-indented-block": [
    (n) => "k: |\n" + "  \n".repeat(n) + "  x\n",
    { ok: true },
  ],
  "literal-short": [(n) => "k: |\n" + "  x\n".repeat(n), { ok: true }],
  "folded-short": [(n) => "k: >\n" + "  x\n".repeat(n), { ok: true }],
  "plain-blank": [(n) => "k: a\n" + "\n".repeat(n) + "  a\n", { ok: true }],
  "nested-flow-closed": [
    (n) => "[".repeat(n) + "]".repeat(n) + "\n",
    { ok: false, reason: INVALID, line: 1 },
  ],
  "empty-flows": [(n) => "[" + "[],".repeat(n) + "]\n", { ok: true }],
  "dash-lines": [(n) => "-\n".repeat(n), { ok: true }],
  "qmark-lines": [
    (n) => "?\n".repeat(n),
    { ok: false, reason: DUPLICATE, line: 2 },
  ],
  "compact-maps": [
    (n) => "a: b: c\n".repeat(n),
    { ok: false, reason: INVALID, line: 1 },
  ],
  "bad-indent": [
    (n) => "a:\n" + "  b: 1\n c: 2\n".repeat(n),
    { ok: false, reason: INVALID, line: 3 },
  ],
  "doc-starts": [
    (n) => "---\n".repeat(n),
    { ok: false, reason: MULTIPLE, line: 2 },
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

// CAP-094 criterion 4's cash builder, copied (parse-work-write.test.ts stays
// unedited): it solves the rows with the exported counter and writes the
// version's bytes to a file.
const WRITER = `
const { writeFileSync } = await import("node:fs");
const [{ serializeVersion, buildScoped }, { parseWork, PARSE_WORK_MAX }] = await Promise.all([
  import(${JSON.stringify(DIST("core/positions/version.js"))}),
  import(${JSON.stringify(DIST("core/model/yaml.js"))})]);
const { mark, file } = JSON.parse(process.argv[1]);
const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CURRENCIES = [];
for (const a of L) for (const b of L) for (const c of L) CURRENCIES.push(a + b + c);
const FILE = "sha256:" + "1".repeat(64);
const changeOf = (account, n, source) => ({ account, asOf: "2026-11-03", positions: [],
  cash: Array.from({ length: n }, (_, i) => ({ account, currency: CURRENCIES[i], amount: "1" })),
  origin: { kind: "import", account, file: FILE, format: "csv", source } });
const accounts = [..."abcdefghijklmn"];
const cash = [];
for (const a of accounts) for (const c of CURRENCIES) cash.push({ account: a, currency: c, amount: "1" });
const head = { schema: 1, parent: null, as_of: "2026-11-02",
  origin: { kind: "import", account: "a", file: FILE, format: "csv", source: "x" },
  accounts: accounts.map((a) => ({ account: a, as_of: "2026-11-02" })), positions: [], cash };
const h = serializeVersion(head);
const bytesOf = (n) => {
  const b = buildScoped(head, h.id, changeOf(mark, n, "x"));
  if (b.kind !== "version") throw new Error("builder: not a version");
  return serializeVersion(b.version).bytes;
};
const seen = new Map();
const count = (n) => {
  let c = seen.get(n);
  if (c === undefined) {
    c = parseWork(new TextDecoder().decode(bytesOf(n)), Number.POSITIVE_INFINITY);
    seen.set(n, c);
  }
  return c;
};
const c1 = count(1);
const per = count(2) - c1;
let k = 1 + Math.floor((PARSE_WORK_MAX - c1) / per);
while (count(k) > PARSE_WORK_MAX) k--;
while (count(k + 1) <= PARSE_WORK_MAX) k++;
const out = bytesOf(k);
writeFileSync(file, out);
process.stdout.write(JSON.stringify({ rows: cash.length + k, bytes: out.length, count: count(k), next: count(k + 1) }));
`;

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

  it("the writer's cash builder at the budget: the full parseBook accepts it", ({
    annotate,
  }) => {
    // CAP-094 criterion 4's builder, copied (parse-work-write.test.ts stays
    // unedited); it solves the rows with the exported counter and writes the
    // version's bytes to a file, in a 4096 MiB child.
    const dir = mkdtempSync(path.join(tmpdir(), "capdesk-cal-"));
    try {
      const file = path.join(dir, "version.yaml");
      const built = JSON.parse(
        execFileSync(
          process.execPath,
          [
            "--max-old-space-size=4096",
            "--input-type=module",
            "-e",
            WRITER,
            JSON.stringify({ mark: "ZZMARK", file }),
          ],
          {
            encoding: "utf8",
            timeout: 240_000,
            killSignal: "SIGKILL",
            maxBuffer: 1 << 20,
          },
        ),
      ) as { rows: number; bytes: number; count: number; next: number };
      void annotate(JSON.stringify(built));
      expect(built.rows).toBe(258835);
      expect(built.count).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(built.next).toBeGreaterThan(PARSE_WORK_MAX);
      expect(
        runChild(
          { shape: "writer-cash", n: built.rows, file },
          built.bytes,
          (s) => void annotate(s),
        ),
      ).toEqual({ ok: true });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    // timeout: the 240 s builder child + one parse child (KILL_MS) + 60 s
  }, 420_000);
});
