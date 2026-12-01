import {
  Composer,
  isCollection,
  isScalar,
  Lexer,
  LineCounter,
  Parser,
  stringify,
  visit,
  type CST,
  type Document,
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

// ADR-0001 "YAML parse work (P4)": the parse work of a text, counted over yaml's
// Lexer tokens before parsing (no CST, no nodes). The weights are integers in
// 1/100 KiB of parse heap, [block, flow], calibrated on yaml 2.9.1 and Node
// 26.12.1; a yaml or Node upgrade re-runs the calibration test. This table and
// PARSE_WORK_MAX are the only ones in src (ADR-0006 "The write cap", P4 line).
// P4b (gf-arch65): alias, the block open 55, line, dq and bare; (gf-arch73)
// part g: a close in flow mode weighs 60; (gf-arch75) part h: nest and nestQ.
const PARSE_WEIGHTS = Object.freeze({
  ws: [15, 20],
  scalar: [12, 90],
  open: [55, 110],
  close: [6, 60], // g (gf-arch73, owner-approved 2026-11-30, note 510b0d69): a flow-mode close
  dash: [65, 90],
  qmark: [70, 90],
  colon: [90, 90],
  comma: [15, 30],
  alias: [40, 110],
  line: 22,
  dqByte: 4,
  dqFree: 128,
  bare: 65,
  // h (gf-arch75, owner-approved 2026-12-01, note d281df06): a block
  // collection that is the whole content of a block indicator, block mode only.
  nest: 30,
  nestQ: 50, // the same under a pending `?`
} as const);

/** The parse-work budget: 1408 x 1024 x 100, that is 1408 KiB in 1/100 KiB. */
export const PARSE_WORK_MAX = 144179200;

/** parseBook's fixed reason for a text over the budget; it has no line. */
export const PARSE_WORK_REASON =
  "the file needs more parse work than the limit allows";

function lineBreaks(token: string): number {
  let n = 0;
  for (let i = token.indexOf("\n"); i !== -1; i = token.indexOf("\n", i + 1)) {
    n++;
  }
  return n;
}

/** Part h: the column after `token`, which starts at column `col`. */
function columnAfter(col: number, token: string): number {
  const k = token.lastIndexOf("\n");
  return k === -1 ? col + token.length : token.length - k - 1;
}

/**
 * The parse work of `text` (ADR-0001 "YAML parse work (P4)" with P4b parts a
 * to e). Returns the running sum, and returns at the first addition that takes
 * it over `budget`, so a caller compares the result with the budget. The mode is
 * flow while the flow depth is above 0. A SCALAR marker adds scalar, then its
 * body adds line per `\n`; a quoted token adds scalar, line per `\n` and, for a
 * `"` token longer than dqFree, dqByte per extra character, as one addition; an
 * alias adds alias; `[`/`{` add open in the current mode, then deepen; `]`/`}`
 * lift the depth (never below 0), then add close in the new mode; the
 * flow-error-end token resets the depth to 0 and adds the block ws (gf-arch58);
 * `-`, `?`, `:` and `,` add dash, qmark, colon and comma; every other token adds
 * ws. A node token at depth 0 (a SCALAR marker other than the body marker after
 * a block-scalar header, a quoted token, an alias, a block-scalar header, `[` or
 * `{`) is tallied for its line; a `\n` or `\r\n` at depth 0, after its own ws,
 * and the end of the text each end the line and add bare per tallied node when
 * the line held no `-`, `?` or `:` at depth 0. The budget is checked after
 * every addition.
 * Part h (gf-arch75): the count keeps each token's column (UTF-16 code units
 * since the last line break; the zero-width markers and the BOM add none, as
 * in yaml's indent) and at most one pending indicator. At depth 0 a `-`, `?` or
 * `:` pends at its own column, or, for a `:` that ends an implicit key, at the
 * key's: the column of its first token, anchor or tag included. Spaces, line
 * ends, comments, anchors and tags keep it; any other token clears it. Nest is
 * part of a token's own addition, 30, or nestQ 50 when the pending indicator is
 * `?`: (1) a `-`, `?` or `:` at a greater column, or a `-` at the same column
 * under a pending `:`; (2) the `:` that ends an implicit key whose first token
 * came at a greater column while a `:` or `?` was pending; (3) a `[` or `{` at
 * a greater column under a pending `?`.
 */
export function parseWork(
  text: string,
  budget: number = PARSE_WORK_MAX,
): number {
  const W = PARSE_WEIGHTS;
  let sum = 0;
  let depth = 0;
  let body = false;
  let afterHeader = false;
  let nodes = 0;
  let indicator = false;
  // Part h: the column, the pending indicator ("" for none) and its column, and
  // the line's key: its first token's column (-1 for none), the nest its colon
  // adds, and whether a node came since the line's last indicator.
  let col = 0;
  let pending = "";
  let pendCol = 0;
  let keyCol = -1;
  let keyNest = 0;
  let afterNode = false;
  for (const token of new Lexer().lex(text)) {
    if (body) {
      // The body of a SCALAR marker: its line breaks.
      body = false;
      sum += W.line * lineBreaks(token);
      col = columnAfter(col, token);
      if (token.endsWith("\n")) {
        // A block-scalar body ends its line.
        keyCol = -1;
        afterNode = false;
      }
      if (sum > budget) return sum;
      continue;
    }
    // Part h, before the mode changes.
    let nest = 0;
    const c = token[0];
    const lineEnd = token === "\n" || token === "\r\n";
    if (depth === 0) {
      if (token === "-" || token === "?" || token === ":") {
        if (token === ":" && afterNode) {
          // It ends an implicit key: (2), and it pends at the key's column.
          nest = keyNest;
          pendCol = keyCol;
        } else {
          // (1)
          if (
            pending !== "" &&
            (col > pendCol ||
              (token === "-" && pending === ":" && col === pendCol))
          ) {
            nest = pending === "?" ? W.nestQ : W.nest;
          }
          pendCol = col;
        }
        pending = token;
        keyCol = -1;
        afterNode = false;
      } else if (
        c === "&" ||
        c === "!" ||
        c === "\x1f" ||
        c === '"' ||
        c === "'" ||
        c === "*" ||
        c === "[" ||
        c === "{" ||
        c === "|" ||
        c === ">"
      ) {
        // An anchor, a tag or a node: the line's key starts at the first one.
        if (keyCol === -1) {
          keyCol = col;
          keyNest =
            (pending === ":" || pending === "?") && col > pendCol
              ? pending === "?"
                ? W.nestQ
                : W.nest
              : 0;
        }
        if (c !== "&" && c !== "!") {
          // (3)
          if ((c === "[" || c === "{") && pending === "?" && col > pendCol) {
            nest = W.nestQ;
          }
          pending = "";
          afterNode = true;
        }
      } else if (!lineEnd && c !== " " && c !== "\t" && c !== "#") {
        pending = "";
        keyCol = -1;
        afterNode = false;
      }
    } else if (depth === 1 && (c === "]" || c === "}")) {
      // A flow collection closed at depth 0 is a node (a key only on its line).
      afterNode = keyCol !== -1;
    }
    if (lineEnd) {
      keyCol = -1;
      afterNode = false;
    }
    if (
      token !== "\x02" &&
      token !== "\x18" &&
      token !== "\x1f" &&
      token !== "\ufeff"
    ) {
      col = columnAfter(col, token);
    }
    const mode = depth > 0 ? 1 : 0;
    let add: number;
    let node = false;
    switch (token) {
      case "\x1f":
        body = true;
        add = W.scalar[mode];
        node = !afterHeader;
        afterHeader = false;
        break;
      case "[":
      case "{":
        add = W.open[mode];
        node = true;
        depth++;
        break;
      case "]":
      case "}":
        if (depth > 0) depth--;
        add = W.close[depth > 0 ? 1 : 0];
        break;
      case "\x18":
        depth = 0;
        add = W.ws[0];
        break;
      case "-":
        add = W.dash[mode];
        indicator ||= mode === 0;
        break;
      case "?":
        add = W.qmark[mode];
        indicator ||= mode === 0;
        break;
      case ":":
        add = W.colon[mode];
        indicator ||= mode === 0;
        break;
      case ",":
        add = W.comma[mode];
        break;
      default: {
        const c = token[0];
        if (c === '"' || c === "'") {
          add = W.scalar[mode] + W.line * lineBreaks(token);
          if (c === '"' && token.length > W.dqFree) {
            add += W.dqByte * (token.length - W.dqFree);
          }
          node = true;
        } else if (c === "*") {
          add = W.alias[mode];
          node = true;
        } else {
          add = W.ws[mode];
          if (mode === 0 && (c === "|" || c === ">")) {
            afterHeader = true;
            node = true;
          }
        }
      }
    }
    if (node && mode === 0) nodes++;
    sum += add + nest;
    if (sum > budget) return sum;
    if ((token === "\n" || token === "\r\n") && mode === 0) {
      // The line ends: its bare nodes, as their own addition.
      if (!indicator) {
        sum += W.bare * nodes;
        if (sum > budget) return sum;
      }
      nodes = 0;
      indicator = false;
    }
  }
  if (!indicator) sum += W.bare * nodes;
  return sum;
}

// ADR-0001: YAML 1.2 core schema, unique keys, no merge keys. Custom tags are
// refused below together with every other explicit tag.
const BOOK_PARSE_OPTIONS = Object.freeze({
  schema: "core",
  version: "1.2",
  uniqueKeys: false, // parseBook's own linear pass: ADR-0001 "YAML duplicate keys (R2)"
  merge: false,
} as const);

export type ParseBookResult =
  | { ok: true; value: unknown }
  /** `reason` is fixed text; it never carries file content. */
  | { ok: false; reason: string; line?: number };

const REASONS: Record<string, string> = {
  MULTIPLE_DOCS: "the file holds more than one YAML document",
  TAG_RESOLVE_FAILED: "explicit YAML tags are not allowed",
};

// Part f's stop value: thrown from the composer's error callback once the first
// error is recorded, and caught by identity only, so every other error still
// reaches parseBook's RangeError guard.
const FIRST_ERROR = new Error("parseBook: the first YAML error is recorded");

type ErrorSource = number | readonly [number, ...number[]] | { offset: number };
type OnError = (
  source: ErrorSource,
  code: string,
  message: string,
  warning?: boolean,
) => void;

/**
 * ADR-0001 "YAML parse work (P4)" part f, "YAML pass order" steps 2 and 3: the
 * first-error parse. Drives yaml's Parser (fed to `lineCounter`) and Composer
 * with the fixed options, and keeps only yaml's first error and first warning,
 * as a code and an offset (yaml's `getErrorPos`), never an error object.
 * (1) A top-level `error` token is UNEXPECTED_TOKEN at its offset and never
 * reaches the composer; (2) so is a `doc-end` before any document. (3) The
 * composer's private error callback is replaced: it keeps the first warning,
 * and stops at the first error; yaml's catch blocks report again when the stop
 * passes through them, and the callback throws again without recording. (4) A
 * second `document` token is MULTIPLE_DOCS at its offset, and the parse stops.
 * (5) An error or warning after the first document while a directive is
 * pending belongs to a later document: it is held, dropped when a second
 * document starts, and counts only when the text ends first. (6) Fail closed
 * (gf-arch73): a composed document whose own `errors` or `warnings` list is
 * not empty is refused with its first entry, an error before a warning, at
 * `pos[0]`. Returns the first error, else the first warning, with its line
 * (none for offset -1), or the composed document. Exported for the differential test only; not in
 * src/index.ts.
 */
export function firstErrorParse(
  text: string,
  lineCounter: LineCounter,
):
  | { ok: false; code: string; line?: number }
  | { ok: true; doc: Document.Parsed } {
  let error: { code: string; offset: number } | undefined;
  let warning: { code: string; offset: number } | undefined;
  let heldError: { code: string; offset: number } | undefined;
  let heldWarning: { code: string; offset: number } | undefined;
  let seenDoc = false;
  let pending = false;
  const parser = new Parser(lineCounter.addNewLine);
  const composer = new Composer({ ...BOOK_PARSE_OPTIONS });
  const onError: OnError = (source, code, _message, isWarning) => {
    if (error !== undefined) throw FIRST_ERROR;
    const found = {
      code,
      offset:
        typeof source === "number"
          ? source
          : "offset" in source
            ? source.offset
            : source[0],
    };
    if (seenDoc && pending) {
      if (isWarning === true) heldWarning ??= found;
      else heldError ??= found;
      return;
    }
    if (isWarning === true) {
      warning ??= found;
      return;
    }
    error = found;
    throw FIRST_ERROR;
  };
  (composer as unknown as { onError: OnError }).onError = onError;
  function* tokens(): Generator<CST.Token> {
    for (const token of parser.parse(text)) {
      if (token.type === "error" || (token.type === "doc-end" && !seenDoc)) {
        const found = { code: "UNEXPECTED_TOKEN", offset: token.offset };
        if (seenDoc && pending) {
          heldError ??= found;
          continue;
        }
        error = found;
        throw FIRST_ERROR;
      }
      if (token.type === "directive") pending = true;
      if (token.type === "document") {
        if (seenDoc) {
          error = { code: "MULTIPLE_DOCS", offset: token.offset };
          throw FIRST_ERROR;
        }
        seenDoc = true;
        pending = false;
      }
      yield token;
    }
  }
  const refuse = ({ code, offset }: { code: string; offset: number }) =>
    offset === -1
      ? { ok: false as const, code }
      : { ok: false as const, code, line: lineCounter.linePos(offset).line };
  let doc: Document.Parsed;
  try {
    // compose(..., true, ...) always yields the document, at the end of the
    // text at the latest (yaml's parseDocument relies on the same); a second
    // document never reaches the composer.
    doc = composer.compose(tokens(), true, text.length).next()
      .value as Document.Parsed;
  } catch (err) {
    if (err !== FIRST_ERROR || error === undefined) throw err;
    return refuse(error);
  }
  const first = heldError ?? warning ?? heldWarning;
  if (first !== undefined) return refuse(first);
  // "Fail closed" (gf-arch73): with the callback live, yaml's own lists stay
  // empty. Should a yaml release stop reading it, yaml records its errors and
  // warnings here again; refuse with the first, an error before a warning.
  const listed = doc.errors[0] ?? doc.warnings[0];
  return listed === undefined
    ? { ok: true, doc }
    : refuse({ code: listed.code, offset: listed.pos[0] });
}

/**
 * Reads book YAML under the ADR-0001 options. The caller decodes the bytes
 * (fatal UTF-8) first. Any parser error or warning, any explicit tag (`!foo`,
 * `!!binary`) and any `<<` key fails, naming the line. Then any string scalar,
 * key or value, that is not well-formed (an unpaired surrogate escape such as
 * `"\uD83D"`) fails, naming its line (ADR-0001 "YAML strings"). Then any alias
 * (`*name`) fails, naming its line, before `toJS`, so nothing is expanded
 * (ADR-0001 "YAML aliases", gf-arch42 and gf-arch43). Then any map key that is a
 * list or map fails, naming the key's line (ADR-0001 "YAML map keys", K1). A
 * key that appears twice in one map (checked after any parser error or warning,
 * before tags) and two keys of one map that read as the same JS key (after K1)
 * fail, naming the key's line, in the order of ADR-0001 "YAML pass order". A
 * stack overflow anywhere in the parse is refused with `the file is not valid
 * YAML` and no line; any other error propagates.
 */
export function parseBook(text: string): ParseBookResult {
  try {
    return parseBookPasses(text);
  } catch (err) {
    // A file nested too deep can overflow the stack in yaml's parser, in a
    // visit pass or while building values (deeply nested values; a collection
    // used as a key is refused by K1 before any value is built); refuse it like
    // a compose overflow. Any other error is a bug and propagates.
    if (!(err instanceof RangeError)) throw err;
    return { ok: false, reason: "the file is not valid YAML" };
  }
}

function parseBookPasses(text: string): ParseBookResult {
  // ADR-0001 "YAML pass order" step 1 (P4): bound the parse work before parsing.
  if (parseWork(text) > PARSE_WORK_MAX) {
    return { ok: false, reason: PARSE_WORK_REASON };
  }
  const lineCounter = new LineCounter();
  // Steps 2 and 3 (P4b part f): the first-error parse.
  const parsed = firstErrorParse(text, lineCounter);
  if (!parsed.ok) {
    const reason = Object.hasOwn(REASONS, parsed.code)
      ? (REASONS[parsed.code] ?? "")
      : "the file is not valid YAML";
    return parsed.line === undefined
      ? { ok: false, reason }
      : { ok: false, reason, line: parsed.line };
  }
  const doc = parsed.doc;
  // ADR-0001 "YAML pass order" step 4 (R2): yaml's own check is quadratic.
  const duplicate = firstDuplicateKey(doc);
  if (duplicate !== undefined) {
    return refuseAt("a key appears twice in one map", duplicate, lineCounter);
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
  // A fourth pass (ADR-0001 "YAML pass order" step 8, K1): toJS turns a map key
  // that is a list or map into text, super-linearly when keys nest, so such a
  // key is refused before any value is built. The visit reaches an outer pair
  // before the pairs inside its key.
  let collectionKey: Node | undefined;
  visit(doc, {
    Pair(_, pair) {
      if (isCollection(pair.key)) {
        collectionKey = pair.key;
        return visit.BREAK;
      }
    },
  });
  if (collectionKey !== undefined) {
    const reason = "a map key is a list or map";
    const offset = collectionKey.range?.[0];
    return offset === undefined
      ? { ok: false, reason }
      : { ok: false, reason, line: lineCounter.linePos(offset).line };
  }
  // Step 9 (K2): toJS would keep one of two such keys and drop the other.
  const clash = firstJsKeyClash(doc);
  if (clash !== undefined) {
    return refuseAt(
      "two keys in one map read as the same key",
      clash,
      lineCounter,
    );
  }
  return { ok: true, value: doc.toJS() };
}

function refuseAt(
  reason: string,
  node: Node,
  lineCounter: LineCounter,
): ParseBookResult {
  const offset = node.range?.[0];
  return offset === undefined
    ? { ok: false, reason }
    : { ok: false, reason, line: lineCounter.linePos(offset).line };
}

/**
 * The first clash in document order: per map, the first scalar key whose id is
 * already taken by an earlier key of the same map, and of those the one with
 * the smallest offset. Each key value is read once; one map's ids are held at a
 * time and nothing outlives the visit but the result (ADR-0001, NFR-15). An id
 * of undefined equals nothing; a key that is not a scalar equals nothing.
 */
function firstClash(
  doc: Document,
  idOf: (value: unknown) => unknown,
): Node | undefined {
  let first: Node | undefined;
  visit(doc, {
    Map(_, map) {
      if (map.items.length < 2) return;
      const seen = new Set<unknown>();
      for (const pair of map.items) {
        const key = pair.key;
        if (!isScalar(key)) continue;
        const id = idOf(key.value);
        if (id === undefined) continue;
        if (seen.has(id)) {
          if (
            first === undefined ||
            (key.range?.[0] ?? 0) < (first.range?.[0] ?? 0)
          ) {
            first = key;
          }
          break;
        }
        seen.add(id);
      }
    },
  });
  return first;
}

/**
 * Step 4 (R2), yaml 2.9.1's `mapIncludes` in linear time: two scalar keys of one
 * map are equal when their values are `===` (a Set's SameValueZero, with NaN
 * equal to nothing). A number is never a Set key itself: V8 hashes numbers
 * unseeded, so crafted keys would share one bucket (Security F1). A non-NaN
 * number is keyed by its shortest round-trip text, unique per double, with -0
 * as "0" since -0 === 0; the prefixes keep numbers and strings apart.
 * Exported for the linearity test only; not in src/index.ts.
 */
export function firstDuplicateKey(doc: Document): Node | undefined {
  return firstClash(doc, (v) => {
    if (typeof v === "number") {
      return Number.isNaN(v) ? undefined : "n" + String(v);
    }
    return typeof v === "string" ? "s" + v : v;
  });
}

/**
 * Step 9 (K2): two scalar keys of one map clash when they read as the same JS
 * key, yaml's `stringifyKey` for a scalar (null reads as ""). Exported for the
 * linearity test only; not in src/index.ts.
 */
export function firstJsKeyClash(doc: Document): Node | undefined {
  return firstClash(doc, (v) => {
    if (v === null) return "";
    if (typeof v === "string") return v;
    if (
      typeof v === "number" ||
      typeof v === "boolean" ||
      typeof v === "bigint"
    ) {
      return String(v);
    }
    return undefined;
  });
}
