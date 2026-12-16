// CAP-094 criterion 2: the P4 calibration guard (ADR-0001 "YAML parse work
// (P4)"). Not a red test. For each of the 4 tightest shapes a plain child (no
// coverage, 4096 MiB, a 50 s SIGKILL timer, wall logged, not asserted) solves
// from dist, with the exported counter, the largest n whose text counts at most
// PARSE_WORK_MAX (n + 1 is over), and the parent asserts the boundary on the
// counts it returns; no size is hard-coded. A child under
// --max-old-space-size=1536 then runs the full parseBook from dist (every pass:
// step 1 and the R2, tag, surrogate, alias, K1 and K2 passes, then toJS) and
// must exit normally with ok: true. maxRSS and wall time are recorded, never
// asserted. Never skipped: it runs on every CI leg, and a yaml or Node upgrade
// re-runs it. A heap abort on any leg stops the ticket for the Architect; no
// weight, budget or test is loosened.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { PARSE_WORK_MAX } from "../../../src/core/model/yaml.js";

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;

// One-line builders. The child gets the same functions as source text, and
// checks it built the same byte length.
const SHAPES: Record<string, (n: number) => string> = {
  "[[:],...]": (n) => `[${Array<string>(n).fill("[:]").join(",")}]\n`,
  '[[""],...]': (n) => `[${Array<string>(n).fill('[""]').join(",")}]\n`,
  '- ? ""': (n) => '- ? ""\n'.repeat(n),
  "- - -": (n) => "- - -\n".repeat(n),
};
const BUILD = `const SHAPES = {${Object.entries(SHAPES)
  .map(([k, f]) => `${JSON.stringify(k)}: ${f.toString()}`)
  .join(", ")}};`;

const CHILD = `
const { parseBook } = await import(${JSON.stringify(DIST("core/model/yaml.js"))});
${BUILD}
const { shape, n } = JSON.parse(process.argv[1]);
const text = SHAPES[shape](n);
const t0 = performance.now();
const r = parseBook(text);
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ ok: r.ok, reason: r.ok ? null : r.reason,
  bytes: Buffer.byteLength(text), maxRssMiB, wallMs }));
`;

/**
 * The counting child, plain (4096 MiB, no coverage, 50 s SIGKILL timer): the
 * largest n with parseWork(build(n)) <= PARSE_WORK_MAX; the count is linear in
 * n. Each n is counted once.
 */
const COUNT_CHILD = `
const { parseWork, PARSE_WORK_MAX } = await import(${JSON.stringify(DIST("core/model/yaml.js"))});
${BUILD}
const build = SHAPES[JSON.parse(process.argv[1]).shape];
const t0 = performance.now();
const seen = new Map();
const all = (n) => {
  let c = seen.get(n);
  if (c === undefined) {
    c = parseWork(build(n), Number.POSITIVE_INFINITY);
    seen.set(n, c);
  }
  return c;
};
const c1 = all(1);
const per = all(2) - c1;
let n = 1 + Math.floor((PARSE_WORK_MAX - c1) / per);
while (all(n) > PARSE_WORK_MAX) n--;
while (all(n + 1) <= PARSE_WORK_MAX) n++;
const wallMs = Math.round(performance.now() - t0);
const maxRssMiB = Math.round(process.resourceUsage().maxRSS / 1024);
process.stdout.write(JSON.stringify({ n, bytes: Buffer.byteLength(build(n)),
  work: all(n), nextWork: all(n + 1), maxRssMiB, wallMs }));
`;

describe("criterion 2: the 4 tightest shapes at the budget parse under 1536 MiB", () => {
  for (const shape of Object.keys(SHAPES)) {
    it(`${shape}: the full parseBook completes with ok: true in a child`, ({
      annotate,
    }) => {
      const counter = spawnSync(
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
          timeout: 50_000,
          killSignal: "SIGKILL",
          maxBuffer: 1 << 20,
        },
      );
      const countFault = `counting child, shape ${shape}: status ${String(counter.status)}, signal ${String(counter.signal)}, stderr ${counter.stderr.slice(-2000)}`;
      expect(counter.signal, countFault).toBeNull();
      expect(counter.status, countFault).toBe(0);
      const counted = JSON.parse(counter.stdout) as {
        n: number;
        bytes: number;
        work: number;
        nextWork: number;
        maxRssMiB: number;
        wallMs: number;
      };
      const countLine = `CAP-151 counting child, shape ${shape}, n ${String(counted.n)}: maxRSS ${String(counted.maxRssMiB)} MiB, wall ${String(counted.wallMs)} ms`;
      void annotate(countLine);
      console.log(countLine);
      const { n, bytes } = counted;
      expect(counted.work).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(counted.nextWork).toBeGreaterThan(PARSE_WORK_MAX);

      const child = spawnSync(
        process.execPath,
        [
          "--max-old-space-size=1536",
          "--input-type=module",
          "-e",
          CHILD,
          JSON.stringify({ shape, n }),
        ],
        {
          encoding: "utf8",
          timeout: 120_000,
          killSignal: "SIGKILL",
          maxBuffer: 1 << 20,
        },
      );
      const where = `shape ${shape}, n ${String(n)}, ${String(bytes)} bytes, node ${process.version} ${process.platform}`;
      // SIGABRT or exit 134 with "heap out of memory" is the stop rule (the
      // Architect); SIGKILL is the 120 s timer or the OS, a runner fault.
      const fault = `${where}: status ${String(child.status)}, signal ${String(child.signal)}, stderr ${child.stderr.slice(-2000)}`;
      expect(child.signal, fault).toBeNull();
      expect(child.status, fault).toBe(0);
      const got = JSON.parse(child.stdout) as {
        ok: boolean;
        reason: string | null;
        bytes: number;
        maxRssMiB: number;
        wallMs: number;
      };
      void annotate(
        `${where}: maxRSS ${String(got.maxRssMiB)} MiB, parse wall ${String(got.wallMs)} ms (heap limit 1536 MiB)`,
      );
      console.log(
        `CAP-094 calibration ${where}: maxRSS ${String(got.maxRssMiB)} MiB, wall ${String(got.wallMs)} ms`,
      );
      expect(got.bytes).toBe(bytes);
      expect(got, fault).toMatchObject({ ok: true, reason: null });
    }, 180_000);
  }
});
