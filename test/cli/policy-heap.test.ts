// CAP-010 NFR-15 measurement (ADR-0006 gf-arch41): each policy command runs in a
// child process under `node --max-old-space-size=1536` with every book file it
// parses at its read bound: a stored policy version of 16000000 to 16777216 bytes
// in the shape with the most parse work per byte (the most sleeves, short ids),
// an instruments.yaml near 16777216 bytes, state.yaml and config.yaml at 65536.
// Recorded, not asserted (the CAP-010 dispatch): the child's exit or signal,
// maxRSS and wall time go to a test annotation and stdout. Only the fixture sizes
// are asserted. Fixtures are built at test time with the core's serializer.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { VERSION_FILE_MAX_BYTES } from "../../src/core/book/read.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { policyVersion, type Policy } from "../../src/core/policy/schema.js";
import { makeBook, NOW, tempDir } from "../helpers/book.js";
import { basePolicy } from "../helpers/policy.js";

const MAIN = fileURLToPath(new URL("../../dist/cli/main.js", import.meta.url));
const BOOK_FILE_MAX_BYTES = 65536;

/** Fixed-width ids, so each sleeve adds the same bytes. */
const sid = (i: number) => `s${i.toString(36).padStart(4, "0")}`;

function policyOf(n: number): Policy {
  const base = basePolicy() as unknown as Policy;
  return {
    ...base,
    sleeves: Array.from({ length: n }, (_, i) => ({
      id: sid(i),
      target: i === 0 ? 1 : 0,
    })),
  };
}

/** The most sleeves whose version is at most the read bound. */
function largestVersion() {
  const one = policyVersion(policyOf(1)).bytes.length;
  const per = policyVersion(policyOf(2)).bytes.length - one;
  const n = 1 + Math.floor((VERSION_FILE_MAX_BYTES - one) / per);
  return { ...policyVersion(policyOf(n)), n };
}

/** Pads a small YAML file to exactly `size` bytes with one trailing comment line. */
function padded(text: string, size: number): string {
  return `${text}#${"x".repeat(size - text.length - 2)}\n`;
}

function instrumentsNearBound(): string {
  const row = (i: number) =>
    `{"id":"I${i.toString(36).toUpperCase().padStart(5, "0")}","name":"n","type":"etf","currency":"EUR"}`;
  const n = Math.floor((VERSION_FILE_MAX_BYTES - 2) / (row(0).length + 1));
  return `[${Array.from({ length: n }, (_, i) => row(i)).join(",")}]`;
}

/** Runs run(argv) from dist in a child under the 1536 MiB heap limit. */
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
    { encoding: "utf8", maxBuffer: 1 << 20 },
  );
  return {
    status: out.status,
    signal: out.signal,
    stdout: out.stdout,
    wallMs: Date.now() - t0,
  };
}

function record(
  name: string,
  r: ReturnType<typeof child>,
  annotate: (m: string) => unknown,
): void {
  const got =
    r.status === 0
      ? (JSON.parse(r.stdout) as { code: number; ms: number; maxRSS: number })
      : undefined;
  const line =
    got === undefined
      ? `${name}: no result: child exit ${String(r.status)}, signal ${String(r.signal)}, ${r.wallMs} ms`
      : `${name}: exit ${got.code}, ${got.ms} ms, maxRSS ${Math.round(got.maxRSS / 1024)} MiB`;
  // The measurement of record (NFR-15); never asserted.
  console.log(`CAP-010 NFR-15: ${line}`);
  void annotate(line);
}

describe("NFR-15: policy commands at the read bounds under a 1536 MiB heap (recorded)", () => {
  it("policy show and policy validate (no file) on a 16 MiB head version and a 16 MiB master", ({
    annotate,
  }) => {
    const root = makeBook();
    const v = largestVersion();
    expect(v.bytes.length).toBeGreaterThanOrEqual(16000000);
    expect(v.bytes.length).toBeLessThanOrEqual(VERSION_FILE_MAX_BYTES);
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
    expect([state.length, config.length]).toEqual([65536, 65536]);
    expect(master.length).toBeGreaterThan(VERSION_FILE_MAX_BYTES - 128);
    writeFileSync(path.join(root, ".capdesk/state.yaml"), state);
    writeFileSync(path.join(root, ".capdesk/config.yaml"), config);
    writeFileSync(path.join(root, "instruments.yaml"), master);
    const fixture = `fixture: version ${v.bytes.length} bytes (${v.n} sleeves), instruments.yaml ${master.length} bytes`;
    console.log(`CAP-010 NFR-15: ${fixture}`);
    void annotate(fixture);
    record(
      "policy show",
      child(["policy", "show", "--book", root, "--json"], root),
      annotate,
    );
    record(
      "policy validate",
      child(["policy", "validate", "--book", root, "--json"], root),
      annotate,
    );
  }, 600_000);

  it("policy set of the costliest 1 MiB input (one sleeve id of raw U+007F)", ({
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
    );
  }, 600_000);
});
