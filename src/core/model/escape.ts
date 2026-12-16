// The output escape set and the two text-mode escapes (ADR-0002 rule 4 and
// ADR-0007 Output, gf-arch15). This is the one copy of the set: canonicalJson,
// stringifyBook and src/cli import it. It is a fixed list of code-point ranges,
// never a Unicode property class, so it cannot move with a Node build's Unicode
// tables (NFR-01). Changing it needs an ADR-0002 amendment first.

/** The 195 code points of the output escape set, as inclusive [first, last] ranges. */
export const ESCAPE_SET: readonly (readonly [number, number])[] = Object.freeze(
  (
    [
      [0x7f, 0x9f], // DEL and the C1 controls
      [0xad, 0xad], // soft hyphen
      [0x61c, 0x61c], // Arabic letter mark
      [0x180e, 0x180e], // Mongolian vowel separator
      [0x200b, 0x200f], // zero-width characters and the LTR/RTL marks
      [0x2028, 0x202e], // line and paragraph separators, bidi embeddings and overrides
      [0x2060, 0x2064], // word joiner and the invisible operators
      [0x2066, 0x206f], // bidi isolates and the deprecated format characters
      [0xfeff, 0xfeff], // zero-width no-break space (BOM)
      [0xfff9, 0xfffb], // interlinear annotation characters
      [0xe0000, 0xe007f], // tag characters
    ] as const
  ).map((range) => Object.freeze(range)),
);

export function inEscapeSet(cp: number): boolean {
  return ESCAPE_SET.some(([first, last]) => cp >= first && cp <= last);
}

// ADR-0002 rule 4 (gf-arch54): one character class built once from ESCAPE_SET,
// each bound as \u{...}, with the g and u flags. The u flag matches whole code
// points, so a member above U+FFFF reaches `write` as its two code units, and a
// lone surrogate is never a member. No property escape and no i flag: the class
// holds no bound of its own and does not follow Node's Unicode tables.
const cp = (n: number) => `\\u{${n.toString(16)}}`;
const ESCAPE_PATTERN = new RegExp(
  `[${ESCAPE_SET.map(([a, b]) => (a === b ? cp(a) : `${cp(a)}-${cp(b)}`)).join("")}]`,
  "gu",
);

/** Writes each member of the set in `s` as `write(c)`; every other code point is unchanged. */
export function replaceEscapeSet(
  s: string,
  write: (c: string) => string,
): string {
  return s.replace(ESCAPE_PATTERN, (c) => write(c));
}

const hex = (cp: number, digits: number) =>
  cp.toString(16).padStart(digits, "0");

function textEscape(s: string, keepLfAndTab: boolean): string {
  // Unchanged runs are sliced whole: adding one character at a time cost 30 or
  // more heap bytes per character on a whole block (NFR-15, CAP-030 R1).
  const parts: string[] = [];
  let from = 0;
  let at = 0;
  for (const c of s) {
    const cp = c.codePointAt(0) as number;
    const escaped =
      cp <= 0x1f
        ? !(keepLfAndTab && (cp === 0x0a || cp === 0x09))
        : cp >= 0x7f && inEscapeSet(cp);
    if (escaped) {
      parts.push(
        s.slice(from, at),
        cp <= 0x9f ? `\\x${hex(cp, 2)}` : `\\u{${hex(cp, 4)}}`,
      );
      from = at + c.length;
    }
    at += c.length;
  }
  parts.push(s.slice(from));
  return parts.join("");
}

/**
 * The value escape, for a value interpolated into a text line: U+0000 to U+001F
 * and U+007F to U+009F as `\xNN` (tab, LF and CR included), every other member
 * of the set as `\u{...}`. A backslash is not escaped: text output is display only.
 */
export function escapeValue(s: string): string {
  return textEscape(s, false);
}

/**
 * The quoted form, for a free-text value in a text line with more than one
 * `label: value` field (ADR-0007 Output, gf-arch51): `"`, the value escape of the
 * value after each `\` is written `\\` and each `"` is written `\"`, then `"`.
 */
export function quoteValue(s: string): string {
  return `"${escapeValue(s.replaceAll("\\", "\\\\").replaceAll('"', '\\"'))}"`;
}

/** The document pass, over a whole stdout or stderr text: the value escape, keeping LF and tab. */
export function escapeDocument(s: string): string {
  return textEscape(s, true);
}

/**
 * ADR-0002 rule 4 (gf-arch18): a value inside a markdown line (a table cell, a
 * list item, the value after a label). A backslash before each of `\`, `` ` ``,
 * `&`, `<`, `[` and `|`, then the value escape, so the value holds no line break.
 */
export function mdInline(value: string): string {
  return escapeValue(value.replace(/[\\`&<[|]/g, (c) => `\\${c}`));
}

/**
 * ADR-0002 rule 4 (gf-arch18): a whole text embedded in a pack. The document
 * pass, then a backtick fence one longer than the longest backtick run in the
 * text, at least 3, with the fixed `info` word. No CAP-030 caller (CAP-026).
 */
export function mdFence(text: string, info: string): string {
  let longest = 0;
  for (const [run] of text.matchAll(/`+/g))
    longest = Math.max(longest, run.length);
  const fence = "`".repeat(Math.max(3, longest + 1));
  const body = escapeDocument(text);
  return `${fence}${info}\n${body}${body.endsWith("\n") ? "" : "\n"}${fence}\n`;
}
