// QE/E2E re-review break tests for the CAP-006 fix round (ADR-0007, NFR-01):
// the as_of echo (R1, QE G1) as a property over two clocks, the handler-result
// guard (R2, Security/NFR S1) against an independent oracle, the repeated
// --profile rule (R3, Security/NFR S2) as a property, and byte identity of the
// new paths across TZ, locale and the fake clock.
import { fileURLToPath } from "node:url";
import { parseArgs, type ParseArgsOptionsConfig } from "node:util";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { CommandArgs, CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { CODES } from "../../src/core/codes.js";
import { succeed } from "../../src/core/result.js";
import { assertDeterministic } from "../helpers/determinism.js";

// Two clocks whose local dates differ in every time zone.
const ioA: Io = {
  now: new Date(2026, 0, 15, 12),
  env: {},
  cwd: "/x",
  host: "test-host",
  pid: 1,
};
const ioB: Io = {
  now: new Date(2028, 0, 15, 12),
  env: {},
  cwd: "/x",
  host: "test-host",
  pid: 1,
};
const localDate = (d: Date) =>
  `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

interface Envelope {
  ok: boolean;
  command: string;
  as_of: string;
  data: Record<string, unknown>;
  errors: { code: string; message: string; field?: string }[];
  warnings: { code: string }[];
}

function parseOne(stdout: string): Envelope {
  expect(stdout.endsWith("\n")).toBe(true);
  expect(stdout.indexOf("\n")).toBe(stdout.length - 1);
  return JSON.parse(stdout) as Envelope;
}

const spec = (name: string, extra: Partial<CommandSpec> = {}): CommandSpec => ({
  name,
  summary: `probe ${name}`,
  takesAsOf: true,
  opensBook: false,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  // Data is empty, so two runs differ only through the envelope as_of.
  run: (args) => succeed(name, args.asOf, {}),
  text: (result) => `as_of=${result.as_of}\n`,
  ...extra,
});

const REGISTRY: CommandSpec[] = [
  spec("probe", { positionals: { min: 0, max: 1 } }),
  spec("probe-date", {
    options: { date: { type: "string" } },
    requiredFlags: ["date"],
  }),
  spec("run start", {
    takesAsOf: false,
    options: { workflow: { type: "string" } },
  }),
];

// Values for --as-of in both forms.
const AS_OF_VALUES = [
  "-1",
  "--x",
  "2026-02-30",
  "2026-11-27",
  "",
  "x",
  "-1x",
  "-",
];

const argvArb = fc
  .tuple(
    fc.constantFrom(
      ["probe"],
      ["probe-date"],
      ["probe-date", "--date", "d"],
      ["run", "start"],
      ["--version"],
      ["frobnicate"],
    ),
    fc.array(
      fc
        .tuple(fc.constantFrom(...AS_OF_VALUES), fc.boolean())
        .map(([v, inline]) => (inline ? [`--as-of=${v}`] : ["--as-of", v])),
      { maxLength: 3 },
    ),
    fc.array(
      fc.constantFrom(
        ["--as-of"],
        ["--profile", "bogus"],
        ["--profile", "readonly"],
        ["--bogus"],
        ["x"],
        ["--book", "b"],
      ),
      { maxLength: 2 },
    ),
  )
  .chain(([command, asOf, noise]) =>
    fc
      .shuffledSubarray([...asOf, ...noise], {
        minLength: asOf.length + noise.length,
      })
      .map((rest) => [...command, ...rest.flat()]),
  );

describe("as_of echo over two clocks (R1, QE G1, NFR-01; QE re-review)", () => {
  it("a refusal of a given --as-of (AS_OF_INVALID, FLAG_NOT_APPLICABLE) is byte-identical under both clocks; any other difference is the default as_of only", async () => {
    await fc.assert(
      fc.asyncProperty(argvArb, async (argv) => {
        const a = await run(["--json", ...argv], ioA, REGISTRY);
        const b = await run(["--json", ...argv], ioB, REGISTRY);
        const ea = parseOne(a.stdout);
        const eb = parseOne(b.stdout);
        expect(b.code).toBe(a.code);
        const refusedAsOf = ea.errors.some(
          (e) => e.code === "AS_OF_INVALID" || e.code === "FLAG_NOT_APPLICABLE",
        );
        if (refusedAsOf) expect(b.stdout).toBe(a.stdout);
        if (a.stdout !== b.stdout) {
          expect(ea.as_of).toBe(localDate(ioA.now));
          expect(eb.as_of).toBe(localDate(ioB.now));
          expect({ ...eb, as_of: ea.as_of }).toEqual(ea);
        }
      }),
      { numRuns: 400 },
    );
  });
});

describe("repeated --profile (R3, Security/NFR S2; QE re-review)", () => {
  const VALUES = ["interactive", "readonly", "bogus", "monitor", "Readonly"];

  it("every value is checked; with none invalid the most restrictive given applies", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            value: fc.constantFrom(...VALUES),
            inline: fc.boolean(),
          }),
          { maxLength: 5 },
        ),
        async (given) => {
          const calls: CommandArgs[] = [];
          const probe = spec("probe", {
            run: (args) => {
              calls.push(args);
              return succeed("probe", args.asOf, {});
            },
          });
          const argv = given.flatMap(({ value, inline }) =>
            inline ? [`--profile=${value}`] : ["--profile", value],
          );
          const r = await run(
            ["probe", "--as-of", "2026-11-27", ...argv, "--json"],
            ioA,
            [probe],
          );
          const body = parseOne(r.stdout);
          const invalid = [
            ...new Set(
              given
                .map((g) => g.value)
                .filter((v) => v !== "interactive" && v !== "readonly"),
            ),
          ];
          if (invalid.length > 0) {
            expect(r.code).toBe(2);
            expect(calls).toHaveLength(0);
            expect(body.errors.map((e) => [e.code, e.field])).toEqual(
              invalid.map(() => ["PROFILE_INVALID", "profile"]),
            );
            invalid.forEach((v, i) =>
              expect(body.errors[i]?.message.endsWith(`: ${v}`)).toBe(true),
            );
          } else {
            expect(r.code).toBe(0);
            expect(calls).toHaveLength(1);
            expect(calls[0]?.profile).toBe(
              given.some((g) => g.value === "readonly")
                ? "readonly"
                : "interactive",
            );
          }
        },
      ),
      { numRuns: 400 },
    );
  });
});

// ---- Handler-result guard against an independent oracle (R2, S1) ----

const AS_OF = "2026-11-27";
const MARK = "QE_MARK";

const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" &&
  v !== null &&
  !Array.isArray(v) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v) as object | null);

function entryOk(e: unknown, kind: "error" | "warning"): boolean {
  if (!isPlain(e)) return false;
  const allowed = ["code", "message", "file", "line", "field", "hint"];
  if (Reflect.ownKeys(e).some((k) => !allowed.includes(k as string)))
    return false;
  const code = e.code;
  if (typeof code !== "string" || !Object.hasOwn(CODES, code)) return false;
  if (CODES[code as keyof typeof CODES].kind !== kind) return false;
  if (typeof e.message !== "string") return false;
  for (const k of ["file", "field", "hint"])
    if (Object.hasOwn(e, k) && typeof e[k] !== "string") return false;
  if (Object.hasOwn(e, "line") && !Number.isSafeInteger(e.line)) return false;
  return true;
}

function resultOk(r: Record<string, unknown>): boolean {
  const keys = ["ok", "command", "as_of", "data", "errors", "warnings"];
  if (Reflect.ownKeys(r).some((k) => !keys.includes(k as string))) return false;
  if (typeof r.ok !== "boolean") return false;
  if (r.command !== "h" || r.as_of !== AS_OF) return false;
  if (!isPlain(r.data)) return false;
  if (!Array.isArray(r.errors) || !Array.isArray(r.warnings)) return false;
  if (!r.errors.every((e) => entryOk(e, "error"))) return false;
  if (!r.warnings.every((w) => entryOk(w, "warning"))) return false;
  return r.ok === (r.errors.length === 0);
}

/** Mostly a valid value, sometimes one of the bad ones, so single faults are common. */
const mostly = (valid: unknown[], bad: unknown[]) =>
  fc.oneof(
    { weight: 8, arbitrary: fc.constantFrom(...valid) },
    { weight: 1, arbitrary: fc.constantFrom(...bad) },
  );

/** Undefined nine times in ten, else `value` (an extra key is a rare single fault). */
const rarely = (value: unknown) =>
  fc.oneof(
    { weight: 9, arbitrary: fc.constant(undefined) },
    { weight: 1, arbitrary: fc.constant(value) },
  );

const optional = (key: string, arb: fc.Arbitrary<unknown>) =>
  fc
    .option(arb, { nil: undefined, freq: 2 })
    .map((v) => (v === undefined ? {} : { [key]: v }));

const entryArb = (kind: "error" | "warning") =>
  fc
    .tuple(
      mostly(
        kind === "error"
          ? ["NOT_A_BOOK", "AS_OF_INVALID", "INTERNAL_ERROR"]
          : ["DISPATCH_FORCED"],
        [
          kind === "error" ? "DISPATCH_FORCED" : "NOT_A_BOOK",
          "toString",
          "__proto__",
          `NOPE_${MARK}`,
          5,
        ],
      ),
      mostly(["m"], [5, undefined, "absent"]),
      optional("file", mostly(["f.md"], [1])),
      optional("line", mostly([3, 0], [1.5, "3", 2 ** 53])),
      optional("field", mostly(["as-of"], [5])),
      optional("hint", mostly(["h"], [null])),
      rarely(MARK),
    )
    .map(([code, message, file, line, field, hint, extra]) => ({
      code,
      ...(message === "absent" ? {} : { message }),
      ...file,
      ...line,
      ...field,
      ...hint,
      ...(extra === undefined ? {} : { [`extra_${MARK}`]: extra }),
    }));

const listArb = (kind: "error" | "warning") =>
  fc.oneof(
    { weight: 8, arbitrary: fc.array(entryArb(kind), { maxLength: 2 }) },
    { weight: 1, arbitrary: fc.constantFrom<unknown>(null, MARK, { 0: 1 }) },
  );

const resultArb = fc
  .record({
    ok: mostly([true, false], ["true", 1]),
    command: mostly(["h"], ["other", MARK]),
    as_of: mostly([AS_OF], ["1999-01-01", undefined]),
    data: mostly([{}, { a: 1 }], [null, [1], MARK, new Map()]),
    errors: listArb("error"),
    warnings: listArb("warning"),
    extra: rarely(MARK),
  })
  .map(({ extra, ...r }) =>
    extra === undefined ? r : { ...r, [`secret_${MARK}`]: extra },
  );

describe("handler-result guard against an independent oracle (R2, Security/NFR S1; QE re-review)", () => {
  const h = (result: unknown): CommandSpec =>
    spec("h", { run: () => result as ReturnType<CommandSpec["run"]> });

  it("a valid result passes through rebuilt; any invalid one is exactly [INTERNAL_ERROR], exit 1, never echoing the bad value", async () => {
    await fc.assert(
      fc.asyncProperty(resultArb, fc.boolean(), async (raw, json) => {
        const valid = resultOk(raw);
        const argv = ["h", "--as-of", AS_OF, ...(json ? ["--json"] : [])];
        const r = await run(argv, ioA, [h(raw)]);
        expect([0, 1, 2]).toContain(r.code);
        expect(r.stdout + r.stderr).not.toContain(MARK);
        if (json) {
          const body = parseOne(r.stdout);
          if (valid) {
            const errors = raw.errors as { code: string }[];
            const internal = errors.some((e) => e.code === "INTERNAL_ERROR");
            expect(r.code).toBe(errors.length === 0 ? 0 : internal ? 1 : 2);
            expect(body).toEqual({
              ...JSON.parse(JSON.stringify(raw)),
              as_of: AS_OF,
            });
          } else {
            expect(r.code).toBe(1);
            expect(body.data).toEqual({});
            expect(body.errors).toHaveLength(1);
            expect(body.errors[0]?.code).toBe("INTERNAL_ERROR");
            expect(body.errors[0]?.message).toMatch(
              /^handler returned an invalid result: /,
            );
          }
        } else if (!valid) {
          expect(r.code).toBe(1);
          expect(r.stdout).toBe("");
          expect(r.stderr).toContain(
            "capdesk: INTERNAL_ERROR: handler returned an invalid result: ",
          );
        } else if (raw.ok === true) {
          expect(r.code).toBe(0);
          expect(r.stdout).toBe(`as_of=${AS_OF}\n`);
        }
      }),
      { numRuns: 1000 },
    );
  }, 30_000);

  const base = () => ({
    ok: false,
    command: "h",
    as_of: AS_OF,
    data: {},
    errors: [{ code: "NOT_A_BOOK", message: "m" }],
    warnings: [],
  });

  it.each([
    ["a symbol key on the result", () => ({ ...base(), [Symbol("s")]: 1 })],
    [
      "a non-enumerable extra key on the result",
      () => Object.defineProperty(base(), "secret", { value: MARK }),
    ],
    [
      "an error entry inheriting a field",
      () => ({
        ...base(),
        errors: [
          Object.assign(Object.create({ field: 5 }) as object, {
            code: "NOT_A_BOOK",
            message: "m",
          }),
        ],
      }),
    ],
    [
      "an own error key set to undefined",
      () => ({
        ...base(),
        errors: [{ code: "NOT_A_BOOK", message: "m", file: undefined }],
      }),
    ],
    [
      "a revoked proxy",
      () => {
        const p = Proxy.revocable(base(), {});
        p.revoke();
        return p.proxy;
      },
    ],
  ])("refuses %s", async (_label, make) => {
    const r = await run(["h", "--as-of", AS_OF, "--json"], ioA, [h(make())]);
    const body = parseOne(r.stdout);
    expect(r.code).toBe(1);
    expect(body.errors.map((e) => e.code)).toEqual(["INTERNAL_ERROR"]);
    expect(r.stdout).not.toContain(MARK);
  });

  it("an errors getter that changes between reads is read once, so the envelope is consistent", async () => {
    let reads = 0;
    const raw = {
      ...base(),
      get errors() {
        reads += 1;
        return reads === 1 ? [{ code: "NOT_A_BOOK", message: "m" }] : [];
      },
    };
    const r = await run(["h", "--as-of", AS_OF, "--json"], ioA, [h(raw)]);
    const body = parseOne(r.stdout);
    expect(reads).toBe(1);
    expect(r.code).toBe(2);
    expect(body.ok).toBe(false);
    expect(body.errors.map((e) => e.code)).toEqual(["NOT_A_BOOK"]);
  });
});

// ---- Byte identity of the fix-round paths across TZ, locale and clock ----

const node = process.execPath;
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const probeBin = fileURLToPath(
  new URL("../fixtures/cli/probe-bin.mjs", import.meta.url),
);

describe(
  "NFR-01 on the fix-round paths (QE re-review)",
  { timeout: 60_000 },
  () => {
    it("repeated --as-of and --profile refusals are byte-identical in JSON and text", () => {
      const args = [
        probeBin,
        "probe",
        "--as-of=2026-02-30",
        "--as-of=-1",
        "--profile",
        "readonly",
        "--profile",
        "bogus",
      ];
      const [first] = assertDeterministic(node, [...args, "--json"], {
        expectStatus: 2,
      });
      const body = JSON.parse(first?.stdout.toString() ?? "") as Envelope;
      expect(body.as_of).toBe("-1");
      expect(body.errors.map((e) => e.code)).toEqual([
        "AS_OF_INVALID",
        "PROFILE_INVALID",
      ]);
      assertDeterministic(node, args, { expectStatus: 2 });
    });

    it("FLAG_NOT_APPLICABLE on an inline --as-of=-1 is byte-identical", () => {
      const [first] = assertDeterministic(
        node,
        [bin, "--version", "--as-of=-1", "--json"],
        { expectStatus: 2 },
      );
      expect(first?.stdout.toString()).toContain('"as_of":"-1"');
    });

    it("a success with a repeated --profile is byte-identical", () => {
      assertDeterministic(node, [
        probeBin,
        "probe",
        "--as-of",
        "2026-11-27",
        "--profile",
        "readonly",
        "--profile",
        "interactive",
        "--json",
      ]);
    });
  },
);

// ---- QE re-review of 51fc1f8: the lone "-" rule (G2) and unreadable throws (N6) ----

const GLOBALS = {
  book: { type: "string" },
  json: { type: "boolean" },
  "as-of": { type: "string" },
  profile: { type: "string" },
} as const satisfies ParseArgsOptionsConfig;

const COMMAND_OPTIONS: Record<string, ParseArgsOptionsConfig> = {
  probe: {},
  "probe-date": { date: { type: "string" } },
  "run start": { workflow: { type: "string" } },
};

/** Node's own strict parse, the oracle: the as-of value it accepts, or the flag it names. */
function nodeStrict(
  argv: string[],
  command: string,
):
  | { accepted: true; asOf: string | undefined }
  | { accepted: false; code: string; field: string } {
  try {
    const { values } = parseArgs({
      args: argv,
      options: { ...GLOBALS, ...COMMAND_OPTIONS[command] },
      strict: true,
      allowPositionals: true,
    });
    const v = values["as-of"];
    return { accepted: true, asOf: typeof v === "string" ? v : undefined };
  } catch (err) {
    const e = err as { code: string; message: string };
    const field = /'--([^ '=]+)/.exec(e.message)?.[1] ?? "";
    return {
      accepted: false,
      code:
        e.code === "ERR_PARSE_ARGS_UNKNOWN_OPTION"
          ? "FLAG_UNKNOWN"
          : "FLAG_VALUE_INVALID",
      field,
    };
  }
}

const strictArgvArb = fc
  .tuple(
    fc.constantFrom(["probe"], ["probe-date"], ["run", "start"]),
    fc.array(
      fc
        .tuple(fc.constantFrom(...AS_OF_VALUES), fc.boolean())
        .map(([v, inline]) => (inline ? [`--as-of=${v}`] : ["--as-of", v])),
      { maxLength: 3 },
    ),
    fc.array(
      fc.constantFrom(
        ["--as-of"],
        ["-"],
        ["--book", "-"],
        ["--profile", "-"],
        ["--date", "-"],
        ["--workflow", "-"],
        ["--book", "-x"],
        ["--date", "-1"],
        ["--bogus"],
      ),
      { maxLength: 3 },
    ),
  )
  .chain(([command, asOf, noise]) =>
    fc
      .shuffledSubarray([...asOf, ...noise], {
        minLength: asOf.length + noise.length,
      })
      .map((rest) => ({
        command: command.join(" "),
        argv: ["--json", ...command, ...rest.flat()],
      })),
  );

describe("the lone - rule against Node's strict parse (QE G2 re-review)", () => {
  it("an --as-of value Node accepts is echoed under both clocks byte for byte; a value Node refuses is named exactly as Node names it", async () => {
    await fc.assert(
      fc.asyncProperty(strictArgvArb, async ({ command, argv }) => {
        const a = await run(argv, ioA, REGISTRY);
        const b = await run(argv, ioB, REGISTRY);
        const ea = parseOne(a.stdout);
        const oracle = nodeStrict(argv, command);
        if (oracle.accepted) {
          if (oracle.asOf !== undefined) {
            expect(ea.as_of).toBe(oracle.asOf);
            expect(b.stdout).toBe(a.stdout);
          }
        } else {
          expect(a.code).toBe(2);
          expect(ea.errors.map((e) => [e.code, e.field])).toEqual([
            [oracle.code, oracle.field],
          ]);
        }
      }),
      { numRuns: 500 },
    );
  });

  it.each([
    [["probe", "--book", "-", "--as-of", "-x"], "FLAG_VALUE_INVALID", "as-of"],
    [
      ["probe", "--profile", "-", "--as-of", "-1"],
      "FLAG_VALUE_INVALID",
      "as-of",
    ],
    [
      ["probe-date", "--date", "-", "--as-of", "--x"],
      "FLAG_VALUE_INVALID",
      "as-of",
    ],
    [["probe", "--book", "-", "--bogus"], "FLAG_UNKNOWN", "bogus"],
    [["probe", "--profile", "-"], "PROFILE_INVALID", "profile"],
    [["run", "start", "--as-of", "-"], "FLAG_NOT_APPLICABLE", "as-of"],
    [["probe", "--as-of", "-", "-"], "AS_OF_INVALID", "as-of"],
    [["probe", "--as-of", "−1"], "AS_OF_INVALID", "as-of"],
  ])(
    "%j gives exactly [%s field %s], byte-identical under both clocks",
    async (args, code, field) => {
      const a = await run(["--json", ...args], ioA, REGISTRY);
      const b = await run(["--json", ...args], ioB, REGISTRY);
      expect(a.code).toBe(2);
      expect(parseOne(a.stdout).errors.map((e) => [e.code, e.field])).toEqual([
        [code, field],
      ]);
      if (args.includes("-x") || args.includes("-1") || args.includes("--x")) {
        // The refused --as-of value is option-like, so as_of is the default date.
        expect(parseOne(a.stdout).as_of).toBe(localDate(ioA.now));
      } else if (args.includes("--as-of")) {
        expect(b.stdout).toBe(a.stdout);
      }
    },
  );

  it("probe-date --as-of - with --date missing: FLAG_MISSING, as_of - under both clocks", async () => {
    const a = await run(
      ["--json", "probe-date", "--as-of", "-"],
      ioA,
      REGISTRY,
    );
    const b = await run(
      ["--json", "probe-date", "--as-of", "-"],
      ioB,
      REGISTRY,
    );
    const body = parseOne(a.stdout);
    expect(a.code).toBe(2);
    expect(body.as_of).toBe("-");
    expect(body.errors.map((e) => e.code)).toEqual(["FLAG_MISSING"]);
    expect(b.stdout).toBe(a.stdout);
  });

  it("a valid --as-of after a lone - wins: ok, as_of is that date", async () => {
    for (const io of [ioA, ioB]) {
      const r = await run(
        ["--json", "probe", "--as-of", "-", "--as-of", "2026-11-27"],
        io,
        REGISTRY,
      );
      expect(r.code).toBe(0);
      expect(parseOne(r.stdout).as_of).toBe("2026-11-27");
    }
  });

  it("text mode, probe --as-of -: the refusal on stderr is byte-identical under both clocks", async () => {
    const a = await run(["probe", "--as-of", "-"], ioA, REGISTRY);
    const b = await run(["probe", "--as-of", "-"], ioB, REGISTRY);
    expect(a.code).toBe(2);
    expect(a.stdout).toBe("");
    expect(a.stderr).toContain("capdesk: AS_OF_INVALID:");
    expect(b.stderr).toBe(a.stderr);
  });
});

const UNREADABLE = "a thrown value could not be read";

/** A value whose toString throws the value itself. */
function selfThrowing(): unknown {
  const value: unknown = {
    toString(): string {
      throw value;
    },
  };
  return value;
}

function revoked(target: object): unknown {
  const p = Proxy.revocable(target, {});
  p.revoke();
  return p.proxy;
}

const withProp = (key: string, descriptor: PropertyDescriptor): Error =>
  Object.defineProperty(new Error("readable message"), key, descriptor);

describe("a thrown value that cannot be read, harder cases (QE N6 re-review)", () => {
  const thrower = (make: () => unknown): CommandSpec =>
    spec("t", {
      run: () => {
        throw make();
      },
    });

  it.each<[string, () => unknown, string]>([
    ["a revoked proxy of an Error", () => revoked(new Error("x")), UNREADABLE],
    [
      "a proxy whose getPrototypeOf trap throws",
      () =>
        new Proxy(new Error("x"), {
          getPrototypeOf() {
            throw selfThrowing();
          },
        }),
      UNREADABLE,
    ],
    [
      "a proxy of an Error whose every read throws",
      () =>
        new Proxy(new Error("x"), {
          get() {
            throw revoked({});
          },
        }),
      UNREADABLE,
    ],
    ["Object.create(null)", () => Object.create(null) as unknown, UNREADABLE],
    [
      "a value whose Symbol.toPrimitive throws",
      () => ({
        [Symbol.toPrimitive]() {
          throw selfThrowing();
        },
      }),
      UNREADABLE,
    ],
    [
      "an Error whose message getter throws a revoked proxy",
      () =>
        withProp("message", {
          get() {
            throw revoked({});
          },
        }),
      UNREADABLE,
    ],
    [
      "an Error whose message is a value whose toString throws",
      () => withProp("message", { value: selfThrowing() }),
      UNREADABLE,
    ],
    [
      "an Error whose message is a symbol",
      () => withProp("message", { value: Symbol("s") }),
      "Symbol(s)",
    ],
    [
      "an Error whose stack is a value whose toString throws",
      () => withProp("stack", { value: selfThrowing() }),
      "readable message",
    ],
  ])(
    "%s: run() resolves to one INTERNAL_ERROR document, data {}, in JSON and text",
    async (_label, make, message) => {
      const json = await run(["t", "--as-of", AS_OF, "--json"], ioA, [
        thrower(make),
      ]);
      expect(json.code).toBe(1);
      const body = parseOne(json.stdout);
      expect(body.ok).toBe(false);
      expect(body.data).toEqual({});
      expect(body.errors).toEqual([{ code: "INTERNAL_ERROR", message }]);
      expect(json.stderr).toContain(message);
      const text = await run(["t", "--as-of", AS_OF], ioA, [thrower(make)]);
      expect(text.code).toBe(1);
      expect(text.stdout).toBe("");
      expect(text.stderr).toContain(`capdesk: INTERNAL_ERROR: ${message}`);
    },
  );

  it.each<[string, () => unknown]>([
    [
      "an async handler rejecting with an unreadable value",
      async () => {
        await Promise.resolve();
        throw selfThrowing();
      },
    ],
    [
      "a thenable whose then getter throws an unreadable value",
      () => ({
        get then(): never {
          throw selfThrowing();
        },
      }),
    ],
    [
      "a thenable that rejects with a revoked proxy",
      () => ({
        then(_ok: unknown, reject: (e: unknown) => void) {
          reject(revoked(new Error("x")));
        },
      }),
    ],
    [
      "a result proxy whose ownKeys trap throws an unreadable value",
      () =>
        new Proxy(
          {},
          {
            ownKeys() {
              throw selfThrowing();
            },
          },
        ),
    ],
  ])(
    "%s: one INTERNAL_ERROR document with the fixed message",
    async (_label, make) => {
      const t = spec("t", {
        run: () => make() as ReturnType<CommandSpec["run"]>,
      });
      const r = await run(["t", "--as-of", AS_OF, "--json"], ioA, [t]);
      expect(r.code).toBe(1);
      expect(parseOne(r.stdout).errors).toEqual([
        { code: "INTERNAL_ERROR", message: UNREADABLE },
      ]);
    },
  );

  it("text() throwing an unreadable value on an ok result: exit 1, empty stdout, INTERNAL_ERROR on stderr", async () => {
    const t = spec("t", {
      text: () => {
        throw selfThrowing();
      },
    });
    const r = await run(["t", "--as-of", AS_OF], ioA, [t]);
    expect(r.code).toBe(1);
    expect(r.stdout).toBe("");
    expect(r.stderr).toContain(`capdesk: INTERNAL_ERROR: ${UNREADABLE}`);
  });

  it("a data getter throwing a revoked proxy: the serialisation fallback gives one document, data {}", async () => {
    const t = spec("t", {
      run: (args) =>
        succeed("t", args.asOf, {
          get x(): unknown {
            throw revoked({});
          },
        }),
    });
    const r = await run(["t", "--as-of", AS_OF, "--json"], ioA, [t]);
    expect(r.code).toBe(1);
    const body = parseOne(r.stdout);
    expect(body.data).toEqual({});
    expect(body.errors).toEqual([
      {
        code: "INTERNAL_ERROR",
        message: `result could not be serialised: ${UNREADABLE}`,
      },
    ]);
  });
});
