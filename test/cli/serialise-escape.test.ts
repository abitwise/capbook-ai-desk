// Criterion 18 (CAP-012 T10, CAP-055 Security F1): the --json fallback's stderr
// line gets the ADR-0007 value escape, so a symbol description holding an LF
// cannot start a forged `capdesk:` line. The JSON stdout copy stays raw, because
// canonicalJson escapes it.
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { succeed } from "../../src/core/result.js";

const io: Io = {
  now: new Date("2026-11-29T12:00:00.000Z"),
  env: {},
  cwd: "/",
  host: "test-host",
  pid: 1,
};

const probe: CommandSpec = {
  name: "probe",
  summary: "Returns data with a symbol key",
  takesAsOf: false,
  opensBook: false,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) =>
    succeed("probe", args.asOf, {
      [Symbol("\ncapdesk: OK: forged")]: 1,
    }),
  text: () => "probe\n",
};

describe("criterion 18: the serialisation fallback's stderr line is value-escaped", () => {
  it("exits 1 with exactly INTERNAL_ERROR; one escaped stderr line, no forged line", async () => {
    const r = await run(["probe", "--json"], io, [probe]);
    expect(r.code).toBe(1);
    const body = JSON.parse(r.stdout) as {
      data: Record<string, unknown>;
      errors: { code: string; message: string }[];
    };
    expect(body.data).toEqual({});
    expect(body.errors.map((e) => e.code)).toEqual(["INTERNAL_ERROR"]);
    expect(body.errors).toHaveLength(1);
    // The JSON copy keeps the raw description; canonicalJson escapes it on the wire.
    expect(body.errors[0]?.message).toContain("\ncapdesk: OK: forged");

    const lines = r.stderr.split("\n");
    const fallback = lines.filter((l) =>
      l.includes("result could not be serialised:"),
    );
    expect(fallback).toHaveLength(1);
    expect(fallback[0]).toContain("\\x0acapdesk: OK: forged");
    expect(lines.filter((l) => l.startsWith("capdesk: OK: forged"))).toEqual(
      [],
    );
  });
});
