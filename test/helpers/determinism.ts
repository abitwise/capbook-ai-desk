// Runs a command under every TZ x locale x faked-clock combination and
// compares the output bytes (ADR-0002 rule 6, NFR-01). For later tickets to reuse.
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const TIME_ZONES = ["UTC", "Pacific/Kiritimati", "America/St_Johns"];
const LOCALES = ["en_US.UTF-8", "de_DE.UTF-8", "sv_SE.UTF-8", "tr_TR.UTF-8"];
// Two years apart, so a year printed from the clock shows up.
const CLOCKS = ["2026-01-15T12:00:00.000Z", "2028-01-15T12:00:00.000Z"];

export interface EnvRun {
  label: string;
  env: Record<string, string>;
}

/** The 24 runs, in a fixed order; the first is the reference. */
export const MATRIX: readonly EnvRun[] = TIME_ZONES.flatMap((tz) =>
  LOCALES.flatMap((locale) =>
    CLOCKS.map((now) => ({
      label: `TZ=${tz} LANG=${locale} now=${now}`,
      env: {
        TZ: tz,
        LANG: locale,
        LC_ALL: locale,
        CAPDESK_TEST_FAKE_NOW: now,
      },
    })),
  ),
);

// Round-trip through a path so a checkout path with a space is encoded once.
const FAKE_CLOCK_URL = pathToFileURL(
  fileURLToPath(new URL("./fake-clock.mjs", import.meta.url)),
).href;

export interface RunOptions {
  cwd?: string;
  /** Added after the matrix variables, so it can override them. */
  env?: Record<string, string>;
  expectStatus?: number;
  timeoutMs?: number;
}

export interface RunResult {
  label: string;
  stdout: Buffer;
  stderr: Buffer;
  status: number | null;
  signal: NodeJS.Signals | null;
  /** Spawn error or timeout, if any. */
  error?: string;
}

function childEnv(run: EnvRun, extra: Record<string, string>) {
  // Built from scratch: an inherited TZ, LC_* or NODE_OPTIONS must not leak in.
  const env: Record<string, string> = {};
  const { PATH, SystemRoot } = process.env;
  if (PATH !== undefined) env.PATH = PATH;
  if (SystemRoot !== undefined) env.SystemRoot = SystemRoot;
  return {
    ...env,
    ...run.env,
    NODE_NO_WARNINGS: "1",
    NODE_OPTIONS: `--import=${FAKE_CLOCK_URL}`,
    ...extra,
  };
}

/** Spawns the command once per matrix run and returns the raw results. */
export function runAcrossEnvs(
  command: string,
  args: readonly string[],
  options: RunOptions = {},
): RunResult[] {
  return MATRIX.map((run) => {
    const result = spawnSync(command, args, {
      cwd: options.cwd,
      env: childEnv(run, options.env ?? {}),
      timeout: options.timeoutMs ?? 30_000,
    });
    return {
      label: run.label,
      stdout: result.stdout ?? Buffer.alloc(0),
      stderr: result.stderr ?? Buffer.alloc(0),
      status: result.status,
      signal: result.signal,
      ...(result.error ? { error: result.error.message } : {}),
    };
  });
}

export interface RunDifference {
  label: string;
  streams: ("stdout" | "stderr" | "status")[];
}

/** Pure: every run whose stdout, stderr or exit status differs from the first run. */
export function compareRuns(runs: readonly RunResult[]): RunDifference[] {
  const [first, ...rest] = runs;
  if (first === undefined) return [];
  return rest.flatMap((run) => {
    const streams: RunDifference["streams"] = [];
    if (!run.stdout.equals(first.stdout)) streams.push("stdout");
    if (!run.stderr.equals(first.stderr)) streams.push("stderr");
    if (run.status !== first.status) streams.push("status");
    return streams.length > 0 ? [{ label: run.label, streams }] : [];
  });
}

/**
 * Runs the matrix and throws unless every run spawned, exited with
 * `expectStatus` (default 0) and produced identical bytes.
 */
export function assertDeterministic(
  command: string,
  args: readonly string[],
  options: RunOptions = {},
): RunResult[] {
  const runs = runAcrossEnvs(command, args, options);
  const expectStatus = options.expectStatus ?? 0;
  const failed = runs.filter(
    (run) => run.error !== undefined || run.status !== expectStatus,
  );
  if (failed.length > 0) {
    const lines = failed.map(
      (run) =>
        `  ${run.label}: status ${String(run.status)}` +
        (run.signal ? ` signal ${run.signal}` : "") +
        (run.error ? ` error ${run.error}` : "") +
        ` (expected status ${expectStatus})`,
    );
    throw new Error(`runs did not exit as expected:\n${lines.join("\n")}`);
  }
  const differences = compareRuns(runs);
  if (differences.length > 0) {
    const lines = differences.map(
      (d) => `  ${d.label}: ${d.streams.join(", ")} differ`,
    );
    throw new Error(
      `output differs from ${runs[0]?.label ?? "the first run"}:\n${lines.join("\n")}`,
    );
  }
  return runs;
}
