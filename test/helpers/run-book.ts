// Shared helpers for the CAP-024 run tests: `run` through run() with --json, the
// criterion 12 book, the NFR-10 compare and the manifest read-back. Synthetic data
// only; every book file is written through the core writers (ledgered).
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { parseBook } from "../../src/core/model/yaml.js";
import { HOST, NOW, snapshot } from "./book.js";
import {
  AS_OF,
  before,
  close,
  computeBook,
  inst,
  policyOf,
  pos,
} from "./compute-book.js";

export interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}
export interface Envelope {
  ok: boolean;
  command: string;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

export const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

/** The day after AS_OF: a close dated then is never selected at AS_OF. */
export const AFTER = "2026-11-28";

/** `capdesk <argv> --book <root> --json`. */
export async function runJson(root: string, ...argv: string[]) {
  const r = await run([...argv, "--book", root, "--json"], io);
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

/** `run start --workflow status --dispatch role-load --as-of AS_OF` plus `extra`. */
export const start = (root: string, ...extra: string[]) =>
  runJson(
    root,
    "run",
    "start",
    "--workflow",
    "status",
    "--dispatch",
    "role-load",
    "--as-of",
    AS_OF,
    ...extra,
  );

/** Runs `argv`; asserts exit 2 and the book byte-identical with HEAD (NFR-10). */
export async function refused(root: string, ...argv: string[]) {
  const was = snapshot(root);
  const r = await runJson(root, ...argv);
  expect(r.code).toBe(2);
  expect(r.body.ok).toBe(false);
  expect(snapshot(root)).toEqual(was);
  return r.body;
}

/**
 * The criterion 12 book: a policy head, a positions head holding EQ-A and EQ-B,
 * a close for each on or before AS_OF, and one more close for EQ-A after it.
 */
export function crit12Book(): string {
  return computeBook({
    instruments: [inst("EQ-A", "equity"), inst("EQ-B", "equity")],
    positions: [pos("EQ-A", "2"), pos("EQ-B", "3")],
    policy: policyOf([["equity", 1]]),
    prices: {
      [before(3)]: { closes: [close("EQ-A", "10.00")], fx: [] },
      [before(1)]: { closes: [close("EQ-B", "20.00")], fx: [] },
      [AFTER]: { closes: [close("EQ-A", "99.00")], fx: [] },
    },
  });
}

/** The parsed manifest of run `id`. */
export function manifestOf(root: string, id: string): Record<string, unknown> {
  const parsed = parseBook(
    readFileSync(path.join(root, "runs", id, "manifest.yaml"), "utf8"),
  );
  if (!parsed.ok) throw new Error("manifestOf: not YAML");
  return parsed.value as Record<string, unknown>;
}
