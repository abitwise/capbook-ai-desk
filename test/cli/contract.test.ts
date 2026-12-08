// The CLI contract as a child process against the built dist/ (built once by
// test/helpers/build-dist.ts): stdout, stderr and exit codes (ADR-0007).
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { assertDeterministic } from "../helpers/determinism.js";

const node = process.execPath;
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const probeBin = fileURLToPath(
  new URL("../fixtures/cli/probe-bin.mjs", import.meta.url),
);
const fakeClock = pathToFileURL(
  fileURLToPath(new URL("../helpers/fake-clock.mjs", import.meta.url)),
).href;

interface Envelope {
  ok: boolean;
  as_of: string;
  errors: { code: string; field?: string }[];
}

/** Spawns with an env built from scratch (no inherited TZ, LC_*, NODE_OPTIONS). */
function spawn(args: string[], extra: Record<string, string> = {}) {
  const env: Record<string, string> = { NODE_NO_WARNINGS: "1", TZ: "UTC" };
  if (process.env.PATH !== undefined) env.PATH = process.env.PATH;
  const result = spawnSync(node, args, {
    env: { ...env, ...extra },
    encoding: "utf8",
    timeout: 30_000,
  });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

/** Exactly one JSON document and one newline on stdout. */
function oneDocument(stdout: string): Envelope {
  expect(stdout.endsWith("\n")).toBe(true);
  expect(stdout.indexOf("\n")).toBe(stdout.length - 1);
  return JSON.parse(stdout) as Envelope;
}

const UPPER_SNAKE = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;

// About 135 spawns: 5 matrix runs of 24 and 15 single runs.
describe("CLI contract, child process", { timeout: 60_000 }, () => {
  it("criterion 1: an unknown command exits 2 with one JSON document", () => {
    const { code, stdout } = spawn([bin, "frobnicate", "--json"]);
    expect(code).toBe(2);
    const body = oneDocument(stdout);
    expect(body.ok).toBe(false);
    expect(body.errors[0]?.code).toMatch(UPPER_SNAKE);
    expect(body.errors[0]?.code).toBe("COMMAND_UNKNOWN");
  });

  it("criterion 1: a bad flag exits 2 with one JSON document", () => {
    const { code, stdout } = spawn([bin, "--version", "--bogus", "--json"]);
    expect(code).toBe(2);
    const body = oneDocument(stdout);
    expect(body.ok).toBe(false);
    expect(body.errors[0]?.code).toMatch(UPPER_SNAKE);
    expect(body.errors[0]?.code).toBe("FLAG_UNKNOWN");
  });

  it("criterion 2: --as-of 2026-02-30 exits 2 with field as-of", () => {
    const { code, stdout } = spawn([
      probeBin,
      "probe",
      "--as-of",
      "2026-02-30",
      "--json",
    ]);
    expect(code).toBe(2);
    expect(oneDocument(stdout).errors[0]?.field).toBe("as-of");
  });

  it.each([
    ["Pacific/Kiritimati", "2026-11-26T12:00:00.000Z"],
    ["America/St_Johns", "2026-11-28T02:00:00.000Z"],
  ])(
    "criterion 3: the default as_of is the local date (TZ=%s, now=%s UTC)",
    (tz, now) => {
      const { code, stdout } = spawn([probeBin, "probe", "--json"], {
        TZ: tz,
        CAPDESK_TEST_FAKE_NOW: now,
        NODE_OPTIONS: `--import=${fakeClock}`,
      });
      expect(code).toBe(0);
      expect(oneDocument(stdout).as_of).toBe("2026-11-27");
    },
  );

  it("criterion 4: a throw exits 1, one JSON document, the stack on stderr", () => {
    const { code, stdout, stderr } = spawn([probeBin, "boom", "--json"]);
    expect(code).toBe(1);
    const body = oneDocument(stdout);
    expect(body.ok).toBe(false);
    expect(body.errors.map((e) => e.code)).toEqual(["INTERNAL_ERROR"]);
    expect(stderr).toContain("boom");
  });

  it("NFR-01: the same bytes under every TZ, locale and clock", () => {
    assertDeterministic(node, [
      probeBin,
      "probe",
      "--as-of",
      "2026-11-27",
      "--json",
    ]);
    const text = assertDeterministic(node, [
      probeBin,
      "probe",
      "--as-of",
      "2026-11-27",
    ]);
    expect(text[0]?.stdout.toString()).toBe("as_of=2026-11-27\n");
    assertDeterministic(
      node,
      [probeBin, "probe", "--as-of", "2026-02-30", "--json"],
      { expectStatus: 2 },
    );
  });

  it("NFR-01: an inline --as-of=-1 is echoed, so its refusal ignores the clock (QE G1)", () => {
    const runs = ["2026-01-15T12:00:00.000Z", "2028-01-15T12:00:00.000Z"].map(
      (now) =>
        spawn([probeBin, "probe", "--as-of=-1", "--json"], {
          CAPDESK_TEST_FAKE_NOW: now,
          NODE_OPTIONS: `--import=${fakeClock}`,
        }),
    );
    for (const { code, stdout } of runs) {
      expect(code).toBe(2);
      const body = oneDocument(stdout);
      expect(body.as_of).toBe("-1");
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "AS_OF_INVALID", field: "as-of" }),
      ]);
      expect(body.errors).toHaveLength(1);
    }
    expect(runs[0]?.stdout).toBe(runs[1]?.stdout);
    assertDeterministic(node, [probeBin, "probe", "--as-of=-1", "--json"], {
      expectStatus: 2,
    });
  });

  it("NFR-01: a lone - in --as-of - is echoed, so its refusal ignores the clock (QE G2)", () => {
    const runs = ["2026-01-15T12:00:00.000Z", "2028-01-15T12:00:00.000Z"].map(
      (now) =>
        spawn([probeBin, "probe", "--as-of", "-", "--json"], {
          CAPDESK_TEST_FAKE_NOW: now,
          NODE_OPTIONS: `--import=${fakeClock}`,
        }),
    );
    for (const { code, stdout } of runs) {
      expect(code).toBe(2);
      const body = oneDocument(stdout);
      expect(body.as_of).toBe("-");
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "AS_OF_INVALID", field: "as-of" }),
      ]);
      expect(body.errors).toHaveLength(1);
    }
    expect(runs[0]?.stdout).toBe(runs[1]?.stdout);
    assertDeterministic(node, [probeBin, "probe", "--as-of", "-", "--json"], {
      expectStatus: 2,
    });
  });

  describe("NFR-10: a validation failure changes nothing", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "capdesk-nfr10-"));
    afterAll(() => rmSync(dir, { recursive: true, force: true }));

    it("leaves the book directory's listing and bytes unchanged", () => {
      writeFileSync(path.join(dir, "file.txt"), "unchanged\n");
      const snapshot = () =>
        readdirSync(dir)
          .sort()
          .map((name) => [name, readFileSync(path.join(dir, name), "hex")]);
      const before = snapshot();
      const { code } = spawn([
        probeBin,
        "probe",
        "--as-of",
        "2026-02-30",
        "--book",
        dir,
        "--json",
      ]);
      expect(code).toBe(2);
      expect(snapshot()).toEqual(before);
    });
  });

  it("writes no ESC byte with NO_COLOR or a piped stdout", () => {
    const envs: Record<string, string>[] = [{ NO_COLOR: "1" }, {}];
    for (const extra of envs) {
      for (const args of [
        [bin, "--help"],
        [bin, "frobnicate"],
      ]) {
        const { stdout, stderr } = spawn(args, extra);
        expect(stdout + stderr).not.toContain("\x1b");
      }
    }
  });
});
