// CAP-103 criterion 3: parseBook's first-error parse (ADR-0001 "YAML parse work
// (P4)" part f, rules (1) to (5); "YAML pass order" steps 2 and 3, gf-arch65).
// Small texts only, in the worker. For each rule the yaml 2.9.1 Parser token
// types the case depends on are pinned, and yaml's own parseDocument with the
// fixed options is the oracle for the code and line (errors[0] ?? warnings[0]).
// yaml's exports are wrapped file-wide: parseDocument counts its calls, and the
// Composer records its options and the token types it is given. Red at the
// branch base: parseBook called parseDocument, whose Composer is yaml's own.
import { afterEach, describe, expect, it, vi } from "vitest";
import { Parser, parseDocument } from "yaml";
import { parseBook } from "../../../src/core/model/yaml.js";

const rec = vi.hoisted(() => ({
  options: [] as unknown[],
  next: [] as string[],
}));

vi.mock("yaml", async (importOriginal) => {
  const m = await importOriginal<typeof import("yaml")>();
  class Composer extends m.Composer {
    constructor(options?: ConstructorParameters<typeof m.Composer>[0]) {
      super(options);
      rec.options.push(options);
    }
    override *next(
      token: Parameters<InstanceType<typeof m.Composer>["next"]>[0],
    ): ReturnType<InstanceType<typeof m.Composer>["next"]> {
      rec.next.push(token.type);
      yield* super.next(token);
    }
  }
  return { ...m, Composer, parseDocument: vi.fn(m.parseDocument) };
});

const real = await vi.importActual<typeof import("yaml")>("yaml");
const OPTIONS = {
  schema: "core",
  version: "1.2",
  uniqueKeys: false,
  merge: false,
} as const;
const INVALID = "the file is not valid YAML";
const MULTIPLE = "the file holds more than one YAML document";
const TAGS = "explicit YAML tags are not allowed";

/** yaml's own first error, else first warning, as parseBook read it at CAP-094. */
function oracle(text: string): { code: string; line?: number } | null {
  const lineCounter = new real.LineCounter();
  const doc = real.parseDocument(text, { ...OPTIONS, lineCounter });
  const first = doc.errors[0] ?? doc.warnings[0];
  if (first === undefined) return null;
  const line = first.linePos?.[0].line;
  return line === undefined ? { code: first.code } : { code: first.code, line };
}

const types = (text: string) =>
  [...new real.Parser().parse(text)].map((t) => t.type);

/** Counts the tokens the next parser hands out, calling through. */
function countDrawn(): { drawn: number } {
  const count = { drawn: 0 };
  // The original, captured before the spy replaces it; called with .call(this).
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const parse = real.Parser.prototype.parse;
  vi.spyOn(Parser.prototype, "parse").mockImplementation(function* (
    this: Parser,
    source: string,
    incomplete?: boolean,
  ) {
    for (const token of parse.call(this, source, incomplete)) {
      count.drawn++;
      yield token;
    }
  });
  return count;
}

afterEach(() => {
  vi.restoreAllMocks();
});

interface Case {
  rule: string;
  text: string;
  parser: string[];
  oracle: { code: string; line?: number };
  result: { ok: false; reason: string; line?: number };
}

const CASES: Case[] = [
  {
    rule: "(1) a top-level error token is an error at its offset",
    text: "]\n",
    parser: ["error", "document"],
    oracle: { code: "UNEXPECTED_TOKEN", line: 1 },
    result: { ok: false, reason: INVALID, line: 1 },
  },
  {
    rule: "(1) a top-level error token after the document",
    text: "a: 1\n]\n",
    parser: ["document", "error", "newline"],
    oracle: { code: "UNEXPECTED_TOKEN", line: 2 },
    result: { ok: false, reason: INVALID, line: 2 },
  },
  {
    rule: "(3) only the first warning is kept",
    text: "a: !foo 1\nb: !bar 2\n",
    parser: ["document"],
    oracle: { code: "TAG_RESOLVE_FAILED", line: 1 },
    result: { ok: false, reason: TAGS, line: 1 },
  },
  {
    rule: "(3) an error wins over earlier warnings",
    text: "a: !foo 1\nb: !bar 2\nc: [\n",
    parser: ["document"],
    oracle: { code: "BAD_INDENT", line: 4 },
    result: { ok: false, reason: INVALID, line: 4 },
  },
  {
    rule: "(3) a second error changes nothing",
    text: "]\n]\n",
    parser: ["error", "error", "document"],
    oracle: { code: "UNEXPECTED_TOKEN", line: 1 },
    result: { ok: false, reason: INVALID, line: 1 },
  },
  {
    rule: "(4) a second document token is MULTIPLE_DOCS at its line",
    text: "a: 1\n---\nb: 2\n",
    parser: ["document", "document"],
    oracle: { code: "MULTIPLE_DOCS", line: 2 },
    result: { ok: false, reason: MULTIPLE, line: 2 },
  },
  {
    rule: "(4) a third document's errors change nothing",
    text: "a: 1\n---\nb: 2\n---\nc: [\n",
    parser: ["document", "document", "document"],
    oracle: { code: "MULTIPLE_DOCS", line: 2 },
    result: { ok: false, reason: MULTIPLE, line: 2 },
  },
  {
    rule: "(5) a warning under a pending directive counts when the text ends",
    text: "a: 1\n...\n%FOO\n",
    parser: ["document", "doc-end", "directive", "newline"],
    oracle: { code: "BAD_DIRECTIVE", line: 3 },
    result: { ok: false, reason: INVALID, line: 3 },
  },
  {
    rule: "(5) a warning under a pending directive is dropped when a document starts",
    text: "a: 1\n...\n%FOO\n---\nb: 2\n",
    parser: ["document", "doc-end", "directive", "newline", "document"],
    oracle: { code: "MULTIPLE_DOCS", line: 4 },
    result: { ok: false, reason: MULTIPLE, line: 4 },
  },
  {
    rule: "(5) an error under a pending directive counts when the text ends",
    text: "a: 1\n...\n%TAG !x\n",
    parser: ["document", "doc-end", "directive", "newline"],
    oracle: { code: "BAD_DIRECTIVE", line: 3 },
    result: { ok: false, reason: INVALID, line: 3 },
  },
  {
    rule: "(5) an error under a pending directive is dropped when a document starts",
    text: "a: 1\n...\n%TAG !x\n---\nb\n",
    parser: ["document", "doc-end", "directive", "newline", "document"],
    oracle: { code: "MULTIPLE_DOCS", line: 4 },
    result: { ok: false, reason: MULTIPLE, line: 4 },
  },
  {
    rule: "(5) an error token under a pending directive is dropped when a document starts",
    text: "a: 1\n...\n%YAML 1.2\n]\n",
    parser: [
      "document",
      "doc-end",
      "directive",
      "newline",
      "error",
      "document",
    ],
    oracle: { code: "MULTIPLE_DOCS", line: 4 },
    result: { ok: false, reason: MULTIPLE, line: 4 },
  },
];

describe("criterion 3: the first-error parse, rule by rule (yaml 2.9.1)", () => {
  for (const c of CASES) {
    it(`${c.rule}: ${JSON.stringify(c.text)}`, () => {
      expect(types(c.text)).toEqual(c.parser);
      expect(oracle(c.text)).toEqual(c.oracle);
      expect(parseBook(c.text)).toStrictEqual(c.result);
    });
  }

  it("(1) a top-level error token is never passed to the composer", () => {
    rec.next.length = 0;
    expect(parseBook("a: 1\n]\n")).toStrictEqual({
      ok: false,
      reason: INVALID,
      line: 2,
    });
    expect(rec.next).toEqual(["document"]);
  });

  it("(2) a doc-end token before any document is UNEXPECTED_TOKEN at its offset", () => {
    // No text reaches this under yaml 2.9.1: its Parser always opens a document
    // before a doc-end. The stream is the real one with the document dropped.
    // The original, captured before the spy replaces it; called with .call(this).
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const parse = real.Parser.prototype.parse;
    vi.spyOn(Parser.prototype, "parse").mockImplementation(function* (
      this: Parser,
      source: string,
      incomplete?: boolean,
    ) {
      for (const token of parse.call(this, source, incomplete)) {
        if (token.type !== "document") yield token;
      }
    });
    expect([...new Parser().parse("...\n")].map((t) => t.type)).toEqual([
      "doc-end",
    ]);
    expect(oracle("...\n")).toEqual({ code: "UNEXPECTED_TOKEN", line: 1 });
    expect(parseBook("...\n")).toStrictEqual({
      ok: false,
      reason: INVALID,
      line: 1,
    });
  });

  it("an offset of -1 gives no line key", () => {
    // No text reaches -1 under yaml 2.9.1; the stream is the real one with an
    // error token at -1 in front.
    // The original, captured before the spy replaces it; called with .call(this).
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const parse = real.Parser.prototype.parse;
    vi.spyOn(Parser.prototype, "parse").mockImplementation(function* (
      this: Parser,
      source: string,
      incomplete?: boolean,
    ) {
      yield { type: "error", offset: -1, source: "", message: "test" };
      yield* parse.call(this, source, incomplete);
    });
    expect(oracle("a\n")).toEqual({ code: "UNEXPECTED_TOKEN" });
    const r = parseBook("a\n");
    expect(r).toStrictEqual({ ok: false, reason: INVALID });
    expect("line" in r).toBe(false);
  });

  it("(3) the first error stops the parse: 1 of the 1001 parser tokens is drawn", () => {
    const text = "]\n".repeat(1000);
    expect(oracle(text)).toEqual({ code: "UNEXPECTED_TOKEN", line: 1 });
    const count = countDrawn();
    rec.next.length = 0;
    expect(parseBook(text)).toStrictEqual({
      ok: false,
      reason: INVALID,
      line: 1,
    });
    expect(count.drawn).toBe(1);
    expect(rec.next).toEqual([]);
  });

  it("(3) a composer error stops the parse: the error tokens after the document are never drawn", () => {
    const text = "a: b: c\n" + "]\n".repeat(1000);
    expect(types("a: b: c\n]\n")).toEqual(["document", "error", "newline"]);
    expect(oracle(text)).toEqual({ code: "BLOCK_AS_IMPLICIT_KEY", line: 1 });
    const count = countDrawn();
    rec.next.length = 0;
    expect(parseBook(text)).toStrictEqual({
      ok: false,
      reason: INVALID,
      line: 1,
    });
    expect(count.drawn).toBe(1);
    expect(rec.next).toEqual(["document"]);
  });

  it("(4) the parse stops at the second document token", () => {
    const text = "a: 1\n---\nb: 2\n" + "]\n".repeat(1000);
    expect(oracle(text)).toEqual({ code: "MULTIPLE_DOCS", line: 2 });
    const count = countDrawn();
    rec.next.length = 0;
    expect(parseBook(text)).toStrictEqual({
      ok: false,
      reason: MULTIPLE,
      line: 2,
    });
    expect(count.drawn).toBe(2);
    expect(rec.next).toEqual(["document"]);
  });
});

describe("criterion 3: parseBook never calls parseDocument and fixes the Composer options", () => {
  it("0 calls to yaml's parseDocument; one Composer per parse, with exactly the four fixed options", () => {
    const spy = vi.mocked(parseDocument);
    spy.mockClear();
    rec.options.length = 0;
    const texts = [
      "a: 1\n",
      "a: 1\na: 2\n",
      "a: [\n",
      '1: a\n"1": b\n',
      "a: 1\n---\nb: 2\n",
      "]\n",
    ];
    for (const text of texts) parseBook(text);
    expect(spy).toHaveBeenCalledTimes(0);
    expect(rec.options).toHaveLength(texts.length);
    for (const options of rec.options) {
      expect(options).toStrictEqual(OPTIONS);
    }
  });

  it("a text over the budget makes no Composer at all", () => {
    rec.options.length = 0;
    expect(parseBook("[".repeat(1310721))).toStrictEqual({
      ok: false,
      reason: "the file needs more parse work than the limit allows",
    });
    expect(rec.options).toEqual([]);
  }, 60_000);
});

describe("criterion 9 (NFR-14, guard): no file text, yaml message, offset or token in a result", () => {
  const MARK = "ZZMARK";
  const cases: [string, string, { ok: false; reason: string; line: number }][] =
    [
      [
        "inside an error token",
        "a: 1\n]ZZMARK\n",
        { ok: false, reason: INVALID, line: 2 },
      ],
      [
        "an alias name",
        "a: *ZZMARK\n",
        { ok: false, reason: "YAML aliases (*name) are not allowed", line: 1 },
      ],
      [
        "a second document",
        "a: 1\n---\nZZMARK: 2\n",
        { ok: false, reason: MULTIPLE, line: 2 },
      ],
      [
        "a pending directive, the text ending",
        "a: 1\n...\n%ZZMARK\n",
        { ok: false, reason: INVALID, line: 3 },
      ],
      [
        "a pending directive, a document starting",
        "a: 1\n...\n%ZZMARK\n---\nb\n",
        { ok: false, reason: MULTIPLE, line: 4 },
      ],
    ];
  for (const [where, text, want] of cases) {
    it(`ZZMARK ${where}`, () => {
      const r = parseBook(text);
      expect(r).toStrictEqual(want);
      expect(JSON.stringify(r)).not.toContain(MARK);
      expect(Object.keys(r).sort()).toEqual(["line", "ok", "reason"]);
    });
  }

  it("yaml's own messages would carry the text: the cases are live", () => {
    for (const text of [
      "a: 1\n]ZZMARK\n",
      "a: 1\n...\n%ZZMARK\n",
      "a: 1\n...\n%ZZMARK\n---\nb\n",
    ]) {
      const doc = real.parseDocument(text, OPTIONS);
      const messages = [...doc.errors, ...doc.warnings].map((e) => e.message);
      expect(messages.join("\n")).toContain(MARK);
    }
  });
});
