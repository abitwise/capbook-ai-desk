// CAP-010 T5b and T5c, the read side of the P4 policy half (CAP-094 criterion 8;
// ADR-0006 and ADR-0026 gf-arch50): a hand-placed, self-named policy head and a
// book instruments.yaml, each within its byte bound but over the parse-work
// budget, are each one FILE_MODIFIED with their own fixed P4 message, through
// run() with DEFAULT_COMMANDS. The fixture sizes come from CAP-094's exported
// counter, never a literal. yaml's parseDocument is wrapped: it counts calls and
// refuses any text over 1 MiB, so this file never parses a large fixture in the
// worker, even on a base without the count (the CAP-094 parse-work-read pattern).
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { sha256 } from "../../src/core/model/hash.js";
import { PARSE_WORK_MAX, parseWork } from "../../src/core/model/yaml.js";
import { policyVersion, type Policy } from "../../src/core/policy/schema.js";
import {
  git,
  HOST,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import {
  instrumentsOf,
  mostEntriesWithin,
  policyOfSleeves,
  policyText,
  sleevesVersionText,
} from "../helpers/policy.js";

const spy = vi.hoisted(() => ({ large: 0 }));

vi.mock("yaml", async (importOriginal) => {
  const real = await importOriginal<typeof import("yaml")>();
  return {
    ...real,
    parseDocument: (...a: Parameters<typeof real.parseDocument>) => {
      const [text] = a;
      if (typeof text === "string" && text.length > 1 << 20) {
        spy.large++;
        throw new Error(
          `policy-parse-work: parseDocument reached on a text of ${String(text.length)} characters (P4 must refuse it first)`,
        );
      }
      return real.parseDocument(...a);
    },
  };
});

const LIMIT = 16777216;
const HINT_MODIFIED =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const count = (text: string) => parseWork(text, Number.MAX_SAFE_INTEGER);

interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Record<string, unknown>[];
  warnings: { code: string }[];
}

function io(cwd: string): Io {
  return { now: new Date(NOW), env: {}, cwd, host: HOST, pid: process.pid };
}

async function runJson(argv: string[], cwd: string) {
  const r = await run([...argv, "--json"], io(cwd));
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

/** The NFR-10 compare: every file hash, HEAD, the commit count and git status. */
const state = (root: string) => ({
  ...snapshot(root),
  status: git(root, "status", "--porcelain"),
});

describe("T5b: a stored policy head over the parse-work budget (P4)", () => {
  it("policy show and policy validate (no file) are exactly one FILE_MODIFIED with the stored-version P4 message", async () => {
    // The serializer's form, checked against the serializer on a small n.
    const small = policyVersion(policyOfSleeves(2) as unknown as Policy).text;
    expect(sleevesVersionText(3, small)).toBe(
      policyVersion(policyOfSleeves(3) as unknown as Policy).text,
    );
    const n =
      mostEntriesWithin(
        (k) => sleevesVersionText(k, small),
        count,
        PARSE_WORK_MAX,
      ) + 1;
    const text = sleevesVersionText(n, small);
    expect(parseWork(text)).toBeGreaterThan(PARSE_WORK_MAX);
    const bytes = Buffer.from(text, "utf8");
    expect(bytes.length).toBeLessThanOrEqual(LIMIT);

    const root = makeBook();
    const id = sha256(bytes);
    const file = `policy/0001-${id.slice(7, 23)}.yaml`;
    writeFileSync(path.join(root, file), bytes);
    writeFileSync(
      path.join(root, ".capdesk/state.yaml"),
      `"policy": "${id}"\n"positions": null\n`,
    );
    const before = state(root);
    for (const argv of [
      ["policy", "show"],
      ["policy", "validate"],
    ]) {
      const { code, body } = await runJson([...argv, "--book", root], root);
      expect(code).toBe(2);
      expect(body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message:
            "the stored version needs more parse work than the limit allows",
          file,
          hint: HINT_MODIFIED,
        },
      ]);
      expect(body.data).toEqual({});
      // The read-side scan sees the hand-placed files; nothing else warns.
      expect(new Set(body.warnings.map((w) => w.code))).toEqual(
        new Set(["OUT_OF_BAND_PENDING"]),
      );
    }
    expect(state(root)).toEqual(before);
    expect(spy.large).toBe(0);
    console.log(
      `CAP-010 T5b: version ${String(bytes.length)} bytes, ${String(n)} sleeves`,
    );
  }, 120_000);
});

describe("T5c: instruments.yaml over the parse-work budget (P4)", () => {
  it("policy validate with and without <file> is exactly one FILE_MODIFIED with the master P4 message, errors_total 1", async () => {
    const n = mostEntriesWithin(instrumentsOf, count, PARSE_WORK_MAX) + 1;
    const master = instrumentsOf(n);
    expect(parseWork(master)).toBeGreaterThan(PARSE_WORK_MAX);
    expect(parseWork(instrumentsOf(n - 1))).toBeLessThanOrEqual(PARSE_WORK_MAX);
    expect(Buffer.byteLength(master)).toBeLessThanOrEqual(LIMIT);

    const root = makeBook();
    const cwd = tempDir();
    writeFileSync(path.join(cwd, "f.yaml"), policyText());
    const set = await runJson(
      ["policy", "set", "f.yaml", "--approval", "ok", "--book", root],
      cwd,
    );
    expect(set.code).toBe(0);
    writeFileSync(path.join(root, "instruments.yaml"), master);
    const before = state(root);
    for (const argv of [
      ["policy", "validate", "f.yaml"],
      ["policy", "validate"],
    ]) {
      const { code, body } = await runJson([...argv, "--book", root], cwd);
      expect(code).toBe(2);
      expect(body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message:
            "the instrument master needs more parse work than the limit allows",
          file: "instruments.yaml",
          hint: HINT_MODIFIED,
        },
      ]);
      expect(body.data).toEqual({ errors_total: 1 });
    }
    expect(state(root)).toEqual(before);
    expect(spy.large).toBe(0);
    console.log(
      `CAP-010 T5c: instruments.yaml ${String(master.length)} bytes, ${String(n)} rows`,
    );
  }, 120_000);
});
