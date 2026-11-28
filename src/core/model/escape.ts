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

/** Writes each member of the set in `s` as `write(c)`; every other code point is unchanged. */
export function replaceEscapeSet(
  s: string,
  write: (c: string) => string,
): string {
  let out = "";
  for (const c of s)
    out += inEscapeSet(c.codePointAt(0) as number) ? write(c) : c;
  return out;
}

const hex = (cp: number, digits: number) =>
  cp.toString(16).padStart(digits, "0");

function textEscape(s: string, keepLfAndTab: boolean): string {
  let out = "";
  for (const c of s) {
    const cp = c.codePointAt(0) as number;
    if (keepLfAndTab && (cp === 0x0a || cp === 0x09)) out += c;
    else if (cp <= 0x1f || (cp >= 0x7f && cp <= 0x9f))
      out += `\\x${hex(cp, 2)}`;
    else if (inEscapeSet(cp)) out += `\\u{${hex(cp, 4)}}`;
    else out += c;
  }
  return out;
}

/**
 * The value escape, for a value interpolated into a text line: U+0000 to U+001F
 * and U+007F to U+009F as `\xNN` (tab, LF and CR included), every other member
 * of the set as `\u{...}`. A backslash is not escaped: text output is display only.
 */
export function escapeValue(s: string): string {
  return textEscape(s, false);
}

/** The document pass, over a whole stdout or stderr text: the value escape, keeping LF and tab. */
export function escapeDocument(s: string): string {
  return textEscape(s, true);
}
