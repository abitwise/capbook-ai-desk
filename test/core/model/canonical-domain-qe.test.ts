// QE (CAP-055): rule 4 object-domain cases the engineer's tests leave open
// (ADR-0002 rule 4, gf-arch16). Each fails on a hand mutation the existing suite
// survives: the probe methods read on each call instead of once at module load,
// and the brand rows run after checkOwnKeys instead of before it.
import { describe, expect, it } from "vitest";
import {
  CanonicalJsonError,
  canonicalJson,
} from "../../../src/core/model/canonical.js";

function errorOf(fn: () => unknown): CanonicalJsonError {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(CanonicalJsonError);
    return err as CanonicalJsonError;
  }
  throw new Error("expected a CanonicalJsonError");
}

/** Replaces `proto[name]` with a method that never throws, for the length of `fn`. */
function withPatched(proto: object, name: string, fn: () => void): void {
  const saved = Object.getOwnPropertyDescriptor(proto, name);
  expect(saved).toBeDefined();
  Object.defineProperty(proto, name, {
    ...saved,
    value: () => true,
  });
  try {
    fn();
  } finally {
    Object.defineProperty(proto, name, saved as PropertyDescriptor);
  }
}

describe("QE: the two probes are read once, at module load (ADR-0002 rule 4)", () => {
  it.each([
    ["WeakRef.prototype.deref", WeakRef.prototype, "deref"],
    [
      "FinalizationRegistry.prototype.unregister",
      FinalizationRegistry.prototype,
      "unregister",
    ],
  ] as const)(
    "a later swap of %s changes no result",
    (_name, proto, method) => {
      withPatched(proto, method, () => {
        // A non-throwing method read live would brand every empty object.
        expect(canonicalJson({})).toBe("{}");
        expect(canonicalJson({ v: Object.create(null) as object })).toBe(
          '{"v":{}}',
        );
        // The real method still finds the real brand.
        const ref = Object.setPrototypeOf(new WeakRef({}), null) as object;
        expect(errorOf(() => canonicalJson(ref)).path).toBe("$");
        const reg = Object.setPrototypeOf(
          new FinalizationRegistry(() => undefined),
          null,
        ) as object;
        expect(errorOf(() => canonicalJson({ v: reg })).path).toBe("$.v");
      });
      expect(Object.hasOwn(proto, method)).toBe(true);
    },
  );
});

describe("QE: the brand rows run before checkOwnKeys (ADR-0002 rule 4 order)", () => {
  it.each([
    [
      "an accessor",
      (m: object) =>
        Object.defineProperty(m, "a", { get: () => 1, enumerable: true }),
    ],
    ["a symbol key", (m: object) => Object.assign(m, { [Symbol("s")]: 1 })],
    [
      "a non-enumerable key",
      (m: object) => Object.defineProperty(m, "a", { value: 1 }),
    ],
  ])(
    "refuses a null-prototype Map with %s at the object's own path",
    (_name, addKey) => {
      const map = addKey(Object.setPrototypeOf(new Map(), null) as object);
      // checkOwnKeys first would report the key's path ($.a or $), never the brand.
      const err = errorOf(() => canonicalJson({ v: map }));
      expect(err.path).toBe("$.v");
      expect(err.message).toContain("Map");
    },
  );

  it.each([
    ["Map", () => new Map()],
    ["Date", () => new Date(0)],
    ["generator object", () => (function* g() {})()],
    ["WeakRef", () => new WeakRef({})],
    ["FinalizationRegistry", () => new FinalizationRegistry(() => undefined)],
  ])("names the brand %s in the reason", (brand, make) => {
    const value = Object.setPrototypeOf(make(), null) as object;
    expect(errorOf(() => canonicalJson(value)).message).toContain(brand);
  });
});
