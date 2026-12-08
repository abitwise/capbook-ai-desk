import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  MATRIX,
  assertDeterministic,
  compareRuns,
  runAcrossEnvs,
  type RunResult,
} from "../helpers/determinism.js";

const fixture = (name: string) =>
  fileURLToPath(
    new URL(`../fixtures/determinism/${name}.mjs`, import.meta.url),
  );
const node = process.execPath;

function messageOf(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("expected a throw");
}

// About 265 spawns in this file (11 matrix runs of 24, one a missing command).
describe("determinism helper (criterion 5)", { timeout: 60_000 }, () => {
  it("has 24 labelled runs: 3 TZ x 4 locales x 2 clocks", () => {
    expect(MATRIX).toHaveLength(24);
    expect(new Set(MATRIX.map((run) => run.label)).size).toBe(24);
    expect(MATRIX[0]?.label).toBe(
      "TZ=UTC LANG=en_US.UTF-8 now=2026-01-15T12:00:00.000Z",
    );
  });

  it("passes for a deterministic command after 24 runs", () => {
    const runs = assertDeterministic(node, [fixture("stable")]);
    expect(runs).toHaveLength(24);
    expect(runs[0]?.stdout.toString()).toBe("stable output\n");
  });

  it("fails for a command that prints the time, naming the 2028 runs", () => {
    const runs = runAcrossEnvs(node, [fixture("clock")]);
    // The fake is live, not the real clock.
    expect(runs[0]?.stdout.toString()).toBe("2026-01-15T12:00:00.000Z\n");

    const message = messageOf(() =>
      assertDeterministic(node, [fixture("clock")]),
    );
    const later = MATRIX.filter((run) => run.label.includes("now=2028"));
    expect(later).toHaveLength(12);
    for (const run of later) expect(message).toContain(`${run.label}: stdout`);
    expect(message).not.toContain("now=2026-01-15T12:00:00.000Z: stdout");
  });

  it("proves the TZ axis is live", () => {
    expect(messageOf(() => assertDeterministic(node, [fixture("tz")]))).toMatch(
      /TZ=Pacific\/Kiritimati \S+ \S+: stdout/,
    );
  });

  it("proves the locale axis is live", () => {
    expect(
      messageOf(() => assertDeterministic(node, [fixture("locale")])),
    ).toMatch(/LANG=de_DE\.UTF-8 \S+: stdout/);
  });

  it("fails for nondeterminism no matrix axis causes (repeat runs catch it)", () => {
    // Math.random is not faked; each run is a fresh process, so all 11 later runs differ.
    const message = messageOf(() =>
      assertDeterministic(node, [
        "-e",
        "process.stdout.write(String(Math.random()))",
      ]),
    );
    for (const run of MATRIX.slice(1)) {
      expect(message).toContain(`${run.label}: stdout`);
    }
  });

  it("fails when every run exits with the same unexpected status", () => {
    const message = messageOf(() =>
      assertDeterministic(node, ["-e", "process.exit(3)"]),
    );
    expect(message).toContain("status 3");
    expect(message).toContain("(expected status 0)");
  });

  it("passes an expected non-zero status when it is the same everywhere", () => {
    const runs = assertDeterministic(node, ["-e", "process.exit(3)"], {
      expectStatus: 3,
    });
    expect(runs.every((run) => run.status === 3)).toBe(true);
  });

  it("fails when the command does not exist", () => {
    expect(
      messageOf(() => assertDeterministic("capdesk-no-such-command-5f2a", [])),
    ).toContain("ENOENT");
  });

  it("fails on a timeout", () => {
    const message = messageOf(() =>
      assertDeterministic(node, ["-e", "setTimeout(() => {}, 10000)"], {
        timeoutMs: 200,
      }),
    );
    expect(message).toContain("ETIMEDOUT");
  });

  it("makes the preloaded child exit non-zero for a bad fake time", () => {
    const runs = runAcrossEnvs(node, [fixture("stable")], {
      env: { CAPDESK_TEST_FAKE_NOW: "not-a-date" },
    });
    for (const run of runs) {
      expect(run.status).not.toBe(0);
      expect(run.stderr.toString()).toContain("not a date: not-a-date");
    }
  });

  describe("child env", () => {
    const saved = { ...process.env };
    afterEach(() => {
      process.env = { ...saved };
    });

    it("is built from scratch, so parent TZ, LC_* and NODE_OPTIONS do not leak", () => {
      process.env.LC_TIME = "de_DE.UTF-8";
      process.env.TZ = "Asia/Tokyo";
      process.env.NODE_OPTIONS = "--no-deprecation";
      process.env.CAPDESK_LEAK_PROBE = "1";
      const runs = runAcrossEnvs(node, [
        "-e",
        "process.stdout.write(JSON.stringify(process.env))",
      ]);
      const env = JSON.parse(runs[0]?.stdout.toString() ?? "{}") as Record<
        string,
        string
      >;
      expect(env.LC_TIME).toBeUndefined();
      expect(env.CAPDESK_LEAK_PROBE).toBeUndefined();
      expect(env.TZ).toBe("UTC");
      expect(env.NODE_OPTIONS).toMatch(/^--import=file:\/\/.*fake-clock\.mjs$/);
      expect(env.LANG).toBe("en_US.UTF-8");
      expect(env.LC_ALL).toBe("en_US.UTF-8");
    });
  });
});

// CAP-005 QE gap 3: the routes beyond Date.now and new Date() follow the fake too.
describe("fake clock routes (CAP-006 T8)", { timeout: 60_000 }, () => {
  const expected = (year: string) => {
    const yy = year.slice(2);
    const temporal = "Temporal" in globalThis;
    return [
      `${year}-01-15T12:00:00.000Z`,
      `1/15/${yy}`,
      year,
      ...(temporal
        ? [`${year}-01-15T12:00:00Z`, `${year}-01-15`]
        : ["no-temporal"]),
    ].join("\n");
  };

  it("fakes the constructor, Intl no-argument and Temporal.Now routes", () => {
    const runs = runAcrossEnvs(node, [fixture("clock-routes")]);
    expect(runs[0]?.stdout.toString()).toBe(`${expected("2026")}\n`);
  });

  it("each of the 24 runs prints the values of its own fake clock", () => {
    const runs = runAcrossEnvs(node, [fixture("clock-routes")]);
    expect(runs).toHaveLength(24);
    for (const run of runs) {
      const year = run.label.includes("now=2028") ? "2028" : "2026";
      expect({ label: run.label, out: run.stdout.toString() }).toEqual({
        label: run.label,
        out: `${expected(year)}\n`,
      });
    }
  });

  it("leaves an explicit Intl argument untouched", () => {
    const runs = runAcrossEnvs(node, [
      "-e",
      'process.stdout.write(new Intl.DateTimeFormat("en-US", {timeZone: "UTC"}).format(new Date(Date.UTC(2020, 0, 2))))',
    ]);
    expect(runs.map((run) => run.stdout.toString())).toEqual(
      Array.from({ length: 24 }, () => "1/2/2020"),
    );
  });
});

describe("compareRuns", () => {
  const run = (label: string, stdout: string, stderr = "", status = 0) =>
    ({
      label,
      stdout: Buffer.from(stdout),
      stderr: Buffer.from(stderr),
      status,
      signal: null,
    }) satisfies RunResult;

  it("returns every run that differs from the first and which streams differ", () => {
    expect(
      compareRuns([
        run("a", "x"),
        run("b", "x"),
        run("c", "y"),
        run("d", "x", "warn", 1),
      ]),
    ).toEqual([
      { label: "c", streams: ["stdout"] },
      { label: "d", streams: ["stderr", "status"] },
    ]);
  });

  it("returns nothing for no runs or identical runs", () => {
    expect(compareRuns([])).toEqual([]);
    expect(compareRuns([run("a", "x"), run("b", "x")])).toEqual([]);
  });
});
