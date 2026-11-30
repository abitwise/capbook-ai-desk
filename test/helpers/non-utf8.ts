// CAP-099 (owner ruling: a platform condition is a skip): the non-UTF-8 name tests of
// doctor (criterion 23) and of the walk run and assert on every leg. Each takes its
// branch from the outcome of creating the names 66 FF and 66 FE:
// - accepted (Linux): the real file system holds them, and the test asserts on them;
// - refused with EILSEQ on a volume that is not Linux (macOS APFS): the test asserts
//   that nothing was made;
// - anything else fails the test, naming the outcome, so a Linux leg can never quietly
//   stop asserting on real names.
// On every leg the same claim is also asserted through the fake-names.mjs preload, which
// makes a directory list these raw names with no such file on disk.
import { spawnSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

export const FF = Buffer.from([0x66, 0xff]);
export const FE = Buffer.from([0x66, 0xfe]);
/** The names in create order. */
export const NON_UTF8_NAMES: readonly Buffer[] = [FF, FE];

export type NamesOutcome = "accepted" | "refused";

export interface CreateOptions {
  create?: (dir: string, name: Buffer) => void;
  platform?: NodeJS.Platform;
}

function defaultCreate(dir: string, name: Buffer): void {
  writeFileSync(Buffer.concat([Buffer.from(`${dir}/`), name]), "x");
}

function hex(name: Buffer): string {
  return [...name].map((b) => b.toString(16).padStart(2, "0")).join(" ");
}

/** "created", the error code, or `no code (<message>)`. */
function attempt(create: () => void): string {
  try {
    create();
    return "created";
  } catch (err) {
    const code = (err as { code?: unknown } | null)?.code;
    if (typeof code === "string") return code;
    return `no code (${err instanceof Error ? err.message : String(err)})`;
  }
}

/**
 * Creates 66 FF then 66 FE in `dir` and classifies the outcome. Both created gives
 * "accepted"; both refused with EILSEQ off Linux gives "refused". Any other outcome
 * throws, naming it.
 */
export function createNonUtf8Names(
  dir: string,
  opts: CreateOptions = {},
): NamesOutcome {
  const create = opts.create ?? defaultCreate;
  const platform = opts.platform ?? process.platform;
  const results = NON_UTF8_NAMES.map((name) =>
    attempt(() => {
      create(dir, name);
    }),
  );
  const told = NON_UTF8_NAMES.map(
    (name, i) => `${hex(name)}: ${results[i] ?? ""}`,
  ).join(", ");
  if (results.every((r) => r === "created")) return "accepted";
  if (results.every((r) => r === "EILSEQ")) {
    if (platform === "linux") {
      throw new Error(
        `the Linux volume refused a non-UTF-8 name, so the real-name assertions would not run (${told})`,
      );
    }
    return "refused";
  }
  throw new Error(
    `creating the non-UTF-8 names gave an outcome that is neither all created nor all EILSEQ (${told})`,
  );
}

/** The raw names in `dir` whose first byte is 66 ("f"). */
export function entriesStartingWithF(dir: string): Buffer[] {
  return readdirSync(dir, { encoding: "buffer" }).filter((n) => n[0] === 0x66);
}

// Round-trip through a path so a checkout path with a space is encoded once.
const FAKE_NAMES_URL = pathToFileURL(
  fileURLToPath(new URL("./fake-names.mjs", import.meta.url)),
).href;
const READ_URL = pathToFileURL(
  fileURLToPath(new URL("../../dist/core/book/read.js", import.meta.url)),
).href;
const CHILD_TIMEOUT_MS = 10_000;

/** The env that makes `dir` list `names` in a child process (fake-names.mjs). */
export function fakeNamesEnv(
  dir: string,
  names: readonly Buffer[],
): Record<string, string> {
  return {
    NODE_OPTIONS: `--import=${FAKE_NAMES_URL}`,
    CAPDESK_TEST_FAKE_NAMES: JSON.stringify({
      dir,
      names: names.map((n) => n.toString("hex")),
    }),
  };
}

export interface WalkedEntry {
  path: string;
  raw: Buffer;
  utf8: boolean;
  kind: string;
  errno?: string;
}

/** dist walkBook(dir, walk) in a child process where `dir` also lists `names`. */
export function walkWithFakeNames(
  dir: string,
  walk: { skip: string[]; listOnly: string[] },
  names: readonly Buffer[],
): WalkedEntry[] {
  const script = [
    `const { walkBook } = await import(${JSON.stringify(READ_URL)});`,
    `const opts = JSON.parse(process.env.CAPDESK_TEST_WALK);`,
    `const out = walkBook(process.env.CAPDESK_TEST_WALK_ROOT, opts);`,
    `process.stdout.write(JSON.stringify(out.map((e) => ({ ...e, raw: e.raw.toString("hex") }))));`,
  ].join("\n");
  const r = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", script],
    {
      encoding: "utf8",
      timeout: CHILD_TIMEOUT_MS,
      killSignal: "SIGKILL",
      env: {
        ...process.env,
        ...fakeNamesEnv(dir, names),
        CAPDESK_TEST_WALK: JSON.stringify(walk),
        CAPDESK_TEST_WALK_ROOT: dir,
      },
    },
  );
  if (r.error !== undefined || r.status !== 0) {
    throw new Error(
      `walkWithFakeNames: the child exited ${String(r.status)} ${String(r.signal)}\n${r.stderr}${r.error?.message ?? ""}`,
    );
  }
  return (JSON.parse(r.stdout) as (WalkedEntry & { raw: string })[]).map(
    (e) => ({ ...e, raw: Buffer.from(e.raw, "hex") }),
  );
}
