// The rule 4 object domain and the own-property hole check (ADR-0002 rule 4,
// gf-arch16; CAP-005 QE gaps 1 and 2). Tests assert the error class and the
// path, never the wording, except where criterion 10 pins main's reason.
import { describe, expect, it } from "vitest";
import {
  CanonicalJsonError,
  canonicalJson,
} from "../../../src/core/model/canonical.js";
import { sha256Canonical } from "../../../src/core/model/hash.js";

function errorOf(fn: () => unknown): CanonicalJsonError {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(CanonicalJsonError);
    return err as CanonicalJsonError;
  }
  throw new Error("expected a CanonicalJsonError");
}

const weakTarget = {};
// Each factory builds a fresh built-in; one per ADR-0002 rule 4 deny-list row.
const builtins: [string, () => object][] = [
  ["Map", () => new Map([[1, 2]])],
  ["Set", () => new Set([1])],
  ["WeakMap", () => new WeakMap([[weakTarget, 1]])],
  ["WeakSet", () => new WeakSet([weakTarget])],
  ["Date", () => new Date(5)],
  ["boxed Number", () => Object(1) as object],
  ["boxed String", () => Object("s") as object],
  ["boxed Boolean", () => Object(true) as object],
  ["boxed Symbol", () => Object(Symbol("s")) as object],
  ["boxed BigInt", () => Object(1n) as object],
  ["Promise", () => Promise.resolve(1)],
  ["ArrayBuffer", () => new ArrayBuffer(2)],
  ["SharedArrayBuffer", () => new SharedArrayBuffer(2)],
  ["Uint8Array", () => new Uint8Array([1, 2])],
  ["DataView", () => new DataView(new ArrayBuffer(2))],
  [
    "sync generator object",
    () =>
      (function* gen() {
        yield 1;
      })(),
  ],
  [
    "async generator object",
    () =>
      (async function* gen() {
        yield await Promise.resolve(1);
      })(),
  ],
  ["Map iterator", () => new Map([[1, 2]]).entries()],
  ["Set iterator", () => new Set([1]).values()],
  ["WeakRef", () => new WeakRef(weakTarget)],
  ["FinalizationRegistry", () => new FinalizationRegistry(() => undefined)],
];
// Float16Array is not in the es2024 lib types; test it where the build has it.
const float16 = (globalThis as Record<string, unknown>).Float16Array as
  (new (values: number[]) => object) | undefined;
if (float16 !== undefined) {
  builtins.push(["Float16Array", () => new float16([1, 2])]);
}

const protos: [string, object | null][] = [
  ["null", null],
  ["Object.prototype", Object.prototype],
];

describe("rule 4 object domain: built-ins with a swapped prototype (criterion 9)", () => {
  const cases = builtins.flatMap(([name, make]) =>
    protos.map(([protoName, proto]) => [name, protoName, make, proto] as const),
  );

  it.each(cases)(
    "refuses %s with prototype %s at $ and at $.v",
    (_name, _protoName, make, proto) => {
      const top = Object.setPrototypeOf(make(), proto) as object;
      expect(errorOf(() => canonicalJson(top)).path).toBe("$");
      expect(() => sha256Canonical(top)).toThrow(CanonicalJsonError);

      const nested = { v: Object.setPrototypeOf(make(), proto) as object };
      expect(errorOf(() => canonicalJson(nested)).path).toBe("$.v");
      expect(() => sha256Canonical(nested)).toThrow(CanonicalJsonError);
    },
  );

  it("covers the required rows", () => {
    const names = builtins.map(([name]) => name);
    for (const required of [
      "Uint8Array",
      "DataView",
      "boxed Number",
      "boxed String",
      "boxed Boolean",
      "boxed Symbol",
      "boxed BigInt",
      "sync generator object",
      "async generator object",
      "WeakRef",
      "FinalizationRegistry",
    ]) {
      expect(names).toContain(required);
    }
  });
});

describe("rule 4 prototype check unchanged (criterion 10)", () => {
  it("refuses a Map with its own prototype as before, at the same path", () => {
    const top = errorOf(() => canonicalJson(new Map()));
    expect(top.path).toBe("$");
    expect(top.message).toBe("canonical JSON: not a plain object at $");
    const nested = errorOf(() => canonicalJson({ v: new Map() }));
    expect(nested.message).toBe("canonical JSON: not a plain object at $.v");
  });
});

describe("array holes are own-property checked (criterion 11)", () => {
  // eslint-disable-next-line no-sparse-arrays -- the hole is the case under test
  const holey = () => [1, , 3];

  it.each([
    ["Array.prototype", Array.prototype],
    ["Object.prototype", Object.prototype],
  ])("refuses a hole that %s[1] would fill", (_name, proto) => {
    const target = proto as unknown as Record<number, unknown>;
    target[1] = "P";
    try {
      expect(errorOf(() => canonicalJson(holey())).path).toBe("$[1]");
    } finally {
      delete target[1];
    }
    expect(Object.hasOwn(proto, 1)).toBe(false);
  });
});

describe("rule 4 accepted objects keep their bytes (criterion 12)", () => {
  // Expected strings measured on main 7b2a5d2, before this change.
  const groups = /(?<y>\d{4})-(?<m>\d{2})/.exec("2026-11")?.groups;
  it.each([
    ["a literal", { b: 1, a: "x" }, '{"a":"x","b":1}'],
    [
      "Object.create(null) with properties",
      Object.assign(Object.create(null) as object, { z: 1, a: [true, null] }),
      '{"a":[true,null],"z":1}',
    ],
    [
      "JSON.parse with a __proto__ key",
      JSON.parse('{"__proto__":1,"b":2}') as unknown,
      '{"__proto__":1,"b":2}',
    ],
    [
      "an Object.groupBy result",
      Object.groupBy([1, 2, 3], (n) => (n % 2 ? "odd" : "even")),
      '{"even":[2],"odd":[1,3]}',
    ],
    ["a RegExp groups object", groups, '{"m":"11","y":"2026"}'],
    ["a frozen object", Object.freeze({ k: "v", n: 2 }), '{"k":"v","n":2}'],
    ["an empty literal (the probes run)", {}, "{}"],
    ["an empty null-prototype object", Object.create(null) as object, "{}"],
  ])("writes %s unchanged", (_name, value, expected) => {
    expect(canonicalJson(value)).toBe(expected);
  });
});
