import { stringify } from "yaml";

// Every option fixed in one place (ADR-0002 rule 4); never pass options per call.
const BOOK_YAML_OPTIONS = Object.freeze({
  indent: 2,
  lineWidth: 0,
  minContentWidth: 0,
  collectionStyle: "block",
  aliasDuplicateObjects: false,
} as const);

/**
 * Writes book YAML with fixed options. Keeps the caller's key order: the
 * caller passes schema fields in schema order and sorts data maps (rule 3).
 * Output is LF and ends with exactly one newline.
 */
export function stringifyBook(value: unknown): string {
  return stringify(value, BOOK_YAML_OPTIONS);
}
