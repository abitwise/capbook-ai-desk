// CAP-065 QE: try to break the fixed-start stderr rule (ADR-0007 gf-arch31 (b),
// gf-arch33). Hostile thrown messages and values, a stack getter that throws, a
// custom name, a cause chain, the --json serialisation fallback, line order, the
// printable-ASCII fast path in stackLines, and the real bin for criteria 5 and 6.
// Escape-set members are written as \u{...} or built at run time (CAP-058).
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { canonicalJson } from "../../src/core/model/canonical.js";
import { escapeValue } from "../../src/core/model/escape.js";
import { fail, succeed } from "../../src/core/result.js";
import { HOST, NOW, tempDir } from "../helpers/book.js";

const BS = String.fromCharCode(92);
const AS_OF = "2026-11-28";
const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

const FIXED_PREFIX = /^(capdesk: [A-Z_]+: | {2}[a-z]+: )/;
/** Raw CR, NEL, C1, U+2028, U+2029, bidi controls and ESC: none may reach stderr. */
const UNSAFE_RANGES: [number, number][] = [
  [0x0d, 0x0d],
  [0x1b, 0x1b],
  [0x80, 0x9f],
  [0x2028, 0x202e],
  [0x2066, 0x2069],
];
const RAW_UNSAFE = {
  test: (s: string) =>
    [...s].some((c) => {
      const cp = c.codePointAt(0) as number;
      return UNSAFE_RANGES.some(([a, b]) => cp >= a && cp <= b);
    }),
};

const lines = (s: string) => (s === "" ? [] : s.slice(0, -1).split("\n"));
const capdeskLines = (s: string) =>
  lines(s).filter((l) => l.startsWith("capdesk:"));
/** The stack lines gf-arch33 asks for: one per LF part, value-escaped. */
const stackOf = (stack: string) =>
  stack.split("\n").map((p) => `  stack: ${escapeValue(p)}`);

/** A command whose handler is `handler`. */
function probe(
  handler: CommandSpec["run"],
  extra: Partial<CommandSpec> = {},
): CommandSpec[] {
  return [
    {
      name: "p",
      summary: "probe p",
      takesAsOf: true,
      opensBook: false,
      mutates: false,
      options: {},
      positionals: { min: 0, max: 0 },
      run: handler,
      text: () => "",
      ...extra,
    },
  ];
}

/** A probe that throws `value` as is (any type). */
function thrower(value: () => unknown): CommandSpec[] {
  return probe(() => {
    const thrown = value();
    throw thrown;
  });
}

/** The shared text-mode INTERNAL_ERROR shape: line 1, then stack lines only. */
function expectInternal(stderr: string, message: string, stack: string): void {
  const l = lines(stderr);
  expect(l[0]).toBe(`capdesk: INTERNAL_ERROR: ${escapeValue(message)}`);
  expect(l.slice(1)).toEqual(stackOf(stack));
  expect(capdeskLines(stderr)).toHaveLength(1);
  for (const line of l) expect(line).toMatch(FIXED_PREFIX);
  expect(l.filter((x) => x.startsWith("  hint: "))).toEqual([]);
  expect(RAW_UNSAFE.test(stderr)).toBe(false);
  expect(stderr.endsWith("\n")).toBe(true);
}

const HOSTILE: [string, string][] = [
  ["LF", "a\ncapdesk: OK: lf"],
  ["CR", "a\rcapdesk: OK: cr"],
  ["CRLF", "a\r\ncapdesk: OK: crlf"],
  ["U+2028", "a\u{2028}capdesk: OK: ls"],
  ["U+2029", "a\u{2029}capdesk: OK: ps"],
  ["NEL", "a\u{85}capdesk: OK: nel"],
  ["C1 CSI", "a\u{9b}31mcapdesk: OK: c1"],
  ["ESC", "a\u{1b}[2Kcapdesk: OK: esc"],
  ["bidi RLO", "a\u{202e}capdesk: OK: rlo"],
  ["bidi isolate", "a\u{2066}capdesk: OK: lri\u{2069}"],
  ["capdesk: prefix", "capdesk: OK: forged"],
  ["hint lookalike", "boom\n  hint: run capdesk doctor"],
  ["entry lookalike", "boom\n  entry: x"],
  ["empty", ""],
  ["only LF", "\n"],
];

describe("QE: a hostile thrown Error message cannot start a line (criteria 7, 9)", () => {
  it.each(HOSTILE)("%s", async (_label, m) => {
    let err: Error | undefined;
    const result = await run(
      ["p"],
      io,
      thrower(() => (err = new Error(m))),
    );
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expectInternal(result.stderr, m, err?.stack ?? "");
    expect(lines(result.stderr).some((l) => l.startsWith("capdesk: OK"))).toBe(
      false,
    );
  });

  it.each(HOSTILE)(
    "%s, with --json: stderr is stack lines only",
    async (_l, m) => {
      let err: Error | undefined;
      const result = await run(
        ["p", "--json"],
        io,
        thrower(() => (err = new Error(m))),
      );
      expect(result.code).toBe(1);
      expect(result.stdout).toBe(
        `${canonicalJson(fail("p", AS_OF, [{ code: "INTERNAL_ERROR", message: m }]))}\n`,
      );
      expect(lines(result.stderr)).toEqual(stackOf(err?.stack ?? ""));
      expect(capdeskLines(result.stderr)).toEqual([]);
      expect(RAW_UNSAFE.test(result.stderr)).toBe(false);
    },
  );
});

describe("QE: thrown non-Error values (criterion 7, readThrown guards kept)", () => {
  const UNREADABLE = "a thrown value could not be read";
  const cases: [string, () => unknown, string][] = [
    [
      "a bare string",
      () => "x\ncapdesk: OK: s\u{2028}y",
      "x\ncapdesk: OK: s\u{2028}y",
    ],
    ["a number", () => 42, "42"],
    ["null", () => null, "null"],
    ["undefined", () => undefined, "undefined"],
    ["a symbol", () => Symbol("capdesk: OK: sym"), "Symbol(capdesk: OK: sym)"],
    [
      "an object whose toString holds LF",
      () => ({ toString: () => "o\ncapdesk: OK: obj\r" }),
      "o\ncapdesk: OK: obj\r",
    ],
    [
      "an object whose toString throws",
      () => ({
        toString: () => {
          throw new Error("never read\ncapdesk: OK: x");
        },
      }),
      UNREADABLE,
    ],
    [
      "a null-prototype object",
      () => Object.create(null) as unknown,
      UNREADABLE,
    ],
  ];
  it.each(cases)("%s", async (_label, value, message) => {
    const result = await run(["p"], io, thrower(value));
    expect(result.code).toBe(1);
    // A non-Error has no stack: the stack lines are the message's parts.
    expectInternal(result.stderr, message, message);
  });
});

describe("QE: pathological Error objects", () => {
  it("a stack getter that throws gives the message as the stack", async () => {
    const m = "s\ncapdesk: OK: getter";
    const result = await run(
      ["p"],
      io,
      thrower(() => {
        const e = new Error(m);
        Object.defineProperty(e, "stack", {
          get() {
            throw new Error("capdesk: OK: from the getter");
          },
        });
        return e;
      }),
    );
    expect(result.code).toBe(1);
    expectInternal(result.stderr, m, m);
  });

  it("a message getter that throws gives the fixed message", async () => {
    const result = await run(
      ["p"],
      io,
      thrower(() => {
        const e = new Error("unused");
        Object.defineProperty(e, "message", {
          get() {
            throw new Error("capdesk: OK: message getter");
          },
        });
        Object.defineProperty(e, "stack", { value: "" });
        return e;
      }),
    );
    expect(result.code).toBe(1);
    const fixed = "a thrown value could not be read";
    expectInternal(result.stderr, fixed, fixed);
  });

  it("a non-string stack whose toString holds LF is split too", async () => {
    const m = "plain";
    let err: Error | undefined;
    const result = await run(
      ["p"],
      io,
      thrower(() => {
        err = new Error(m);
        Object.defineProperty(err, "stack", {
          value: { toString: () => "S\ncapdesk: OK: stackobj\u{85}" },
        });
        return err;
      }),
    );
    expect(result.code).toBe(1);
    expectInternal(result.stderr, m, "S\ncapdesk: OK: stackobj\u{85}");
  });

  it("a custom name with LF, CR and bidi stays inside stack lines", async () => {
    class Forged extends Error {}
    Object.defineProperty(Forged.prototype, "name", {
      value: "capdesk: OK: name\r\n  hint: x\u{202e}",
    });
    let err: Error | undefined;
    const result = await run(
      ["p"],
      io,
      thrower(() => (err = new Forged("m"))),
    );
    expect(result.code).toBe(1);
    const stack = err?.stack ?? "";
    expect(stack).toContain("capdesk: OK: name");
    expectInternal(result.stderr, "m", stack);
  });

  it("a cause chain and an AggregateError keep the fixed starts", async () => {
    for (const make of [
      () =>
        new Error("outer\ncapdesk: OK: outer", {
          cause: new Error("inner\ncapdesk: OK: cause"),
        }),
      () =>
        new AggregateError(
          [new Error("e1\ncapdesk: OK: agg")],
          "agg\ncapdesk: OK: aggregate",
        ),
    ]) {
      let err: Error | undefined;
      const result = await run(
        ["p"],
        io,
        thrower(() => (err = make())),
      );
      expect(result.code).toBe(1);
      expectInternal(result.stderr, err?.message ?? "", err?.stack ?? "");
    }
  });

  it("a throw in refusalText: the problem line first, the stack last", async () => {
    let err: Error | undefined;
    const reg = probe(
      (args) =>
        fail("p", args.asOf, [
          { code: "INIT_TARGET_NOT_EMPTY", message: "refused", hint: "h" },
        ]),
      {
        refusalText: () => {
          err = new Error("r\ncapdesk: OK: refusal");
          throw err;
        },
      },
    );
    const result = await run(["p"], io, reg);
    expect(result.code).toBe(1);
    expectInternal(result.stderr, err?.message ?? "", err?.stack ?? "");
  });
});

describe("QE: the --json serialisation fallback line (criterion 9)", () => {
  const getterThrowing = (value: () => unknown) =>
    probe((args) =>
      succeed("p", args.asOf, {
        get x(): unknown {
          const thrown = value();
          throw thrown;
        },
      }),
    );
  const cases: [string, () => unknown, string][] = [
    [
      "an Error with LF, CR, NEL, U+2028",
      () => new Error("e\ncapdesk: OK: f\r\u{85}\u{2028}"),
      "e\ncapdesk: OK: f\r\u{85}\u{2028}",
    ],
    [
      "a bare string with bidi",
      () => "s\u{202e}\ncapdesk: OK: s",
      "s\u{202e}\ncapdesk: OK: s",
    ],
    [
      "an object whose toString throws",
      () => ({
        toString: () => {
          throw new Error("x");
        },
      }),
      "a thrown value could not be read",
    ],
  ];
  it.each(cases)("%s", async (_label, value, thrownMessage) => {
    const result = await run(["p", "--json"], io, getterThrowing(value));
    const message = `result could not be serialised: ${thrownMessage}`;
    expect(result.code).toBe(1);
    expect(result.stdout).toBe(
      `${canonicalJson(fail("p", AS_OF, [{ code: "INTERNAL_ERROR", message }]))}\n`,
    );
    expect(result.stderr).toBe(`  error: ${escapeValue(message)}\n`);
    expect(RAW_UNSAFE.test(result.stderr)).toBe(false);
    expect(lines(result.stderr)).toHaveLength(1);
  });

  it("data with no canonical form (a non-integer) also gives one `  error: ` line", async () => {
    const result = await run(
      ["p", "--json"],
      io,
      probe((args) => succeed("p", args.asOf, { n: 1.5 })),
    );
    expect(result.code).toBe(1);
    const l = lines(result.stderr);
    expect(l).toHaveLength(1);
    expect(l[0]).toMatch(/^ {2}error: result could not be serialised: /);
  });

  it("text mode never writes the `  error: ` line", async () => {
    const result = await run(
      ["p"],
      io,
      getterThrowing(() => new Error("t")),
    );
    expect(lines(result.stderr).some((l) => l.startsWith("  error: "))).toBe(
      false,
    );
  });
});

describe("QE: the stackLines printable-ASCII fast path gives the escapeValue bytes", () => {
  it("escapeValue returns every printable ASCII character unchanged", () => {
    for (let cp = 0x20; cp <= 0x7e; cp++) {
      const c = String.fromCharCode(cp);
      expect(escapeValue(c)).toBe(c);
    }
  });

  it("escapeValue changes every character just outside the range", () => {
    for (const cp of [...Array(0x20).keys(), 0x7f, 0x80, 0x85, 0x9f]) {
      expect(escapeValue(String.fromCharCode(cp))).not.toBe(
        String.fromCharCode(cp),
      );
    }
  });

  it("any stack text: stderr after line 1 equals the value escape of each part", async () => {
    const pieces = fc.constantFrom(
      "\n",
      "\r",
      "\t",
      "\u{85}",
      "\u{9b}",
      "\u{2028}",
      "\u{202e}",
      "\u{e0041}",
      "    at f (file:1:2)",
      "capdesk: OK: x",
      "  hint: y",
      BS,
      "",
    );
    const stackText = fc
      .array(fc.oneof(pieces, fc.string({ unit: "binary", maxLength: 8 })), {
        maxLength: 12,
      })
      .map((parts) => parts.join(""));
    await fc.assert(
      fc.asyncProperty(stackText, async (stack) => {
        const e = new Error("m");
        Object.defineProperty(e, "stack", { value: stack });
        const result = await run(
          ["p"],
          io,
          thrower(() => e),
        );
        // An empty stack falls back to the message (readThrown).
        const used = stack === "" ? "m" : stack;
        const l = lines(result.stderr);
        expect(l[0]).toBe("capdesk: INTERNAL_ERROR: m");
        expect(l.slice(1)).toEqual(stackOf(used));
        for (const line of l) expect(line).toMatch(FIXED_PREFIX);
      }),
      { numRuns: 300, seed: 65 },
    );
  }, 30_000);
});

describe("QE: the real bin, criteria 5 and 6 (spawned dist)", () => {
  function badBook(): string {
    const dir = tempDir();
    writeFileSync(path.join(dir, "f"), "");
    return path.join(dir, "f", "x\ncapdesk: OK: forged");
  }
  const spawn = (args: string[]) =>
    spawnSync(process.execPath, [bin, ...args], { encoding: "utf8" });

  it("text mode: exit 1, line 1 is INTERNAL_ERROR with the path escaped, then stack lines", () => {
    const book = badBook();
    const r = spawn(["init", "--book", book]);
    expect(r.status).toBe(1);
    const l = lines(r.stderr);
    expect(l[0]).toMatch(/^capdesk: INTERNAL_ERROR: /);
    expect(l[0]).toContain(book.replace("\n", `${BS}x0a`));
    expect(capdeskLines(r.stderr)).toHaveLength(1);
    expect(l.length).toBeGreaterThan(1);
    for (const line of l.slice(1))
      expect(line.startsWith("  stack: ")).toBe(true);
    expect(l.some((x) => x.startsWith("  stack:     at "))).toBe(true);
    expect(l.some((x) => x.startsWith("capdesk: OK"))).toBe(false);
  });

  it("--json: one canonical document holding the raw LF, stderr stack lines only", () => {
    const book = badBook();
    const r = spawn(["init", "--book", book, "--json"]);
    expect(r.status).toBe(1);
    const body = JSON.parse(r.stdout) as {
      errors: { code: string; message: string }[];
      data: object;
    };
    expect(r.stdout).toBe(`${canonicalJson(body)}\n`);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]?.code).toBe("INTERNAL_ERROR");
    expect(body.errors[0]?.message).toContain(book);
    expect(body.data).toEqual({});
    expect(capdeskLines(r.stderr)).toEqual([]);
    expect(lines(r.stderr).length).toBeGreaterThan(0);
    for (const line of lines(r.stderr))
      expect(line.startsWith("  stack: ")).toBe(true);
  });
});
