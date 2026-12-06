// CAP-094 QE (cap-094-qe): the P4 stored-version refusal end to end. A
// hand-placed head version, named by its own hash, whose parse work is one
// token over PARSE_WORK_MAX, is refused by `capdesk positions diff` (JSON and
// text) with exactly one FILE_MODIFIED naming it and the fixed stored-version
// P4 message, no line and no field, 0 bytes on stderr in JSON mode, no file
// text, and the book unchanged (ADR-0001 "YAML parse work (P4)", ADR-0026
// gf-arch25 R1, NFR-10, NFR-14, NFR-15). The fixture is a flow list of aliases
// with one ZZMARK anchor. (CAP-103) Under P4b the alias weight puts the budget
// at about 1.03 million aliases (about 3.1 MB), which parseBook's first-error
// parse completes under --max-old-space-size=1536, so a clean exit 2 alone no
// longer shows the count ran before parsing: the fixed P4 message, which only
// step 1 gives, shows it. The size is solved at test time
// with the exported counter, never hard-coded. Messages are literals, never the
// src constants. Wall time is logged, never asserted.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { PARSE_WORK_MAX, parseWork } from "../../src/core/model/yaml.js";
import { makeBook, recordHandEdit, snapshot } from "../helpers/book.js";
import { put, writeState } from "../helpers/versions.js";

const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const STATE = ".capdesk/state.yaml";
const MARK = "ZZMARK";
const P4_STORED =
  "the stored version needs more parse work than the limit allows";
const HINT_MODIFIED =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";

const text = (n: number) => `&${MARK} [${"*a,".repeat(n)}]\n`;

/** The smallest n whose text counts over PARSE_WORK_MAX, and the count of n - 1. */
function overByOne(): { n: number; over: number; under: number } {
  const c1 = parseWork(text(1), Infinity);
  const per = parseWork(text(2), Infinity) - c1;
  let n = Math.floor((PARSE_WORK_MAX - c1) / per) + 1;
  while (parseWork(text(n)) <= PARSE_WORK_MAX) n++;
  while (n > 1 && parseWork(text(n - 1)) > PARSE_WORK_MAX) n--;
  return { n, over: parseWork(text(n)), under: parseWork(text(n - 1)) };
}

function headBook(body: string) {
  const root = makeBook();
  const bytes = new TextEncoder().encode(body);
  const id = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  const file = `positions/0001-${id.slice(7, 23)}.yaml`;
  put(root, file, bytes);
  writeState(root, { policy: null, positions: id });
  recordHandEdit(root, file, STATE); // CAP-009: let parseBook, not the scan, refuse
  return { root, file, bytes: bytes.length };
}

function diff(root: string, json: boolean) {
  const t0 = Date.now();
  const child = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=1536",
      bin,
      "positions",
      "diff",
      "--book",
      root,
      ...(json ? ["--json"] : []),
    ],
    {
      encoding: "utf8",
      timeout: 60_000,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );
  return { child, ms: Date.now() - t0 };
}

describe("CAP-094 QE: positions diff on a self-named head version one token over the parse-work budget", () => {
  let fx = { n: 0, over: 0, under: 0 };
  let body = "";
  beforeAll(() => {
    fx = overByOne();
    body = text(fx.n);
  }, 120_000);

  it("the fixture counts over PARSE_WORK_MAX, one item fewer counts at most it, and it is under 16 MiB", () => {
    expect(fx.under).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(fx.over).toBeGreaterThan(PARSE_WORK_MAX);
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(16777216);
  });

  it(
    "--json: exit 2, exactly 1 FILE_MODIFIED naming the version with the P4 message, no line or field, book unchanged",
    { timeout: 120_000 },
    () => {
      const { root, file, bytes } = headBook(body);
      const before = snapshot(root);
      const { child, ms } = diff(root, true);
      console.info(
        `CAP-094 QE E1: ${String(bytes)} bytes, n ${String(fx.n)}, count ${String(fx.over)}, ${String(ms)} ms`,
      );
      expect(child.signal, child.stderr.slice(-2000)).toBeNull();
      expect(child.stderr).toBe("");
      expect(child.status).toBe(2);
      expect(child.stdout).not.toContain(MARK);
      const out = JSON.parse(child.stdout) as {
        ok: boolean;
        data: Record<string, unknown>;
        errors: Record<string, unknown>[];
        warnings: unknown[];
      };
      expect(out.ok).toBe(false);
      expect(out.warnings).toEqual([]);
      expect(out.data).toEqual({});
      expect(out.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: P4_STORED,
          file,
          hint: HINT_MODIFIED,
        },
      ]);
      expect(snapshot(root)).toEqual(before);
    },
  );

  it(
    "text mode: exit 2, nothing on stdout, the P4 message on stderr without file text, book unchanged",
    { timeout: 120_000 },
    () => {
      const { root, file } = headBook(body);
      const before = snapshot(root);
      const { child } = diff(root, false);
      expect(child.signal, child.stderr.slice(-2000)).toBeNull();
      expect(child.status).toBe(2);
      expect(child.stdout).toBe("");
      expect(child.stderr).toContain(P4_STORED);
      expect(child.stderr).toContain(file);
      expect(child.stderr).not.toContain(MARK);
      expect(child.stderr.length).toBeLessThan(1000);
      expect(snapshot(root)).toEqual(before);
    },
  );
});
