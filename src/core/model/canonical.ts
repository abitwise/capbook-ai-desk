import * as types from "node:util/types";
import { replaceEscapeSet } from "./escape.js";
import { byCodeUnit } from "./order.js";

/** Thrown when a value has no canonical JSON form. `path` names it, e.g. `$.a[1].b`. */
export class CanonicalJsonError extends Error {
  readonly path: string;

  constructor(path: string, reason: string) {
    super(`canonical JSON: ${reason} at ${path}`);
    this.name = "CanonicalJsonError";
    this.path = path;
  }
}

function isPlainObject(value: object): value is Record<string, unknown> {
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

// ADR-0002 rule 4 (gf-arch16): built-ins that keep their data in internal slots
// are refused whatever their prototype, so a swapped one never writes as "{}".
const BRANDS: readonly (readonly [string, (value: object) => boolean])[] = [
  ["Map", types.isMap],
  ["Set", types.isSet],
  ["WeakMap", types.isWeakMap],
  ["WeakSet", types.isWeakSet],
  ["Date", types.isDate],
  ["boxed primitive", types.isBoxedPrimitive],
  ["Promise", types.isPromise],
  ["ArrayBuffer", types.isArrayBuffer],
  ["SharedArrayBuffer", types.isSharedArrayBuffer],
  ["ArrayBuffer view", types.isArrayBufferView],
  ["generator object", types.isGeneratorObject],
  ["Map iterator", types.isMapIterator],
  ["Set iterator", types.isSetIterator],
];

// node:util/types has no WeakRef or FinalizationRegistry check. Each method
// starts with RequireInternalSlot, so it throws exactly when the brand is
// missing, and changes no state. Read once, at module load, with Reflect.get,
// and always called with an explicit receiver through Reflect.apply.
type Probe = (this: object, ...args: object[]) => unknown;
const PROBES: readonly (readonly [string, Probe, () => object[]])[] = [
  ["WeakRef", Reflect.get(WeakRef.prototype, "deref"), () => []],
  [
    "FinalizationRegistry",
    Reflect.get(FinalizationRegistry.prototype, "unregister"),
    () => [{}], // a fresh token each call
  ],
];

function probeBrand(value: object): string | undefined {
  for (const [brand, method, args] of PROBES) {
    try {
      Reflect.apply(method, value, args());
      return brand;
    } catch {
      // not this brand
    }
  }
  return undefined;
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
const ARRAY_INDEX = /^(0|[1-9][0-9]*)$/;

/** Error path for an object key: `.key` for an identifier, else `["key"]`, so a "." or "[" in a key stays unambiguous. */
function keyPath(path: string, key: string): string {
  return IDENTIFIER.test(key)
    ? `${path}.${key}`
    : `${path}[${JSON.stringify(key)}]`;
}

/**
 * Refuses an own property that JSON output would drop silently: a symbol key,
 * a non-enumerable property, or (for an array) a key other than an index
 * below `length` or `length` itself. `length` is an own non-enumerable
 * property of every array. A key like "4294967295" matches the index pattern
 * but is not an index (it is >= 2^32-1, so `length` ignores it); the bound
 * check refuses it.
 */
function checkOwnKeys(value: object, path: string): void {
  const isArray = Array.isArray(value);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key === "symbol") {
      throw new CanonicalJsonError(
        path,
        `symbol key ${key.toString()} has no JSON form`,
      );
    }
    if (
      isArray &&
      (key === "length" ||
        (ARRAY_INDEX.test(key) && Number(key) < value.length))
    ) {
      continue;
    }
    if (isArray) {
      throw new CanonicalJsonError(
        keyPath(path, key),
        "array has a non-index property",
      );
    }
    if (!Object.prototype.propertyIsEnumerable.call(value, key)) {
      throw new CanonicalJsonError(
        keyPath(path, key),
        "non-enumerable property",
      );
    }
  }
}

/**
 * A JSON string as JSON.stringify writes it, then each member of the output
 * escape set as a lowercase \u escape per UTF-16 code unit, so two above U+FFFF
 * (ADR-0002 rule 4). No member is JSON syntax, so the one pass is exact.
 */
function quote(s: string): string {
  const unit = (n: number) => `\\u${n.toString(16).padStart(4, "0")}`;
  return replaceEscapeSet(JSON.stringify(s), (c) =>
    c.length === 1
      ? unit(c.charCodeAt(0))
      : unit(c.charCodeAt(0)) + unit(c.charCodeAt(1)),
  );
}

function encode(value: unknown, path: string): string {
  if (value === null || typeof value === "boolean") {
    return JSON.stringify(value);
  }
  if (typeof value === "string") return quote(value);
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) {
      throw new CanonicalJsonError(
        path,
        `number ${String(value)} is not a safe integer (use a decimal string)`,
      );
    }
    // String(-0) is "0", so -0 serialises as 0.
    return String(value);
  }
  if (Array.isArray(value)) {
    checkOwnKeys(value, path);
    const items: string[] = [];
    for (let i = 0; i < value.length; i++) {
      const itemPath = `${path}[${i}]`;
      if (!Object.hasOwn(value, i))
        throw new CanonicalJsonError(itemPath, "array hole");
      items.push(encode(value[i], itemPath));
    }
    return `[${items.join(",")}]`;
  }
  if (typeof value === "object") {
    if (!isPlainObject(value)) {
      throw new CanonicalJsonError(path, "not a plain object");
    }
    const brand = BRANDS.find(([, is]) => is(value))?.[0];
    if (brand !== undefined) {
      throw new CanonicalJsonError(
        path,
        `built-in ${brand} is not a plain object`,
      );
    }
    checkOwnKeys(value, path);
    // A probe throws on every other object (slow), so it runs only with no own keys.
    const probed =
      Reflect.ownKeys(value).length === 0 ? probeBrand(value) : undefined;
    if (probed !== undefined) {
      throw new CanonicalJsonError(
        path,
        `built-in ${probed} is not a plain object`,
      );
    }
    const members = Object.keys(value)
      .sort(byCodeUnit)
      .map((key) => `${quote(key)}:${encode(value[key], keyPath(path, key))}`);
    return `{${members.join(",")}}`;
  }
  throw new CanonicalJsonError(path, `unsupported type ${typeof value}`);
}

/**
 * The text of a number that owner-authored configuration holds and a derived
 * ref hashes (ADR-0034 decision 1, ADR-0002 rule 4 exception, owner option A):
 * ECMAScript Number::toString, so `-0` is "0" and a value below 1e-6 is in
 * exponent form. Only the exposure shares of `instruments=` use it today.
 */
export function numberText(x: number): string {
  if (!Number.isFinite(x)) throw new RangeError("numberText: not finite");
  return String(x);
}

/**
 * Serialises a value as canonical JSON (ADR-0002): object keys sorted by
 * code unit, arrays in caller order, no whitespace, no trailing newline.
 * Accepts strings, booleans, null, safe integers, arrays and plain objects;
 * anything else, and any property it would drop, throws a CanonicalJsonError
 * naming its path.
 */
export function canonicalJson(value: unknown): string {
  return encode(value, "$");
}
