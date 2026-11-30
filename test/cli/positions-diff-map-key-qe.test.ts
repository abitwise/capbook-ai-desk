// CAP-075 criterion 8 (K1), QE cap-075-qe4: `capdesk positions diff` is a shipped
// command that reaches all three parseBook readers (loadConfig in the book gate,
// readHeads, and parseVersion for the head, its parent or a named reference). A
// hand-made book file holding an R1 shape (a map key that is a list or map,
// nested; super-linear in yaml's toJS before K1) must be refused fast with the
// reader's existing code, no key text, 0 bytes on stderr and the book unchanged.
// Every run is the built bin in a child process with a 1 GiB heap cap and a
// 10 s kill timer, so a hang is a red test and never a hung suite. The wall time
// is logged, never asserted.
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
const K1 = "a map key is a list or map";
const MARK = "ZZMARK";

/** The three R1 shapes of criterion 8, each with MARK as its innermost key text. */
const R1 = {
  ownerFlow: `${"{? ".repeat(515)}${MARK} : 1${"} : 1".repeat(514)}}\n`,
  block: `${"? ".repeat(800)}${MARK}\n: 1\n`,
  implicit: `${"{".repeat(600)}${MARK}: 1${"}: 1".repeat(599)}}\n`,
};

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

/** Runs the built bin; a child still running at 10 s is killed. */
function diff(root: string, ...args: string[]) {
  const t0 = Date.now();
  const child = spawnSync(
    process.execPath,
    [
      "--max-old-space-size=1024",
      bin,
      "positions",
      "diff",
      ...args,
      "--book",
      root,
      "--json",
    ],
    { encoding: "utf8", timeout: 10_000 },
  );
  return { child, ms: Date.now() - t0 };
}

function expectFastRefusal(
  name: string,
  run: ReturnType<typeof diff>,
): Envelope {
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
function selfNamed(root: string, text: string, nnnn: string) {
  const bytes = new TextEncoder().encode(text);
  const id = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  const file = `positions/${nnnn}-${id.slice(7, 23)}.yaml`;
  put(root, file, bytes);
  return { id, file };
}

describe("positions diff on a book file with an R1 map key (criterion 8, K1, end to end)", () => {
  it.each(Object.entries(R1))(
    "P1 config.yaml + R1 %s: exactly 1 CONFIG_INVALID at the key's line, fast, book unchanged",
    (name, shape) => {
      const root = makeBook();
      const file = path.join(root, CONFIG);
      const plain = readFileSync(file, "utf8");
      // The flow shapes are a whole document, so they sit under one plain key;
      // the block shape is a top-level complex key.
      const extra = name === "block" ? shape : `zz: ${shape}`;
      writeFileSync(file, plain + extra);
      // CAP-009: record the hand edit so the out-of-band scan passes and K1 is
      // what refuses.
      recordHandEdit(root, CONFIG);
      const line = plain.split("\n").length;
      const before = snapshot(root);
      const body = expectFastRefusal(`config ${name}`, diff(root));
      expect(body.errors).toHaveLength(1);
      expect(body.errors[0]).toMatchObject({
        code: "CONFIG_INVALID",
        message: `the config file is not valid YAML: ${K1}`,
        file: CONFIG,
        line,
      });
      expect(Object.hasOwn(body.errors[0] ?? {}, "field")).toBe(false);
      expect(snapshot(root)).toEqual(before);
    },
    30_000,
  );

  it.each(Object.entries(R1))(
    "P2 state.yaml = R1 %s: exactly 1 FILE_MODIFIED on state.yaml, no line, fast, book unchanged",
    (name, shape) => {
      const { root } = bookV1();
      writeFileSync(path.join(root, STATE), shape);
      recordHandEdit(root, STATE); // CAP-009: let K1, not the scan, refuse
      const before = snapshot(root);
      const body = expectFastRefusal(`state ${name}`, diff(root));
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

  it.each(Object.entries(R1))(
    "P3 the head version = R1 %s (self-named): exactly 1 FILE_MODIFIED naming it, fast, book unchanged",
    (name, shape) => {
      const root = makeBook();
      const v = selfNamed(root, shape, "0001");
      writeState(root, { policy: null, positions: v.id });
      recordHandEdit(root, v.file, STATE); // CAP-009: let K1, not the scan, refuse
      const before = snapshot(root);
      const body = expectFastRefusal(`head ${name}`, diff(root));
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
    },
    30_000,
  );

  it.each(Object.entries(R1))(
    "P4 <V1> <R1 %s version>: exactly 1 FILE_MODIFIED naming b's file, refs in data, fast, book unchanged",
    (name, shape) => {
      const { root, s1 } = bookV1();
      const v = selfNamed(root, shape, "0002");
      recordHandEdit(root, v.file); // CAP-009: let K1, not the scan, refuse
      const before = snapshot(root);
      const body = expectFastRefusal(`refs ${name}`, diff(root, s1.id, v.id));
      expect(body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: "the stored version is not a valid position version",
          file: v.file,
          hint: expect.any(String) as string,
        },
      ]);
      expect(body.data).toEqual({ refs: { a: s1.id, b: v.id } });
      expect(snapshot(root)).toEqual(before);
    },
    30_000,
  );
});
