// CAP-093 QE (cap-093-qe), criterion 8 end to end and R2 on a shipped reader:
// `capdesk positions diff` reaches all three parseBook readers (loadConfig in the
// book gate, readHeads, parseVersion for the head). A hand-made book file with
// a duplicate key or with two keys that read as the same JS key (K2) is refused
// with the reader's existing code, no key text, 0 bytes on stderr and the book
// unchanged. D5 is R2 itself: a self-named head version of 2 MiB of distinct
// scalar keys (and the same with a duplicate last) is refused, in a child with
// a 1 GiB heap and a 30 s kill timer. At the branch base yaml's own quadratic
// check runs for minutes on it, so D5 is red there; the wall time is logged,
// never asserted. D1 K2 and D2 K2 are red there too (the schema reports the
// unknown key "1" instead); the duplicates and D3 K2 are guards at the base.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { makeBook, recordHandEdit, snapshot } from "../helpers/book.js";
import { bookV1 } from "../helpers/positions-book.js";
import { put, writeState } from "../helpers/versions.js";

const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const CONFIG = ".capdesk/config.yaml";
const STATE = ".capdesk/state.yaml";
const MARK = "ZZMARK";
const DUP = "a key appears twice in one map";
const K2 = "two keys in one map read as the same key";

/** Two appended lines; the refused key is the second one. */
const PAIRS: [string, string, string][] = [
  ["duplicate", `${MARK}: 1\n${MARK}: 2\n`, DUP],
  ["K2", `1: x\n"1": ${MARK}\n`, K2],
];

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}
interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

function diff(root: string, timeout: number) {
  const t0 = Date.now();
  const child = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=1024",
      bin,
      "positions",
      "diff",
      "--book",
      root,
      "--json",
    ],
    { encoding: "utf8", timeout },
  );
  return { child, ms: Date.now() - t0 };
}

function refusal(name: string, run: ReturnType<typeof diff>): Envelope {
  const { child, ms } = run;
  console.info(`positions diff, ${name}: ${String(ms)} ms`);
  expect(child.signal, `killed after ${String(ms)} ms`).toBeNull();
  expect(child.stderr).toBe("");
  expect(child.status).toBe(2);
  expect(child.stdout).not.toContain(MARK);
  const body = JSON.parse(child.stdout) as Envelope;
  expect(body.ok).toBe(false);
  expect(body.warnings).toEqual([]);
  return body;
}

/** A stored position version whose whole text is `text`, named from its SHA-256. */
function selfNamed(root: string, text: string) {
  const bytes = new TextEncoder().encode(text);
  const id = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  const file = `positions/0001-${id.slice(7, 23)}.yaml`;
  put(root, file, bytes);
  return { id, file };
}

function expectHeadRefused(name: string, text: string, timeout: number) {
  const root = makeBook();
  const v = selfNamed(root, text);
  writeState(root, { policy: null, positions: v.id });
  recordHandEdit(root, v.file, STATE); // CAP-009: let parseBook, not the scan, refuse
  const before = snapshot(root);
  const body = refusal(name, diff(root, timeout));
  expect(body.errors).toEqual([
    {
      code: "FILE_MODIFIED",
      message: "the stored version is not a valid position version",
      file: v.file,
      hint: expect.any(String) as string,
    },
  ]);
  expect(body.data).toEqual({});
  expect(snapshot(root)).toEqual(before);
}

describe("positions diff on a book file with a duplicate or K2 key (criterion 8, end to end)", () => {
  it.each(PAIRS)(
    "D1 config.yaml + %s: exactly 1 CONFIG_INVALID at the second key's line, no field, book unchanged",
    (name, extra, reason) => {
      const root = makeBook();
      const file = path.join(root, CONFIG);
      const plain = readFileSync(file, "utf8");
      writeFileSync(file, plain + extra);
      recordHandEdit(root, CONFIG); // CAP-009: let parseBook, not the scan, refuse
      const before = snapshot(root);
      const body = refusal(`config ${name}`, diff(root, 10_000));
      expect(body.errors).toEqual([
        {
          code: "CONFIG_INVALID",
          message: `the config file is not valid YAML: ${reason}`,
          file: CONFIG,
          line: plain.split("\n").length + 1,
        },
      ]);
      expect(snapshot(root)).toEqual(before);
    },
    30_000,
  );

  it.each(PAIRS)(
    "D2 state.yaml + %s: exactly 1 FILE_MODIFIED on state.yaml, no field, no line, book unchanged",
    (name, extra) => {
      const { root } = bookV1();
      const file = path.join(root, STATE);
      writeFileSync(file, readFileSync(file, "utf8") + extra);
      recordHandEdit(root, STATE); // CAP-009: let parseBook, not the scan, refuse
      const before = snapshot(root);
      const body = refusal(`state ${name}`, diff(root, 10_000));
      expect(body.errors).toHaveLength(1);
      expect(body.errors[0]).toMatchObject({
        code: "FILE_MODIFIED",
        message: "the heads file is not valid YAML",
        file: STATE,
      });
      expect(Object.hasOwn(body.errors[0] ?? {}, "line")).toBe(false);
      expect(Object.hasOwn(body.errors[0] ?? {}, "field")).toBe(false);
      expect(snapshot(root)).toEqual(before);
    },
    30_000,
  );

  it.each(PAIRS)(
    "D3 the head version holds a %s (self-named): exactly 1 FILE_MODIFIED naming it, book unchanged",
    (name, extra) => {
      expectHeadRefused(`head ${name}`, `accounts: []\n${extra}`, 10_000);
    },
    30_000,
  );
});

describe("positions diff on a 2 MiB head version of scalar keys (R2 end to end)", () => {
  /** About 2 MiB of distinct scalar keys, with MARK in every key. */
  function flat2MiB(): string {
    const parts: string[] = [];
    let length = 0;
    for (let i = 0; length < 2 * 1024 * 1024; i++) {
      const line = `${MARK}${String(i)}: 0\n`;
      parts.push(line);
      length += line.length;
    }
    return parts.join("");
  }

  it("D5a distinct keys: exactly 1 FILE_MODIFIED naming it, in a child killed after 30 s", () => {
    expectHeadRefused("head 2 MiB distinct", flat2MiB(), 30_000);
  }, 60_000);

  it("D5b the first key repeated last: exactly 1 FILE_MODIFIED naming it, in a child killed after 30 s", () => {
    expectHeadRefused(
      "head 2 MiB duplicate",
      `${flat2MiB()}${MARK}0: 1\n`,
      30_000,
    );
  }, 60_000);
});
