// CAP-011 Security F1: an exposure map is checked in the form the master stores
// it (keys sorted by code unit, then read back as a plain object, as readMaster
// does), not in the input's own order. Two inputs passed the input check and
// then failed the writer's self-parse with exit 1 INTERNAL_ERROR: (a) a key
// `__proto__` with share 1, which the reader's record schema refuses, and (b)
// shares whose binary64 sum is within 1e-9 of 1 in input order but not in the
// stored order. Each must exit 2 with VALUE_INVALID at `[i].exposures.<map>`, on
// `instruments set` (dry run and apply) and on `policy validate --instruments`,
// with the book unchanged (NFR-10). The texts are written by hand: a JS object
// literal would turn `__proto__` into a prototype, not a key.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import {
  git,
  HOST,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import { basePolicy, policyText } from "../helpers/policy.js";

interface Problem {
  code: string;
  message: string;
  file?: string;
  field?: string;
  hint?: string;
}
interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
}

function workDir() {
  const cwd = tempDir();
  const io: Io = {
    now: new Date(NOW),
    env: {},
    cwd,
    host: HOST,
    pid: process.pid,
  };
  const put = (name: string, text: string) => {
    writeFileSync(path.join(cwd, name), text);
    return name;
  };
  const runJson = async (argv: string[]) => {
    const r = await run([...argv, "--json"], io);
    return {
      code: r.code,
      stderr: r.stderr,
      body: JSON.parse(r.stdout) as Envelope,
    };
  };
  return { put, runJson };
}

const state = (root: string) => ({
  ...snapshot(root),
  status: git(root, "status", "--porcelain"),
});

/** One gap-free entry whose `sector` map is the given JSON text. */
const entryWithSector = (sector: string) =>
  `[{"id": "A", "name": "n", "type": "etf", "currency": "EUR", "sleeve": "growth", "exposures": {"sector": ${sector}, "country": {"a": 1}, "currency": {"a": 1}}}]\n`;

// (b) from the Security body: within 1e-9 of 1 in the order d, c, b, a; over it
// in the stored order a, b, c, d.
const SORTED_ORDER_SUM =
  '{"d": 0.7321768989226132, "c": 0.16818900698245923, "b": 0.08204725346623325, "a": 0.017586841628694366}';

const cases = [
  {
    name: "(a) the key __proto__ with share 1",
    sector: '{"__proto__": 1}',
    message: "the key __proto__ is not allowed in an exposure map",
  },
  {
    name: "(b) shares that sum to 1 in input order but not in the stored order",
    sector: SORTED_ORDER_SUM,
    message: "the shares of this map do not sum to 1 within 1e-9",
  },
];

const refusal = (file: string, message: string) => ({
  code: "VALUE_INVALID",
  message,
  file,
  field: "[0].exposures.sector",
  hint: "correct the value",
});

describe("F1: exposure maps checked in their stored form", () => {
  for (const c of cases) {
    it(`instruments set, dry run and apply: ${c.name} exits 2 with VALUE_INVALID, book unchanged`, async () => {
      const w = workDir();
      const root = makeBook();
      const f = w.put("i.yaml", entryWithSector(c.sector));
      const before = state(root);
      for (const extra of [["--dry-run"], ["--approval", "approved"]]) {
        const r = await w.runJson([
          "instruments",
          "set",
          f,
          ...extra,
          "--book",
          root,
        ]);
        expect(r.code).toBe(2);
        expect(r.body.errors).toEqual([refusal(f, c.message)]);
        expect(r.body.data).toEqual({ errors_total: 1 });
        expect(r.stderr).not.toContain("INTERNAL_ERROR");
      }
      expect(state(root)).toEqual(before);
    });

    it(`policy validate --instruments: ${c.name} exits 2 with the same VALUE_INVALID, book unchanged`, async () => {
      const w = workDir();
      const root = makeBook();
      const p = w.put("p.yaml", policyText(basePolicy()));
      const d = w.put("d.yaml", entryWithSector(c.sector));
      const before = state(root);
      const r = await w.runJson([
        "policy",
        "validate",
        p,
        "--instruments",
        d,
        "--book",
        root,
      ]);
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual([refusal(d, c.message)]);
      expect(r.body.data).toMatchObject({ errors_total: 1 });
      expect(state(root)).toEqual(before);
    });
  }

  it("control: the same entry with a valid sector map passes both commands", async () => {
    const w = workDir();
    const root = makeBook();
    const f = w.put("i.yaml", entryWithSector('{"b": 0.5, "a": 0.5}'));
    const p = w.put("p.yaml", policyText(basePolicy()));
    const dry = await w.runJson([
      "instruments",
      "set",
      f,
      "--dry-run",
      "--book",
      root,
    ]);
    expect([dry.code, dry.body.errors]).toEqual([0, []]);
    const v = await w.runJson([
      "policy",
      "validate",
      p,
      "--instruments",
      f,
      "--book",
      root,
    ]);
    expect([v.code, v.body.errors]).toEqual([0, []]);
  });

  it("QE cosmetic: a file parseBook refuses with its generic reason says 'not valid YAML' once", async () => {
    const w = workDir();
    const root = makeBook();
    const f = w.put("stray.yaml", "]\n");
    const r = await w.runJson([
      "instruments",
      "set",
      f,
      "--dry-run",
      "--book",
      root,
    ]);
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.message])).toEqual([
      ["YAML_MALFORMED", "the instruments file is not valid YAML"],
    ]);
  });
});
