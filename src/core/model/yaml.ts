import {
  isScalar,
  LineCounter,
  parseDocument,
  stringify,
  visit,
  type Node,
} from "yaml";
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

// ADR-0001: YAML 1.2 core schema, unique keys, no merge keys. Custom tags are
// refused below together with every other explicit tag.
const BOOK_PARSE_OPTIONS = Object.freeze({
  schema: "core",
  version: "1.2",
  uniqueKeys: true,
  merge: false,
} as const);

export type ParseBookResult =
  | { ok: true; value: unknown }
  /** `reason` is fixed text; it never carries file content. */
  | { ok: false; reason: string; line?: number };

const REASONS: Record<string, string> = {
  DUPLICATE_KEY: "a key appears twice in one map",
  MULTIPLE_DOCS: "the file holds more than one YAML document",
  TAG_RESOLVE_FAILED: "explicit YAML tags are not allowed",
};

/**
 * Reads book YAML under the ADR-0001 options. Any parser error or warning, any
 * explicit tag (`!foo`, `!!binary`) and any `<<` key fails, naming the line.
 * Then any string scalar, key or value, that is not well-formed (an unpaired
 * surrogate escape such as `"\uD83D"`) fails, naming its line (ADR-0001 "YAML
 * strings"). The caller decodes the bytes (fatal UTF-8) first.
 */
export function parseBook(text: string): ParseBookResult {
  return parse(text, false);
}

const ALIAS_REASON = "YAML aliases (*name) are not allowed";

/**
 * parseBook with every alias (`*name`) refused before any value is built, naming
 * the alias's line (ADR-0001 gf-arch42): the policy file and a stored policy
 * version (CAP-010), later the trade batch and the `instruments set` file. An
 * anchor alone is accepted. The alias check shares the surrogate pass, so the
 * first offending node in document order wins there, and a tag or merge-key
 * refusal still wins over both.
 */
export function parseBookNoAliases(text: string): ParseBookResult {
  return parse(text, true);
}

function parse(text: string, refuseAliases: boolean): ParseBookResult {
  const lineCounter = new LineCounter();
  const doc = parseDocument(text, { ...BOOK_PARSE_OPTIONS, lineCounter });
  const first = doc.errors[0] ?? doc.warnings[0];
  if (first !== undefined) {
    const reason = Object.hasOwn(REASONS, first.code)
      ? (REASONS[first.code] ?? "")
      : "the file is not valid YAML";
    const line = first.linePos?.[0].line;
    return line === undefined
      ? { ok: false, reason }
      : { ok: false, reason, line };
  }
  let refused: { reason: string; node: Node } | undefined;
  visit(doc, {
    Pair(_, pair) {
      if (isScalar(pair.key) && pair.key.value === "<<") {
        refused = { reason: "merge keys (<<) are not allowed", node: pair.key };
        return visit.BREAK;
      }
    },
    Node(_, node) {
      if (node.tag !== undefined) {
        refused = { reason: REASONS.TAG_RESOLVE_FAILED ?? "", node };
        return visit.BREAK;
      }
    },
  });
  if (refused !== undefined) {
    const offset = refused.node.range?.[0];
    return offset === undefined
      ? { ok: false, reason: refused.reason }
      : {
          ok: false,
          reason: refused.reason,
          line: lineCounter.linePos(offset).line,
        };
  }
  // A second pass, so a tag or merge-key refusal wins when both appear.
  let lone: { reason: string; node: Node } | undefined;
  visit(doc, {
    Scalar(_, node) {
      if (typeof node.value === "string" && !node.value.isWellFormed()) {
        lone = { reason: "a string holds an unpaired surrogate escape", node };
        return visit.BREAK;
      }
    },
    Alias(_, node) {
      if (refuseAliases) {
        lone = { reason: ALIAS_REASON, node };
        return visit.BREAK;
      }
    },
  });
  if (lone !== undefined) {
    const { reason } = lone;
    const offset = lone.node.range?.[0];
    return offset === undefined
      ? { ok: false, reason }
      : { ok: false, reason, line: lineCounter.linePos(offset).line };
  }
  try {
    return { ok: true, value: doc.toJS() };
  } catch {
    // yaml throws a ReferenceError past its alias-count limit (an alias bomb).
    return { ok: false, reason: "the file uses too many YAML aliases" };
  }
}
