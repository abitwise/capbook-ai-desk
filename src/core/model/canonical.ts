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

function encode(value: unknown, path: string): string {
  if (
    value === null ||
    typeof value === "boolean" ||
    typeof value === "string"
  ) {
    return JSON.stringify(value);
  }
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
    const items: string[] = [];
    for (let i = 0; i < value.length; i++) {
      const itemPath = `${path}[${i}]`;
      if (!(i in value)) throw new CanonicalJsonError(itemPath, "array hole");
      items.push(encode(value[i], itemPath));
    }
    return `[${items.join(",")}]`;
  }
  if (typeof value === "object") {
    if (!isPlainObject(value)) {
      throw new CanonicalJsonError(path, "not a plain object");
    }
    const members = Object.keys(value)
      .sort(byCodeUnit)
      .map(
        (key) =>
          `${JSON.stringify(key)}:${encode(value[key], `${path}.${key}`)}`,
      );
    return `{${members.join(",")}}`;
  }
  throw new CanonicalJsonError(path, `unsupported type ${typeof value}`);
}

/**
 * Serialises a value as canonical JSON (ADR-0002): object keys sorted by
 * code unit, arrays in caller order, no whitespace, no trailing newline.
 * Accepts strings, booleans, null, safe integers, arrays and plain objects;
 * anything else throws a CanonicalJsonError naming its path.
 */
export function canonicalJson(value: unknown): string {
  return encode(value, "$");
}
