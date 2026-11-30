// CAP-094 criterion 2: the P4 calibration guard (ADR-0001 "YAML parse work
// (P4)"). Not a red test. For each of the 4 tightest shapes the parent solves
// the largest n whose text counts at most PARSE_WORK_MAX (n + 1 is over), with
// the exported counter; no size is hard-coded. A child under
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
import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";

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

/** The largest n with parseWork(build(n)) <= PARSE_WORK_MAX; the count is linear in n. */
function solve(build: (n: number) => string): number {
  const all = (n: number) => parseWork(build(n), Number.POSITIVE_INFINITY);
  const c1 = all(1);
  const per = all(2) - c1;
  let n = 1 + Math.floor((PARSE_WORK_MAX - c1) / per);
  while (all(n) > PARSE_WORK_MAX) n--;
  while (all(n + 1) <= PARSE_WORK_MAX) n++;
  return n;
}

describe("criterion 2: the 4 tightest shapes at the budget parse under 1536 MiB", () => {
  for (const shape of Object.keys(SHAPES)) {
    it(`${shape}: the full parseBook completes with ok: true in a child`, ({
      annotate,
    }) => {
      const build = SHAPES[shape] as (n: number) => string;
      const n = solve(build);
      const text = build(n);
      const bytes = Buffer.byteLength(text);
      expect(parseWork(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(parseWork(build(n + 1))).toBeGreaterThan(PARSE_WORK_MAX);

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
