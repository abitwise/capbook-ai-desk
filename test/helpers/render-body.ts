// CAP-030 criterion 9 (ADR-0002 rule 4): the checks on one rendered block body.
import { expect } from "vitest";
import { ESCAPE_SET } from "../../src/core/model/escape.js";

/** Count of `|` not preceded by an odd run of backslashes: the cell pipes. */
export function cellPipes(line: string): number {
  let n = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] !== "|") continue;
    let run = 0;
    for (let j = i - 1; j >= 0 && line[j] === "\\"; j--) run++;
    if (run % 2 === 0) n++;
  }
  return n;
}

/**
 * Every table row has as many cell pipes as its header row, and the body holds
 * no C0 control other than LF and no raw member of the output escape set.
 */
export function assertSafeBody(body: string): void {
  let header = -1;
  for (const line of body.split("\n")) {
    if (!line.startsWith("|")) {
      header = -1;
      continue;
    }
    if (header === -1) header = cellPipes(line);
    expect(cellPipes(line), line).toBe(header);
  }
  for (const c of body) {
    const cp = c.codePointAt(0) as number;
    expect(cp === 0x0a || cp > 0x1f, `C0 ${cp}`).toBe(true);
    expect(
      ESCAPE_SET.some(([a, b]) => cp >= a && cp <= b),
      `escape-set ${cp}`,
    ).toBe(false);
  }
}
