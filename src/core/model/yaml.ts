import { stringify } from "yaml";
import { replaceEscapeSet } from "./escape.js";

// Every option fixed in one place (ADR-0002 rule 4); never pass options per call.
const BOOK_YAML_OPTIONS = Object.freeze({
  indent: 2,
  lineWidth: 0,
  minContentWidth: 0,
  collectionStyle: "block",
  aliasDuplicateObjects: false,
  // Every string scalar, keys included, double-quoted, so no block scalar and no
  // plain scalar a YAML 1.1 reader could take for another type (gf-arch18).
  defaultStringType: "QUOTE_DOUBLE",
  defaultKeyType: null,
} as const);

/** A YAML escape: \u and 4 lowercase hex digits, or \U and 8 above U+FFFF. */
function yamlEscape(c: string): string {
  const cp = c.codePointAt(0) as number;
  return cp > 0xffff
    ? `\\U${cp.toString(16).padStart(8, "0")}`
    : `\\u${cp.toString(16).padStart(4, "0")}`;
}

/**
 * Writes book YAML with fixed options, then each member of the output escape
 * set as a YAML escape (ADR-0002 rule 4). Every string sits in double quotes and
 * no member is YAML syntax, so the one pass is exact. Keeps the caller's key
 * order: the caller passes schema fields in schema order and sorts data maps
 * (rule 3).
 * Output is LF and ends with exactly one newline.
 */
export function stringifyBook(value: unknown): string {
  // yaml returns undefined for a top-level undefined or function; the string type must hold.
  const out: unknown = stringify(value, BOOK_YAML_OPTIONS);
  if (typeof out !== "string") {
    throw new TypeError("stringifyBook: value has no YAML form");
  }
  return replaceEscapeSet(out, yamlEscape);
}
