import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  CanonicalJsonError,
  canonicalJson,
} from "../../../src/core/model/canonical.js";
import { sha256Canonical } from "../../../src/core/model/hash.js";
import { byCodeUnit } from "../../../src/core/model/order.js";

function errorOf(fn: () => unknown): CanonicalJsonError {
  try {
    fn();
  } catch (error) {
    if (error instanceof CanonicalJsonError) return error;
    throw error;
  }
  throw new Error("expected a CanonicalJsonError");
}

describe("canonicalJson", () => {
  it("sorts keys and drops whitespace (criterion 1)", () => {
    expect(canonicalJson({ b: 1, a: "x" })).toBe('{"a":"x","b":1}');
  });

  it("throws naming the path of a non-integer number (criterion 2)", () => {
    const top = errorOf(() => canonicalJson({ x: 0.1 }));
    expect(top.message).toContain("$.x");
    expect(top.path).toBe("$.x");

    const nested = errorOf(() => canonicalJson({ a: [1, { b: 0.1 }] }));
    expect(nested.message).toContain("$.a[1].b");
    expect(nested.path).toBe("$.a[1].b");
  });

  it.each([
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["-Infinity", Number.NEGATIVE_INFINITY],
    ["2**53", 2 ** 53],
    ["1e21", 1e21],
  ])("refuses %s at $.n", (_name, n) => {
    const error = errorOf(() => canonicalJson({ n }));
    expect(error.path).toBe("$.n");
    expect(error.message).toContain("$.n");
  });

  it.each([
    ["a Date", { d: new Date(0) }, "$.d"],
    ["undefined", { u: undefined }, "$.u"],
    ["a Map", { m: new Map() }, "$.m"],
    ["a class instance", { c: new (class Thing {})() }, "$.c"],
    ["a typed array", { t: new Uint8Array(1) }, "$.t"],
    ["a bigint", { b: 1n }, "$.b"],
    ["a function", { f: () => 1 }, "$.f"],
    ["a symbol", { s: Symbol("s") }, "$.s"],
    // eslint-disable-next-line no-sparse-arrays -- the hole is the case under test
    ["an array hole", { h: [1, , 3] }, "$.h[1]"],
    ["undefined in an array", { a: [undefined] }, "$.a[0]"],
  ])("refuses %s, naming its path", (_name, value, path) => {
    const error = errorOf(() => canonicalJson(value));
    expect(error.path).toBe(path);
    expect(error.message).toContain(path);
  });

  it("refuses an unsupported top-level value at $", () => {
    expect(errorOf(() => canonicalJson(undefined)).path).toBe("$");
  });

  describe("refuses properties JSON output would drop (never silently drops)", () => {
    const hidden = <T extends object>(
      target: T,
      key: PropertyKey,
      value: unknown,
    ) => Object.defineProperty(target, key, { value, enumerable: false });
    const sym = Symbol("s");

    it.each([
      ["a symbol key", { a: 1, [sym]: 2 }, "$", "Symbol(s)"],
      ["a nested symbol key", { a: { [sym]: 1 } }, "$.a", "Symbol(s)"],
      [
        "a non-enumerable string key",
        hidden({ a: 1 }, "h", 2),
        "$.h",
        "non-enumerable",
      ],
      [
        "a non-enumerable symbol key",
        hidden({ a: 1 }, sym, 2),
        "$",
        "Symbol(s)",
      ],
      [
        "a non-index array property",
        Object.assign([1], { foo: 2 }),
        "$.foo",
        "non-index",
      ],
      [
        "an array symbol property",
        Object.assign([1], { [sym]: 2 }),
        "$",
        "Symbol(s)",
      ],
      [
        "a non-enumerable array property",
        hidden([1], "bar", 2),
        "$.bar",
        "non-index",
      ],
    ])("refuses %s", (_name, value, path, text) => {
      const error = errorOf(() => canonicalJson(value));
      expect(error.path).toBe(path);
      expect(error.message).toContain(text);
    });

    it("still serialises arrays, frozen objects and null-prototype objects", () => {
      expect(canonicalJson([1, 2])).toBe("[1,2]");
      expect(canonicalJson([])).toBe("[]");
      expect(canonicalJson({})).toBe("{}");
      expect(
        canonicalJson(Object.freeze({ b: 1, a: [Object.freeze([2])] })),
      ).toBe('{"a":[[2]],"b":1}');
      const bare = Object.assign(Object.create(null) as object, { b: 1, a: 2 });
      expect(canonicalJson(bare)).toBe('{"a":2,"b":1}');
    });

    // Keys from 2^32-1 up look like indices but are not: length ignores them.
    const withKey = (array: unknown[], key: string, value: unknown) =>
      Object.assign(array, { [key]: value });

    it.each([
      ["4294967295", "secret"],
      ["10000000000", 2],
    ])("refuses the integer-like non-index array key %s (QE repro)", (k, v) => {
      const a = withKey([1], k, v);
      const error = errorOf(() => canonicalJson(a));
      expect(error.path).toBe(`$[${JSON.stringify(k)}]`);
      expect(error.message).toContain("non-index");
      expect(() => sha256Canonical(a)).toThrow(CanonicalJsonError);
    });

    it("names a nested integer-like non-index array key by its path", () => {
      const value = { x: withKey([1], "4294967296", 1) };
      expect(errorOf(() => canonicalJson(value)).path).toBe(
        '$.x["4294967296"]',
      );
    });

    it("accepts the largest real index and reports the hole without walking the length", () => {
      const a: unknown[] = [];
      a[4294967294] = 1;
      expect(a.length).toBe(4294967295);
      const started = performance.now();
      expect(errorOf(() => canonicalJson(a)).path).toBe("$[0]");
      expect(performance.now() - started).toBeLessThan(1000);
    });

    it("refuses any extra key from 2^32-1 up to MAX_SAFE_INTEGER at its own path", () => {
      fc.assert(
        fc.property(
          fc.array(fc.integer()),
          fc.integer({ min: 4294967295, max: Number.MAX_SAFE_INTEGER }),
          (items, k) => {
            const a = withKey([...items], String(k), 0);
            expect(a.length).toBe(items.length);
            expect(errorOf(() => canonicalJson(a)).path).toBe(`$["${k}"]`);
          },
        ),
      );
    });

    it("still serialises a non-enumerable real index", () => {
      expect(canonicalJson(hidden([1, 2], "1", 3))).toBe("[1,3]");
    });

    it("never drops: parse(canonicalJson(v)) equals v and re-encoding is stable", () => {
      const integersOnly = (v: unknown): unknown =>
        JSON.parse(
          JSON.stringify(v, (_k, x: unknown) =>
            typeof x === "number" && Number.isSafeInteger(Math.trunc(x))
              ? Math.trunc(x)
              : typeof x === "number"
                ? 0
                : x,
          ),
        );
      fc.assert(
        fc.property(fc.jsonValue().map(integersOnly), (v) => {
          const text = canonicalJson(v);
          expect(JSON.parse(text)).toEqual(v);
          expect(canonicalJson(JSON.parse(text))).toBe(text);
        }),
      );
    });
  });

  it.each([
    [{ "a.b": 0.5 }, '$["a.b"]'],
    [{ "a[0]": 0.5 }, '$["a[0]"]'],
    [{ "": 0.5 }, '$[""]'],
    [{ a: { "b c": 0.5 } }, '$.a["b c"]'],
    [{ a: [{ $_x1: 0.5 }] }, "$.a[0].$_x1"],
  ])("writes an unambiguous path for odd keys: %j", (value, path) => {
    expect(errorOf(() => canonicalJson(value)).path).toBe(path);
  });

  it("sorts keys by code unit at every depth", () => {
    const value = { b: { b: 1, a: 2, B: 3 }, a: [{ b: 1, a: 2, B: 3 }], B: 0 };
    expect(canonicalJson(value)).toBe(
      '{"B":0,"a":[{"B":3,"a":2,"b":1}],"b":{"B":3,"a":2,"b":1}}',
    );
  });

  it("accepts strings, booleans, null, safe integers, arrays and null-prototype objects", () => {
    const bare = Object.create(null) as Record<string, unknown>;
    bare.k = [true, false, null, -1, Number.MAX_SAFE_INTEGER, 'q"\n'];
    expect(canonicalJson(bare)).toBe(
      `{"k":[true,false,null,-1,${Number.MAX_SAFE_INTEGER},"q\\"\\n"]}`,
    );
  });

  it("serialises -0 as 0 and keeps array order", () => {
    expect(canonicalJson([3, -0, 1])).toBe("[3,0,1]");
  });

  it("has no trailing newline", () => {
    expect(canonicalJson({})).toBe("{}");
  });
});

// Records with unique ids; non-ASCII and astral characters come from the binary unit.
const key = fc.string({ unit: "binary", maxLength: 6 });
const record = fc
  .tuple(
    key,
    fc.uniqueArray(
      fc.tuple(
        key.filter((k) => k !== "id"),
        fc.oneof(fc.integer(), key, fc.boolean(), fc.constant(null)),
      ),
      { selector: ([k]) => k, maxLength: 5 },
    ),
  )
  .map(([id, fields]) => ({ id, fields }));

const build = (
  r: { id: string; fields: [string, unknown][] },
  reverse: boolean,
) =>
  Object.fromEntries(
    reverse
      ? [...r.fields].reverse().concat([["id", r.id]])
      : [["id", r.id], ...r.fields],
  ) as { id: string };

const sortedHash = (records: { id: string }[]) =>
  sha256Canonical([...records].sort((x, y) => byCodeUnit(x.id, y.id)));

describe("canonical hash over shuffles (criterion 3)", () => {
  it("is identical for 1000 generated shuffles", () => {
    const input = fc
      .uniqueArray(record, { selector: (r) => r.id, maxLength: 8 })
      .chain((records) =>
        fc.tuple(
          fc.constant(records),
          fc.shuffledSubarray(records, {
            minLength: records.length,
            maxLength: records.length,
          }),
        ),
      );
    fc.assert(
      fc.property(input, ([original, shuffled]) => {
        // Keys of the shuffled copy are inserted in the reverse order.
        const a = sortedHash(original.map((r) => build(r, false)));
        const b = sortedHash(shuffled.map((r) => build(r, true)));
        expect(b).toBe(a);
      }),
      { numRuns: 1000 },
    );
  });
});
