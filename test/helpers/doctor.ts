// Helpers for the doctor tests (CAP-008 T8): writes through the guarded writer,
// the fixture books A and B, the install fixture, FIFOs and sockets, a full
// lstat-driven snapshot (.git included) and a doctor run through the dist bin
// that asserts the snapshot is equal before and after (criterion 25 bullet 2).
// Every fixture is synthetic and lives in a temp dir.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  writeFileSync,
  type Stats,
} from "node:fs";
import { createServer, type Server } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, expect } from "vitest";
import { applyChanges } from "../../src/core/book/writer.js";
import { canonicalJson } from "../../src/core/model/canonical.js";
import { HOST, makeBook, NOW } from "./book.js";

const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

/** The bound one doctor run gets: a test bound, not an NFR target. */
export const DOCTOR_TIMEOUT_MS = 10_000;

const servers: Server[] = [];
afterEach(async () => {
  for (const s of servers.splice(0))
    await new Promise<void>((resolve) => s.close(() => resolve()));
});

/**
 * Writes `files` through applyChanges (the CAP-007 test command's path) with a
 * fixed context. Returns whether the write, commit included, succeeded; a failed
 * commit still leaves the files and the ledger entry written.
 */
export function testWrite(
  root: string,
  files: Record<string, string | Uint8Array>,
): boolean {
  const changes = new Map<string, Uint8Array>(
    Object.entries(files).map(([p, v]) => [
      p,
      typeof v === "string" ? new TextEncoder().encode(v) : v,
    ]),
  );
  const result = applyChanges(
    root,
    {
      command: "test write",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    () => changes,
  );
  if (!result.ok && result.errors[0].code !== "GIT_FAILED") {
    throw new Error(`testWrite: ${result.errors[0].code}`);
  }
  return result.ok;
}

/** A fresh book plus entry 2 (a.txt) and entry 3 (b.txt), all committed. */
export function bookA(): string {
  const root = makeBook();
  testWrite(root, { "a.txt": "a\n" });
  testWrite(root, { "b.txt": "b\n" });
  return root;
}

/** The pre-commit hook book B uses: it exits 1, so step 5's commit fails. */
export function failingHook(root: string): string {
  const hook = path.join(root, ".git", "hooks", "pre-commit");
  mkdirSync(path.dirname(hook), { recursive: true });
  writeFileSync(hook, "#!/bin/sh\nexit 1\n");
  chmodSync(hook, 0o755);
  return hook;
}

/** Book A, except that entry 3's commit failed: HEAD holds lines 1 and 2 only. */
export function bookB(): string {
  const root = makeBook();
  testWrite(root, { "a.txt": "a\n" });
  failingHook(root);
  expect(testWrite(root, { "b.txt": "b\n" })).toBe(false);
  return root;
}

export const sha256Hex = (data: string | Uint8Array) =>
  createHash("sha256").update(data).digest("hex");

const LEDGER = ".capdesk/ledger.jsonl";

/**
 * Rewrites ledger line `k` (1-based) as the canonical JSON of `mutate(entry)`,
 * with its `hash` recomputed for the link rule. canonicalJson escapes an unpaired
 * surrogate, so the hashed text is always well-formed.
 */
export function rewriteLine(
  root: string,
  k: number,
  mutate: (entry: Record<string, unknown>) => Record<string, unknown>,
): void {
  const file = path.join(root, LEDGER);
  const lines = readFileSync(file, "utf8").split("\n");
  const entry = JSON.parse(lines[k - 1] as string) as Record<string, unknown>;
  const { hash: _hash, ...body } = mutate(entry);
  void _hash;
  const hash = sha256Hex(canonicalJson(body));
  lines[k - 1] = canonicalJson({ ...body, hash });
  writeFileSync(file, lines.join("\n"));
}

/** Ledger line `k` (1-based) replaced by `text` as given (no recompute). */
export function replaceLine(root: string, k: number, text: string): void {
  const file = path.join(root, LEDGER);
  const lines = readFileSync(file, "utf8").split("\n");
  lines[k - 1] = text;
  writeFileSync(file, lines.join("\n"));
}

/** Ledger line `k` (1-based), without its LF. */
export function ledgerLine(root: string, k: number): string {
  return readFileSync(path.join(root, LEDGER), "utf8").split("\n")[k - 1] ?? "";
}

/** The install list text for `files` (path to bytes), sorted by path. */
export function installJson(files: Record<string, string>): string {
  const list = Object.entries(files)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([p, bytes]) => ({ path: p, sha256: sha256Hex(bytes) }));
  return JSON.stringify({ files: list });
}

/**
 * The install fixture: each file written by hand in the root, and
 * `.capdesk/install.json` listing them, written through the writer.
 */
export function installFixture(
  root: string,
  files: Record<string, string> = { "AGENTS.md": "# agents\n" },
): void {
  for (const [p, bytes] of Object.entries(files)) {
    writeFileSync(path.join(root, p), bytes);
  }
  testWrite(root, { ".capdesk/install.json": installJson(files) });
}

/** `text` padded with trailing ASCII spaces to exactly `size` bytes. */
export function padInstall(text: string, size: number): string {
  const length = Buffer.byteLength(text);
  if (length > size) throw new Error("padInstall: text is larger than size");
  return text + " ".repeat(size - length);
}

export function mkfifo(file: string): void {
  execFileSync("mkfifo", [file]);
}

/** A listening Unix domain socket at `file`, closed after the test. */
export async function socketAt(file: string): Promise<void> {
  const server = createServer();
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(file, resolve));
}

/** The lstat of `abs`, or the error code when it throws (a 0644 parent). */
function lstatOrCode(abs: Buffer): Stats | string {
  try {
    return lstatSync(abs);
  } catch (err) {
    return String((err as { code?: unknown }).code);
  }
}

function describeEntry(abs: Buffer): string {
  const st = lstatOrCode(abs);
  if (typeof st === "string") return `uninspectable ${st}`;
  const mode = (st.mode & 0o7777).toString(8);
  const head = `mode=${mode} mtime=${String(st.mtimeMs)}`;
  if (st.isSymbolicLink()) {
    return `link ${head} -> ${readlinkSync(abs, { encoding: "buffer" }).toString("hex")}`;
  }
  if (st.isDirectory()) return `dir ${head}`;
  if (!st.isFile()) return `other ${head}`;
  try {
    return `file ${head} ${sha256Hex(readFileSync(abs))}`;
  } catch {
    return `file ${head} unreadable`;
  }
}

/**
 * Every entry below `root`, `.git` included, by lstat: type, mode, mtime, the
 * bytes of regular files, link targets. Names are read as raw bytes (keys are
 * latin1, so a name that is not UTF-8 keeps its own key). A FIFO or socket is
 * never opened; an unreadable file or directory, or an entry whose lstat
 * fails, is marked. Access times are excluded.
 */
export function fullSnapshot(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  const slash = Buffer.from("/");
  const walk = (abs: Buffer, rel: string): void => {
    let names: Buffer[];
    try {
      names = readdirSync(abs, { encoding: "buffer" });
    } catch {
      out[`${rel}/`] = "unlistable";
      return;
    }
    for (const name of names.sort((x, y) => Buffer.compare(x, y))) {
      const key = name.toString("latin1");
      const child = rel === "" ? key : `${rel}/${key}`;
      const childAbs = Buffer.concat([abs, slash, name]);
      out[child] = describeEntry(childAbs);
      const st = lstatOrCode(childAbs);
      if (typeof st !== "string" && st.isDirectory()) walk(childAbs, child);
    }
  };
  walk(Buffer.from(root), "");
  return out;
}

export interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}

export interface DoctorRun {
  code: number | null;
  stdout: string;
  stderr: string;
  ms: number;
}

/**
 * One `capdesk doctor` run through the dist bin, bounded by the test timeout,
 * with the full snapshot asserted equal before and after.
 */
export function runDoctor(
  root: string,
  args: string[] = ["--json"],
  env: Record<string, string | undefined> = {},
): DoctorRun {
  const before = fullSnapshot(root);
  const started = Date.now();
  const result = spawnSync(
    process.execPath,
    [bin, "doctor", "--book", root, ...args],
    {
      encoding: "utf8",
      timeout: DOCTOR_TIMEOUT_MS,
      killSignal: "SIGKILL",
      env: { ...process.env, ...env },
    },
  );
  const ms = Date.now() - started;
  expect(result.error).toBeUndefined();
  expect(fullSnapshot(root)).toEqual(before);
  return {
    code: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    ms,
  };
}

export interface DoctorJson {
  code: number | null;
  ok: boolean;
  errors: Problem[];
  warnings: unknown[];
  data: Record<string, unknown>;
  stdout: string;
  stderr: string;
}

/** runDoctor with --json, its document parsed. */
export function doctorJson(
  root: string,
  env: Record<string, string | undefined> = {},
): DoctorJson {
  const run = runDoctor(root, ["--json"], env);
  const body = JSON.parse(run.stdout) as {
    ok: boolean;
    errors: Problem[];
    warnings: unknown[];
    data: Record<string, unknown>;
  };
  return { code: run.code, ...body, stdout: run.stdout, stderr: run.stderr };
}

/** Each finding as `code file` (and `:line` when set), for compact asserts. */
export function brief(errors: Problem[]): string[] {
  return errors.map(
    (e) =>
      `${e.code} ${e.file ?? ""}${e.line === undefined ? "" : `:${String(e.line)}`}`,
  );
}
