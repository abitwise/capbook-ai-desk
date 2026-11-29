import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { CommandArgs, CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { fail, succeed } from "../../src/core/result.js";

const pkg = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
) as { version: string };

const io: Io = {
  now: new Date(2026, 10, 27, 23, 59),
  env: {},
  cwd: "/x",
  host: "test-host",
  pid: 1,
};

interface Envelope {
  ok: boolean;
  command: string;
  as_of: string;
  data: Record<string, unknown>;
  errors: { code: string; field?: string; message: string }[];
  warnings: unknown[];
}

/** Runs with --json and checks stdout is exactly one JSON document plus a newline. */
async function runJson(argv: string[], registry?: CommandSpec[]) {
  const result = await run([...argv, "--json"], io, registry);
  expect(result.stdout.endsWith("\n")).toBe(true);
  expect(result.stdout.indexOf("\n")).toBe(result.stdout.length - 1);
  return { ...result, body: JSON.parse(result.stdout) as Envelope };
}

/** A test command; `calls` records each handler call. */
function probe(
  name: string,
  extra: Partial<CommandSpec> = {},
): CommandSpec & { calls: CommandArgs[] } {
  const calls: CommandArgs[] = [];
  return {
    name,
    summary: `probe ${name}`,
    takesAsOf: true,
    opensBook: false,
    mutates: false,
    options: {},
    positionals: { min: 0, max: 0 },
    run: (args) => {
      calls.push(args);
      return succeed(name, args.asOf, { as_of: args.asOf });
    },
    text: (result) => `as_of=${String(result.data.as_of)}\n`,
    ...extra,
    calls,
  };
}

describe("capdesk cli (CAP-001 behaviour)", () => {
  it("prints the package version for --version", async () => {
    expect(await run(["--version"], io)).toEqual({
      code: 0,
      stdout: `${pkg.version}\n`,
      stderr: "",
    });
  });

  it("prints usage with no commands for --help", async () => {
    // An explicit empty registry: the default one holds init since CAP-007.
    const result = await run(["--help"], io, []);
    expect(result.code).toBe(0);
    expect(result.stdout).toMatch(/^Usage: capdesk/m);
    expect(result.stdout).toContain("No commands yet.");
  });

  it("prints help with no arguments", async () => {
    expect(await run([], io)).toEqual(await run(["--help"], io));
  });

  it("exits 2 and names an unknown option", async () => {
    const result = await run(["--bogus"], io);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("--bogus");
  });

  it("exits 2 on a positional argument", async () => {
    const result = await run(["book"], io);
    expect(result.code).toBe(2);
    expect(result.stderr).toContain("COMMAND_UNKNOWN");
    expect(result.stderr).toContain("book");
  });
});

describe("envelope and globals (ADR-0007)", () => {
  it("--version --json gives the envelope with the version", async () => {
    const { code, body } = await runJson(["--version"]);
    expect(code).toBe(0);
    expect(body).toEqual({
      ok: true,
      command: "version",
      as_of: "2026-11-27",
      data: { version: pkg.version },
      errors: [],
      warnings: [],
    });
  });

  it("--help --json lists the registry's commands in code-unit order", async () => {
    const { body } = await runJson(["--help"], [probe("b"), probe("a")]);
    expect(body.command).toBe("help");
    expect(body.data.commands).toEqual([
      { name: "a", summary: "probe a" },
      { name: "b", summary: "probe b" },
    ]);
    const text = await run(["--help"], io, [probe("run start"), probe("a")]);
    expect(text.stdout).toContain("Commands:\n  a          probe a\n");
    expect(text.stdout).toContain("  run start  probe run start\n");
  });

  it("defaults as_of to the local date of now, not UTC", async () => {
    const p = probe("p");
    const { body } = await runJson(["p"], [p]);
    expect(body.as_of).toBe("2026-11-27");
    expect(p.calls[0]?.asOf).toBe("2026-11-27");
    expect(p.calls[0]?.now).toBe(io.now.toISOString());
    expect(p.calls[0]?.profile).toBe("interactive");
  });

  it("passes a valid --as-of and --profile readonly to the handler", async () => {
    const p = probe("p");
    const { code, body } = await runJson(
      ["p", "--as-of", "2024-02-29", "--profile", "readonly"],
      [p],
    );
    expect(code).toBe(0);
    expect(body.as_of).toBe("2024-02-29");
    expect(p.calls[0]?.profile).toBe("readonly");
  });

  it("refuses --as-of on a command that does not take it", async () => {
    const { code, body } = await runJson([
      "--version",
      "--as-of",
      "2026-11-27",
    ]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "FLAG_NOT_APPLICABLE", field: "as-of" }),
    ]);
  });

  it("refuses a date that is not on the calendar", async () => {
    const p = probe("p");
    const { code, body } = await runJson(["p", "--as-of", "2026-02-30"], [p]);
    expect(code).toBe(2);
    expect(body.ok).toBe(false);
    // Echoed as given, so the refusal does not depend on the clock.
    expect(body.as_of).toBe("2026-02-30");
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "AS_OF_INVALID", field: "as-of" }),
    ]);
    expect(p.calls).toHaveLength(0);
  });

  it("refuses --profile monitor in M0", async () => {
    const { code, body } = await runJson(["--version", "--profile", "monitor"]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "PROFILE_INVALID", field: "profile" }),
    ]);
  });

  it("reports both stage-4 errors together", async () => {
    const { body } = await runJson(
      ["p", "--as-of", "x", "--profile", "monitor"],
      [probe("p")],
    );
    expect(body.errors.map((e) => e.code)).toEqual([
      "AS_OF_INVALID",
      "PROFILE_INVALID",
    ]);
  });

  it("resolves --book against the working directory, default the directory itself", async () => {
    const p = probe("p");
    await run(["p", "--book", "sub"], io, [p]);
    await run(["p"], io, [p]);
    await run(["p", "--book", "/abs"], io, [p]);
    expect(p.calls.map((c) => c.book)).toEqual([
      path.resolve("/x", "sub"),
      path.resolve("/x"),
      path.resolve("/abs"),
    ]);
  });

  it("--as-of with no value is FLAG_VALUE_INVALID and still one JSON document", async () => {
    const { code, body } = await runJson(["--version", "--as-of"]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "FLAG_VALUE_INVALID", field: "as-of" }),
    ]);
  });

  it("--json=x is FLAG_VALUE_INVALID on json, and stays text mode", async () => {
    const result = await run(["--version", "--json=x"], io);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("FLAG_VALUE_INVALID");
    expect(result.stderr).toContain("field: json");
  });

  it("an empty --book is FLAG_VALUE_INVALID", async () => {
    const { code, body } = await runJson(["--version", "--book", ""]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "FLAG_VALUE_INVALID", field: "book" }),
    ]);
  });

  it("--json after -- is a positional, not the json switch", async () => {
    const result = await run(["p", "--", "--json"], io, [probe("p")]);
    expect(result.code).toBe(2);
    expect(result.stderr).toContain("ARGUMENT_UNEXPECTED");
  });
});

describe("command resolution and arity", () => {
  it("resolves a multi-word name and refuses its first word alone", async () => {
    const reg = [probe("run start"), probe("other")];
    const ok = await runJson(["run", "start"], reg);
    expect(ok.code).toBe(0);
    expect(ok.body.command).toBe("run start");
    const bad = await runJson(["run"], reg);
    expect(bad.code).toBe(2);
    expect(bad.body.command).toBe("run");
    expect(bad.body.errors[0]?.code).toBe("COMMAND_UNKNOWN");
    expect(JSON.stringify(bad.body.errors[0])).toContain("run start, other");
  });

  it("prefers the longest matching name", async () => {
    const short = probe("run");
    const long = probe("run start");
    await run(["run", "start"], io, [short, long]);
    expect(long.calls).toHaveLength(1);
    expect(short.calls).toHaveLength(0);
  });

  it("checks positional arity", async () => {
    const reg = [probe("p", { positionals: { min: 1, max: 2 } })];
    expect((await runJson(["p"], reg)).body.errors[0]?.code).toBe(
      "ARGUMENT_MISSING",
    );
    expect(
      (await runJson(["p", "a", "b", "c"], reg)).body.errors[0]?.code,
    ).toBe("ARGUMENT_UNEXPECTED");
    const ok = probe("q", { positionals: { min: 1, max: 1 } });
    await run(["q", "file.yaml"], io, [ok]);
    expect(ok.calls[0]?.positionals).toEqual(["file.yaml"]);
  });

  it("refuses a command flag value placed before the command words", async () => {
    const reg = [
      probe("run start", { options: { workflow: { type: "string" } } }),
    ];
    const { body } = await runJson(["run", "--workflow", "start"], reg);
    expect(body.errors[0]?.code).toBe("COMMAND_UNKNOWN");
  });

  it("names the flag of a short unknown option", async () => {
    const { body } = await runJson(["--version", "-x"]);
    expect(body.errors[0]).toEqual(
      expect.objectContaining({ code: "FLAG_UNKNOWN", field: "x" }),
    );
  });

  it("passes the command's own flags without the globals", async () => {
    const p = probe("p", {
      options: { date: { type: "string" }, dry: { type: "boolean" } },
    });
    await run(["p", "--date", "d", "--dry", "--book", "b", "--json"], io, [p]);
    expect(p.calls[0]?.flags).toEqual({ date: "d", dry: true });
  });
});

describe("handler failures (ADR-0007 exit 1)", () => {
  it("unserialisable data gives one INTERNAL_ERROR document with empty data", async () => {
    const p = probe("p", {
      run: (args) => succeed("p", args.asOf, { x: 0.1 }),
    });
    const { code, body, stderr } = await runJson(["p"], [p]);
    expect(code).toBe(1);
    expect(body.ok).toBe(false);
    expect(body.data).toEqual({});
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "INTERNAL_ERROR" }),
    ]);
    expect(stderr).toContain("not a safe integer");
  });

  it("a throw gives INTERNAL_ERROR with the stack on stderr", async () => {
    const p = probe("p", {
      run: () => {
        throw new Error("boom");
      },
    });
    const { code, body, stderr } = await runJson(["p"], [p]);
    expect(code).toBe(1);
    expect(body.command).toBe("p");
    expect(body.errors).toEqual([{ code: "INTERNAL_ERROR", message: "boom" }]);
    expect(stderr).toContain("Error: boom");
  });

  it("a rejected promise and a throwing text renderer are INTERNAL_ERROR too", async () => {
    const asyncThrow = probe("a", {
      run: () => Promise.reject(new Error("later")),
    });
    expect((await run(["a"], io, [asyncThrow])).code).toBe(1);
    const badText = probe("t", {
      text: () => {
        throw new Error("render");
      },
    });
    const result = await run(["t"], io, [badText]);
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("capdesk: INTERNAL_ERROR: render");
  });

  it("text-mode failure: code and field on stderr, empty stdout, no ESC", async () => {
    const result = await run(["p", "--as-of", "\x1b[31m"], io, [probe("p")]);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("capdesk: AS_OF_INVALID:");
    expect(result.stderr).toContain("(field: as-of)");
    expect(result.stderr).toContain("\\x1b[31m");
    expect(result.stdout + result.stderr).not.toContain("\x1b");
  });

  it("text mode prints warnings, file, line and hint", async () => {
    const p = probe("p", {
      run: (args) =>
        succeed("p", args.asOf, { as_of: args.asOf }, [
          { code: "DISPATCH_FORCED", message: "forced", hint: "h" },
        ]),
    });
    const ok = await run(["p"], io, [p]);
    expect(ok.code).toBe(0);
    expect(ok.stdout).toBe("as_of=2026-11-27\n");
    expect(ok.stderr).toBe("capdesk: DISPATCH_FORCED: forced\n  hint: h\n");
    const f = probe("f", {
      run: (args) =>
        fail("f", args.asOf, [
          { code: "CONFIG_INVALID", message: "bad", file: "c.yaml", line: 3 },
        ]),
    });
    expect((await run(["f"], io, [f])).stderr).toBe(
      "capdesk: CONFIG_INVALID: bad (file: c.yaml, line: 3)\n",
    );
  });
});

describe("a thrown value that cannot be read (QE N6)", () => {
  const UNREADABLE = "a thrown value could not be read";

  /** An Error whose `key` getter throws the error itself. */
  function hostileError(key: "message" | "stack"): Error {
    const err = new Error("readable message");
    Object.defineProperty(err, key, {
      get(): never {
        throw err;
      },
    });
    return err;
  }

  /** A non-Error whose toString throws the value itself. */
  function hostileValue(): unknown {
    const value: unknown = {
      toString(): string {
        throw value;
      },
    };
    return value;
  }

  it("a throwing message getter: one INTERNAL_ERROR document with the fixed message", async () => {
    const p = probe("p", {
      run: () => {
        throw hostileError("message");
      },
    });
    const { code, body } = await runJson(["p"], [p]);
    expect(code).toBe(1);
    expect(body.ok).toBe(false);
    expect(body.data).toEqual({});
    expect(body.errors).toEqual([
      { code: "INTERNAL_ERROR", message: UNREADABLE },
    ]);
  });

  it("a throwing stack getter: INTERNAL_ERROR with the message, the message on stderr", async () => {
    const p = probe("p", {
      run: () => {
        throw hostileError("stack");
      },
    });
    const { code, body, stderr } = await runJson(["p"], [p]);
    expect(code).toBe(1);
    expect(body.errors).toEqual([
      { code: "INTERNAL_ERROR", message: "readable message" },
    ]);
    expect(stderr).toContain("readable message");
  });

  it("a thrown value whose toString throws: one INTERNAL_ERROR document with the fixed message", async () => {
    const p = probe("p", {
      run: () => {
        throw hostileValue();
      },
    });
    const { code, body } = await runJson(["p"], [p]);
    expect(code).toBe(1);
    expect(body.errors).toEqual([
      { code: "INTERNAL_ERROR", message: UNREADABLE },
    ]);
  });

  it("text mode, a throwing message getter: empty stdout, INTERNAL_ERROR on stderr", async () => {
    const p = probe("p", {
      run: () => {
        throw hostileError("message");
      },
    });
    const result = await run(["p"], io, [p]);
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("capdesk: INTERNAL_ERROR:");
  });

  it("a data getter that throws such a value: the serialisation fallback gives one document, data {}", async () => {
    const thrown = hostileValue();
    const p = probe("p", {
      run: (args) =>
        succeed("p", args.asOf, {
          get x(): unknown {
            throw thrown;
          },
        }),
    });
    const { code, body } = await runJson(["p"], [p]);
    expect(code).toBe(1);
    expect(body.ok).toBe(false);
    expect(body.data).toEqual({});
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "INTERNAL_ERROR" }),
    ]);
    expect(body.errors[0]?.message).toContain(UNREADABLE);
  });
});

describe("required flags (criterion 6, ADR-0007 gf-arch10)", () => {
  const probeDate = () =>
    probe("probe-date", {
      options: { date: { type: "string" } },
      requiredFlags: ["date"],
      run: (args) => {
        probeDateCalls.push(args);
        return succeed("probe-date", args.asOf, { date: args.flags.date });
      },
    });
  let probeDateCalls: CommandArgs[] = [];

  it("without --date: exactly 1 FLAG_MISSING, field date, handler not called", async () => {
    probeDateCalls = [];
    const { code, body } = await runJson(["probe-date"], [probeDate()]);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toEqual(
      expect.objectContaining({ code: "FLAG_MISSING", field: "date" }),
    );
    expect(probeDateCalls).toHaveLength(0);
  });

  it("--date with no value and --date= are FLAG_VALUE_INVALID, never FLAG_MISSING", async () => {
    for (const argv of [
      ["probe-date", "--date"],
      ["probe-date", "--date="],
    ]) {
      const { code, body } = await runJson(argv, [probeDate()]);
      expect(code).toBe(2);
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "FLAG_VALUE_INVALID", field: "date" }),
      ]);
    }
  });

  it("--date 2026-11-27 succeeds", async () => {
    probeDateCalls = [];
    const { code, body } = await runJson(
      ["probe-date", "--date", "2026-11-27"],
      [probeDate()],
    );
    expect(code).toBe(0);
    expect(body.ok).toBe(true);
    expect(body.data).toEqual({ date: "2026-11-27" });
    expect(probeDateCalls).toHaveLength(1);
  });

  const probeTwo = (requiredFlags: string[]) =>
    probe("probe-two", {
      options: { date: { type: "string" }, currency: { type: "string" } },
      requiredFlags,
    });

  it("reports every missing flag in the declared order", async () => {
    const both = await runJson(["probe-two"], [probeTwo(["date", "currency"])]);
    expect(both.code).toBe(2);
    expect(both.body.errors.map((e) => [e.code, e.field])).toEqual([
      ["FLAG_MISSING", "date"],
      ["FLAG_MISSING", "currency"],
    ]);
    const flipped = await runJson(
      ["probe-two"],
      [probeTwo(["currency", "date"])],
    );
    expect(flipped.body.errors.map((e) => e.field)).toEqual([
      "currency",
      "date",
    ]);
    const one = await runJson(
      ["probe-two", "--date", "2026-11-27"],
      [probeTwo(["date", "currency"])],
    );
    expect(one.body.errors).toEqual([
      expect.objectContaining({ code: "FLAG_MISSING", field: "currency" }),
    ]);
  });

  describe("before any book check", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "capdesk-not-a-book-"));
    afterAll(() => rmSync(dir, { recursive: true, force: true }));
    const calls: CommandArgs[] = [];
    const probeBook = probe("probe-book", {
      options: { date: { type: "string" } },
      requiredFlags: ["date"],
      // Stands in for CAP-007's NOT_A_BOOK check.
      run: (args) => {
        calls.push(args);
        return fail("probe-book", args.asOf, [
          { code: "NOT_A_BOOK", message: `not a book: ${args.book}` },
        ]);
      },
    });

    it("FLAG_MISSING wins over NOT_A_BOOK; with --date the handler runs", async () => {
      const missing = await runJson(["probe-book", "--book", dir], [probeBook]);
      expect(missing.body.errors.map((e) => e.code)).toEqual(["FLAG_MISSING"]);
      expect(calls).toHaveLength(0);
      const given = await runJson(
        ["probe-book", "--book", dir, "--date", "2026-11-27"],
        [probeBook],
      );
      expect(given.code).toBe(2);
      expect(given.body.errors.map((e) => e.code)).toEqual(["NOT_A_BOOK"]);
      expect(calls).toHaveLength(1);
    });
  });

  it("stage order: FLAG_MISSING before AS_OF_INVALID, FLAG_UNKNOWN before FLAG_MISSING", async () => {
    const badDate = await runJson(
      ["probe-date", "--as-of", "2026-02-30"],
      [probeDate()],
    );
    expect(badDate.body.errors.map((e) => e.code)).toEqual(["FLAG_MISSING"]);
    const bogus = await runJson(["probe-date", "--bogus"], [probeDate()]);
    expect(bogus.body.errors.map((e) => e.code)).toEqual(["FLAG_UNKNOWN"]);
    expect(bogus.body.errors[0]?.field).toBe("bogus");
  });
});

/** Runs with --json at a given clock; stdout is exactly one JSON document. */
async function runJsonAt(now: Date, argv: string[], registry?: CommandSpec[]) {
  const result = await run([...argv, "--json"], { ...io, now }, registry);
  expect(result.stdout.endsWith("\n")).toBe(true);
  expect(result.stdout.indexOf("\n")).toBe(result.stdout.length - 1);
  return { ...result, body: JSON.parse(result.stdout) as Envelope };
}

describe("as_of echo of a given --as-of (QE G1, NFR-01)", () => {
  // Two clocks with different local dates: an echoed value ignores them.
  const clocks = [
    { now: io.now, date: "2026-11-27" },
    { now: new Date(2028, 0, 15, 12, 0), date: "2028-01-15" },
  ];

  it.each(clocks)(
    "probe --as-of=-1: AS_OF_INVALID, as_of -1 (local $date)",
    async ({ now }) => {
      const { code, body } = await runJsonAt(
        now,
        ["probe", "--as-of=-1"],
        [probe("probe")],
      );
      expect(code).toBe(2);
      expect(body.as_of).toBe("-1");
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "AS_OF_INVALID", field: "as-of" }),
      ]);
    },
  );

  it.each(clocks)(
    "--version --as-of=-1: FLAG_NOT_APPLICABLE, as_of -1 (local $date)",
    async ({ now }) => {
      const { code, body } = await runJsonAt(now, ["--version", "--as-of=-1"]);
      expect(code).toBe(2);
      expect(body.as_of).toBe("-1");
      expect(body.errors).toEqual([
        expect.objectContaining({
          code: "FLAG_NOT_APPLICABLE",
          field: "as-of",
        }),
      ]);
    },
  );

  it.each(clocks)(
    "the last --as-of is echoed (local $date)",
    async ({ now }) => {
      const { body } = await runJsonAt(
        now,
        ["probe", "--as-of=2026-02-30", "--as-of=-1"],
        [probe("probe")],
      );
      expect(body.as_of).toBe("-1");
    },
  );

  it.each(clocks)(
    "probe --as-of -1: FLAG_VALUE_INVALID, as_of the local date $date",
    async ({ now, date }) => {
      const { code, body } = await runJsonAt(
        now,
        ["probe", "--as-of", "-1"],
        [probe("probe")],
      );
      expect(code).toBe(2);
      expect(body.as_of).toBe(date);
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "FLAG_VALUE_INVALID", field: "as-of" }),
      ]);
    },
  );

  it.each(clocks)(
    "probe --as-of --json: FLAG_VALUE_INVALID, as_of the local date $date, never --json",
    async ({ now, date }) => {
      const { code, body } = await runJsonAt(
        now,
        ["probe", "--as-of"],
        [probe("probe")],
      );
      expect(code).toBe(2);
      expect(body.as_of).toBe(date);
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "FLAG_VALUE_INVALID", field: "as-of" }),
      ]);
    },
  );

  it.each(clocks)(
    "probe --as-of=: FLAG_VALUE_INVALID, as_of empty (local $date)",
    async ({ now }) => {
      const { code, body } = await runJsonAt(
        now,
        ["probe", "--as-of="],
        [probe("probe")],
      );
      expect(code).toBe(2);
      expect(body.as_of).toBe("");
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "FLAG_VALUE_INVALID", field: "as-of" }),
      ]);
    },
  );

  it.each(clocks)(
    "no regression: a separate value is still echoed and a valid one passes (local $date)",
    async ({ now }) => {
      const refused = await runJsonAt(
        now,
        ["probe", "--as-of", "2026-02-30"],
        [probe("probe")],
      );
      expect(refused.code).toBe(2);
      expect(refused.body.as_of).toBe("2026-02-30");
      const ok = await runJsonAt(
        now,
        ["probe", "--as-of", "2026-11-27"],
        [probe("probe")],
      );
      expect(ok.code).toBe(0);
      expect(ok.body.as_of).toBe("2026-11-27");
    },
  );

  // QE G2: parseArgs takes a lone "-" as a value (it is option-like only when
  // longer than one character), so `--as-of -` is echoed too.
  it.each(clocks)(
    "probe --as-of -: AS_OF_INVALID, as_of - (local $date)",
    async ({ now }) => {
      const { code, body } = await runJsonAt(
        now,
        ["probe", "--as-of", "-"],
        [probe("probe")],
      );
      expect(code).toBe(2);
      expect(body.as_of).toBe("-");
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "AS_OF_INVALID", field: "as-of" }),
      ]);
    },
  );

  it.each(clocks)(
    "--version --as-of -: FLAG_NOT_APPLICABLE, as_of - (local $date)",
    async ({ now }) => {
      const { code, body } = await runJsonAt(now, [
        "--version",
        "--as-of",
        "-",
      ]);
      expect(code).toBe(2);
      expect(body.as_of).toBe("-");
      expect(body.errors).toEqual([
        expect.objectContaining({
          code: "FLAG_NOT_APPLICABLE",
          field: "as-of",
        }),
      ]);
    },
  );

  it.each(clocks)(
    "a lone - as the last --as-of is echoed (local $date)",
    async ({ now }) => {
      const { body } = await runJsonAt(
        now,
        ["probe", "--as-of", "2026-02-30", "--as-of", "-"],
        [probe("probe")],
      );
      expect(body.as_of).toBe("-");
    },
  );

  it.each(clocks)(
    "probe --as-of - --book -x: FLAG_VALUE_INVALID on book, not as-of (local $date)",
    async ({ now }) => {
      const { code, body } = await runJsonAt(
        now,
        ["probe", "--as-of", "-", "--book", "-x"],
        [probe("probe")],
      );
      expect(code).toBe(2);
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "FLAG_VALUE_INVALID", field: "book" }),
      ]);
    },
  );
});

describe("handler-result guard (QE N3, Security/NFR S1)", () => {
  /** A probe "p" whose handler returns `make(asOf)` unchecked. */
  const returning = (make: (asOf: string) => unknown, extra = {}) =>
    probe("p", {
      run: ((args: CommandArgs) => make(args.asOf)) as CommandSpec["run"],
      ...extra,
    });
  const envelope = (asOf: string) => ({
    ok: true,
    command: "p",
    as_of: asOf,
    data: {},
    errors: [] as unknown[],
    warnings: [] as unknown[],
  });
  const withError = (asOf: string, error: unknown) => ({
    ...envelope(asOf),
    ok: false,
    errors: [error],
  });
  const toStringCode = { toString: () => "INTERNAL_ERROR" };

  // [case, handler result, a string of the bad value that must not reach stdout]
  const cases: [string, (asOf: string) => unknown, string?][] = [
    ["ok:false with no error", (a) => ({ ...envelope(a), ok: false })],
    ["undefined", () => undefined],
    [
      "an unregistered error code",
      (a) => withError(a, { code: "NOT_REGISTERED", message: "m" }),
      "NOT_REGISTERED",
    ],
    [
      "a warning code in errors",
      (a) => withError(a, { code: "DISPATCH_FORCED", message: "m" }),
      "DISPATCH_FORCED",
    ],
    ["data null", (a) => ({ ...envelope(a), data: null })],
    ["data an array", (a) => ({ ...envelope(a), data: [1] })],
    [
      "an extra top-level key",
      (a) => ({ ...envelope(a), secret: "s3cret-value" }),
      "s3cret-value",
    ],
    ["another command", (a) => ({ ...envelope(a), command: "other" }), "other"],
    [
      "another as_of",
      (a) => ({ ...envelope(a), as_of: "1999-01-01" }),
      "1999-01-01",
    ],
    [
      "an error with no message",
      (a) => withError(a, { code: "CONFIG_INVALID" }),
      "CONFIG_INVALID",
    ],
    [
      'error code "toString"',
      (a) => withError(a, { code: "toString", message: "m" }),
      "toString",
    ],
    [
      'error code "__proto__"',
      (a) => withError(a, { code: "__proto__", message: "m" }),
      "__proto__",
    ],
    [
      "an object error code that coerces to INTERNAL_ERROR",
      (a) => withError(a, { code: toStringCode, message: "m" }),
    ],
    [
      "field 5",
      (a) => withError(a, { code: "CONFIG_INVALID", message: "m", field: 5 }),
      "CONFIG_INVALID",
    ],
    [
      "line 1.5",
      (a) => withError(a, { code: "CONFIG_INVALID", message: "m", line: 1.5 }),
      "1.5",
    ],
    [
      "an error entry with an extra key",
      (a) =>
        withError(a, { code: "CONFIG_INVALID", message: "m", extra: "x9x" }),
      "x9x",
    ],
    [
      "a warning entry that is not a plain object",
      (a) => ({ ...envelope(a), warnings: ["DISPATCH_FORCED"] }),
      "DISPATCH_FORCED",
    ],
  ];

  it.each(cases)(
    "%s: exit 1, exactly INTERNAL_ERROR, one JSON document",
    async (_, make, marker) => {
      const { code, body, stdout } = await runJson(["p"], [returning(make)]);
      expect(code).toBe(1);
      expect(body.ok).toBe(false);
      expect(body.command).toBe("p");
      expect(body.as_of).toBe("2026-11-27");
      expect(body.data).toEqual({});
      expect(body.errors.map((e) => e.code)).toEqual(["INTERNAL_ERROR"]);
      expect(body.errors[0]?.message).toMatch(
        /^handler returned an invalid result: /,
      );
      if (marker !== undefined) expect(stdout).not.toContain(marker);
    },
  );

  it.each(cases)(
    "%s, text mode: empty stdout, INTERNAL_ERROR on stderr",
    async (_, make) => {
      const result = await run(["p"], io, [returning(make)]);
      expect(result.code).toBe(1);
      expect(result.stdout).toBe("");
      expect(result.stderr).toContain(
        "capdesk: INTERNAL_ERROR: handler returned an invalid result: ",
      );
    },
  );

  it("reads an ok getter exactly once", async () => {
    let reads = 0;
    const flipping = returning((a) => {
      const r: Record<string, unknown> = envelope(a);
      delete r.ok;
      // false on the first read, true after: a guard that reads twice is fooled.
      return Object.defineProperty(r, "ok", {
        get: () => {
          reads += 1;
          return reads > 1;
        },
        enumerable: true,
      });
    });
    const { code, body } = await runJson(["p"], [flipping]);
    expect(reads).toBe(1);
    expect(code).toBe(1);
    expect(body.errors.map((e) => e.code)).toEqual(["INTERNAL_ERROR"]);
  });

  it.each([
    ["undefined", undefined],
    ["42", 42],
  ])(
    "text() returning %s: exit 1, INTERNAL_ERROR, empty stdout",
    async (_, value) => {
      const p = probe("p", {
        text: (() => value) as unknown as CommandSpec["text"],
      });
      const result = await run(["p"], io, [p]);
      expect(result.code).toBe(1);
      expect(result.stdout).toBe("");
      expect(result.stderr).toContain(
        "capdesk: INTERNAL_ERROR: handler returned an invalid result: text() did not return a string",
      );
    },
  );

  it("no regression: valid results pass through byte-identical", async () => {
    const warn = {
      code: "DISPATCH_FORCED",
      message: "forced",
      hint: "h",
    } as const;
    const cases: [CommandSpec, string][] = [
      [
        probe("p", {
          run: (args) => succeed("p", args.asOf, { n: 1 }, [warn]),
        }),
        '{"as_of":"2026-11-27","command":"p","data":{"n":1},"errors":[],"ok":true,"warnings":[{"code":"DISPATCH_FORCED","hint":"h","message":"forced"}]}\n',
      ],
      [
        probe("p", {
          run: (args) =>
            fail("p", args.asOf, [
              {
                code: "CONFIG_INVALID",
                message: "bad",
                file: "c.yaml",
                line: 3,
                field: "f",
                hint: "fix",
              },
            ]),
        }),
        '{"as_of":"2026-11-27","command":"p","data":{},"errors":[{"code":"CONFIG_INVALID","field":"f","file":"c.yaml","hint":"fix","line":3,"message":"bad"}],"ok":false,"warnings":[]}\n',
      ],
      [
        probe("p", {
          run: (args) => ({
            ...fail("p", args.asOf, [
              { code: "CONFIG_INVALID", message: "bad" },
            ]),
            warnings: [warn],
          }),
        }),
        '{"as_of":"2026-11-27","command":"p","data":{},"errors":[{"code":"CONFIG_INVALID","message":"bad"}],"ok":false,"warnings":[{"code":"DISPATCH_FORCED","hint":"h","message":"forced"}]}\n',
      ],
    ];
    for (const [spec, expected] of cases) {
      const result = await run(["p", "--json"], io, [spec]);
      expect(result.stdout).toBe(expected);
      expect(result.stderr).toBe("");
    }
  });
});

describe("repeated --profile: the most restrictive applies (Security/NFR S2)", () => {
  it.each([
    [["--profile", "readonly", "--profile", "interactive"], "readonly"],
    [["--profile", "interactive", "--profile", "readonly"], "readonly"],
    [["--profile=readonly", "--profile", "interactive"], "readonly"],
    [["--profile", "interactive", "--profile", "interactive"], "interactive"],
    [["--profile", "readonly"], "readonly"],
    [[], "interactive"],
  ])("probe %j: exit 0, profile %s", async (flags, expected) => {
    const p = probe("probe");
    const { code } = await runJson(["probe", ...flags], [p]);
    expect(code).toBe(0);
    expect(p.calls.map((c) => c.profile)).toEqual([expected]);
  });

  it("an invalid value is refused even when a valid one follows", async () => {
    const p = probe("probe");
    const { code, body } = await runJson(
      ["probe", "--profile", "bogus", "--profile", "readonly"],
      [p],
    );
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "PROFILE_INVALID", field: "profile" }),
    ]);
    expect(body.errors[0]?.message).toContain("bogus");
    expect(p.calls).toHaveLength(0);
  });

  it("monitor after readonly is refused in M0", async () => {
    const { code, body } = await runJson(
      ["probe", "--profile", "readonly", "--profile", "monitor"],
      [probe("probe")],
    );
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "PROFILE_INVALID", field: "profile" }),
    ]);
  });

  it("AS_OF_INVALID and PROFILE_INVALID are reported together", async () => {
    const { code, body } = await runJson(
      [
        "probe",
        "--as-of",
        "2026-02-30",
        "--profile",
        "x",
        "--profile",
        "readonly",
      ],
      [probe("probe")],
    );
    expect(code).toBe(2);
    expect(body.errors.map((e) => [e.code, e.field])).toEqual([
      ["AS_OF_INVALID", "as-of"],
      ["PROFILE_INVALID", "profile"],
    ]);
  });
});
