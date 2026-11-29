import {
  isPair,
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
 * strings"). Then any alias (`*name`) fails, naming its line, before `toJS`, so
 * nothing is expanded (ADR-0001 "YAML aliases", gf-arch42 and gf-arch43). The
 * caller decodes the bytes (fatal UTF-8) first. An anchor whose name yaml's
 * writer rejects, inside a map key that is a list or map, fails, naming its
 * line, after the alias check. A stack overflow anywhere in the parse is
 * refused with `the file is not valid YAML` and no line; any other error
 * propagates.
 */
export function parseBook(text: string): ParseBookResult {
  try {
    return parseBookPasses(text);
  } catch (err) {
    // A file nested too deep can overflow the stack in yaml's parser, in a
    // visit pass or while building values (a deep map used as a key); refuse
    // it like a compose overflow. Any other error is a bug and propagates.
    if (!(err instanceof RangeError)) throw err;
    return { ok: false, reason: "the file is not valid YAML" };
  }
}

// yaml's own anchor-name rule, /[\x00-\x19\s,[\]{}]/ in `anchorIsValid`
// (yaml/dist/doc/anchors.js): a character below U+001A, or one of these. The
// control range is a code-unit test below because lint forbids control
// characters in a regex.
const ANCHOR_NAME_REJECTED = /[\s,[\]{}]/;

function parseBookPasses(text: string): ParseBookResult {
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
  let lone: Node | undefined;
  visit(doc, {
    Scalar(_, node) {
      if (typeof node.value === "string" && !node.value.isWellFormed()) {
        lone = node;
        return visit.BREAK;
      }
    },
  });
  if (lone !== undefined) {
    const reason = "a string holds an unpaired surrogate escape";
    const offset = lone.range?.[0];
    return offset === undefined
      ? { ok: false, reason }
      : { ok: false, reason, line: lineCounter.linePos(offset).line };
  }
  // A third pass, so a tag, merge-key or surrogate refusal wins when both appear.
  let alias: Node | undefined;
  visit(doc, {
    Alias(_, node) {
      alias = node;
      return visit.BREAK;
    },
  });
  if (alias !== undefined) {
    const reason = "YAML aliases (*name) are not allowed";
    const offset = alias.range?.[0];
    return offset === undefined
      ? { ok: false, reason }
      : { ok: false, reason, line: lineCounter.linePos(offset).line };
  }
  // A fourth pass: toJS turns a map key that is a list or map into text, and
  // yaml throws on an anchor name inside it that its writer rejects.
  let badAnchor: Node | undefined;
  visit(doc, {
    Node(_, node, path) {
      if (
        node.anchor !== undefined &&
        (ANCHOR_NAME_REJECTED.test(node.anchor) ||
          [...node.anchor].some((c) => c < "\u001a")) &&
        path.some((p, i) => isPair(p) && path[i + 1] === p.key)
      ) {
        badAnchor = node;
        return visit.BREAK;
      }
    },
  });
  if (badAnchor !== undefined) {
    const reason =
      "an anchor name in a map key holds whitespace or a control character";
    const offset = badAnchor.range?.[0];
    return offset === undefined
      ? { ok: false, reason }
      : { ok: false, reason, line: lineCounter.linePos(offset).line };
  }
  return { ok: true, value: doc.toJS() };
}
