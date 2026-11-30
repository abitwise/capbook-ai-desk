// CAP-010 criterion 26 (NFR-15 as restated, gf-arch44, P3; the master re-based
// to the P4 limit, gf-plan61, gf-arch57 (d)): each policy command runs in a child
// process under `node --max-old-space-size=1536` with every book file it parses
// at the largest size the core writes, in the densest shape it writes: a
// self-named policy head of 6000000 to 6291456 bytes holding the most sleeves
// with 5-character ids, built with the core serializer; an instruments.yaml in
// the JSON-flow row shape with the most rows whose P4 count is at most
// PARSE_WORK_MAX (computed with CAP-094's exported counter); state.yaml and
// config.yaml at 65536 bytes. The child's exit is asserted; maxRSS and wall time
// are recorded, never asserted. Each child has a SIGKILL timer and the test a
// declared timeout. A guard, not a red test. Fixtures are built at test time.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  PARSE_WORK_MAX,
  parseWork,
  stringifyBook,
} from "../../src/core/model/yaml.js";
import { policyVersion, type Policy } from "../../src/core/policy/schema.js";
import { makeBook, NOW, tempDir } from "../helpers/book.js";
import {
  basePolicy,
  instrumentsOf,
  mostEntriesWithin,
  policyOfSleeves,
} from "../helpers/policy.js";

const MAIN = fileURLToPath(new URL("../../dist/cli/main.js", import.meta.url));
const BOOK_FILE_MAX_BYTES = 65536;
/** The largest version the core writes from a 1 MiB input (criterion 24, ADR-0006). */
const HEAD_MAX_BYTES = 6291456;
/** The child's SIGKILL timer. Idle runs take 4 to 7 s; the timer allows for load. */
const KILL_MS = 120_000;

const versionOf = (n: number) =>
  policyVersion(policyOfSleeves(n) as unknown as Policy);

/** The most sleeves whose version is at most HEAD_MAX_BYTES. */
function largestVersion() {
  const one = versionOf(1).bytes.length;
  const per = versionOf(2).bytes.length - one;
  const n = 1 + Math.floor((HEAD_MAX_BYTES - one) / per);
  return { ...versionOf(n), n };
}

/** Pads a small YAML file to exactly `size` bytes with one trailing comment line. */
function padded(text: string, size: number): string {
  return `${text}#${"x".repeat(size - text.length - 2)}\n`;
}

const count = (text: string) => parseWork(text, Number.MAX_SAFE_INTEGER);

/** The JSON-flow master with the most rows whose P4 count is at most PARSE_WORK_MAX. */
function instrumentsNearBound() {
  const n = mostEntriesWithin(instrumentsOf, count, PARSE_WORK_MAX);
  return { text: instrumentsOf(n), n };
}

/** Runs run(argv) from dist in a child under the 1536 MiB heap limit, SIGKILL at KILL_MS. */
function child(argv: string[], cwd: string) {
  const script = `
    const { run } = await import(${JSON.stringify(MAIN)});
    const t0 = Date.now();
    const r = await run(${JSON.stringify(argv)}, { now: new Date(${JSON.stringify(NOW)}), env: {}, cwd: ${JSON.stringify(cwd)}, host: "h", pid: process.pid });
    process.stdout.write(JSON.stringify({ code: r.code, ms: Date.now() - t0, maxRSS: process.resourceUsage().maxRSS }));
  `;
  const t0 = Date.now();
  const out = spawnSync(
    process.execPath,
    ["--max-old-space-size=1536", "--input-type=module", "-e", script],
    {
      encoding: "utf8",
      maxBuffer: 1 << 20,
      timeout: KILL_MS,
      killSignal: "SIGKILL",
    },
  );
  return {
    status: out.status,
    signal: out.signal,
    stdout: out.stdout,
    wallMs: Date.now() - t0,
  };
}

/** Records the run (never asserted) and returns the command's exit code, or undefined. */
function record(
  name: string,
  r: ReturnType<typeof child>,
  annotate: (m: string) => unknown,
): number | undefined {
  const got =
    r.status === 0
      ? (JSON.parse(r.stdout) as { code: number; ms: number; maxRSS: number })
      : undefined;
  const line =
    got === undefined
      ? `${name}: no result: child exit ${String(r.status)}, signal ${String(r.signal)}, ${r.wallMs} ms`
      : `${name}: exit ${got.code}, ${got.ms} ms, maxRSS ${Math.round(got.maxRSS / 1024)} MiB`;
  console.log(`CAP-010 criterion 26: ${line}`);
  void annotate(line);
  return got?.code;
}

describe("criterion 26: policy commands at the largest files the core writes, under a 1536 MiB heap", () => {
  it("policy show and policy validate (no file) on a 6 MiB head version and a master at the P4 limit exit 0", ({
    annotate,
  }) => {
    const root = makeBook();
    const v = largestVersion();
    expect(v.bytes.length).toBeGreaterThanOrEqual(6000000);
    expect(v.bytes.length).toBeLessThanOrEqual(HEAD_MAX_BYTES);
    writeFileSync(
      path.join(root, `policy/0001-${v.id.slice(7, 23)}.yaml`),
      v.bytes,
    );
    const state = padded(
      stringifyBook({ policy: v.id, positions: null }),
      BOOK_FILE_MAX_BYTES,
    );
    const config = padded(
      stringifyBook({
        schema: 1,
        approval_mode: "chat",
        dispatch: "auto",
        git: { autocommit: true },
      }),
      BOOK_FILE_MAX_BYTES,
    );
    const master = instrumentsNearBound();
    expect(count(master.text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(count(instrumentsOf(master.n + 1))).toBeGreaterThan(PARSE_WORK_MAX);
    expect([state.length, config.length]).toEqual([65536, 65536]);
    writeFileSync(path.join(root, ".capdesk/state.yaml"), state);
    writeFileSync(path.join(root, ".capdesk/config.yaml"), config);
    writeFileSync(path.join(root, "instruments.yaml"), master.text);
    const fixture = `fixture: version ${v.bytes.length} bytes (${v.n} sleeves), instruments.yaml ${master.text.length} bytes (${master.n} rows)`;
    console.log(`CAP-010 criterion 26: ${fixture}`);
    void annotate(fixture);
    expect(
      record(
        "policy show",
        child(["policy", "show", "--book", root, "--json"], root),
        annotate,
      ),
    ).toBe(0);
    expect(
      record(
        "policy validate",
        child(["policy", "validate", "--book", root, "--json"], root),
        annotate,
      ),
    ).toBe(0);
  }, 300_000);

  it("policy set of the costliest 1 MiB input (one sleeve id of raw U+007F) exits 0", ({
    annotate,
  }) => {
    const root = makeBook();
    const cwd = tempDir();
    const rest = { ...basePolicy() };
    delete rest.sleeves;
    const head = `${JSON.stringify(rest).slice(0, -1)},"sleeves":[{"id":"`;
    const tail = '","target":1}]}\n';
    const fill = String.fromCodePoint(0x7f).repeat(
      1048576 - head.length - tail.length,
    );
    writeFileSync(path.join(cwd, "p.yaml"), head + fill + tail);
    expect(Buffer.byteLength(head + fill + tail)).toBe(1048576);
    expect(
      record(
        "policy set (U+007F shape)",
        child(
          [
            "policy",
            "set",
            "p.yaml",
            "--approval",
            "yes",
            "--book",
            root,
            "--json",
          ],
          cwd,
        ),
        annotate,
      ),
    ).toBe(0);
  }, 300_000);
});
