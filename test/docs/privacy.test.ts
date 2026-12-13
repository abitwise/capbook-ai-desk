// CAP-068 criteria 1 to 4 (docs half): docs/privacy.md has the four headings,
// commands.md links to it, the model-provider section carries its words, the
// permanent section names every IMMUTABLE directory read from writer.ts, and
// the removal section names every code the measurement test asserts.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { REMOVAL, type RemovalRun } from "../helpers/privacy.js";

const repo = path.resolve(import.meta.dirname, "../..");
const read = (rel: string) => readFileSync(path.join(repo, rel), "utf8");

const HEADINGS = [
  "What reaches your model provider",
  "Book history is permanent",
  "Pushing the book",
  "Removing data",
] as const;

/** The `## ` lines outside code fences, without the marker. */
function h2(text: string): string[] {
  let fenced = false;
  const out: string[] = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    else if (!fenced && line.startsWith("## ")) out.push(line.slice(3));
  }
  return out;
}

/** The text from `## <heading>` to the next `## ` line. */
function section(text: string, heading: string): string {
  const start = text.indexOf(`## ${heading}\n`);
  expect(start, heading).toBeGreaterThan(-1);
  const next = text.indexOf("\n## ", start + 1);
  return text.slice(start, next === -1 ? undefined : next);
}

describe("CAP-068 docs/privacy.md", () => {
  it("C1a: exactly the four second-level headings, in order", () => {
    expect(h2(read("docs/privacy.md"))).toEqual([...HEADINGS]);
  });

  it("C1b: commands.md links to privacy.md within its first 20 lines", () => {
    const head = read("docs/commands.md").split("\n").slice(0, 20);
    expect(head.some((l) => l.includes("](privacy.md)"))).toBe(true);
  });

  it("C2: the provider section says model provider and telemetry", () => {
    const s = section(read("docs/privacy.md"), HEADINGS[0]);
    expect(s).toContain("model provider");
    expect(s).toContain("telemetry");
  });

  it("C3: every IMMUTABLE directory of writer.ts is in the permanent section", () => {
    const src = read("src/core/book/writer.ts");
    const start = src.indexOf("const IMMUTABLE = [");
    expect(start).toBeGreaterThan(-1);
    const cut = src.slice(start, src.indexOf("];", start));
    const regexLines = cut.split("\n").filter((l) => l.trim().startsWith("/^"));
    const prefixes = regexLines
      .map((l) => /^\s*\/\^([a-z]+)\\\//.exec(l)?.[1])
      .filter((p): p is string => p !== undefined);
    // Non-vacuous: a parse that finds nothing, or misses a line, fails.
    expect(prefixes.length).toBeGreaterThan(0);
    expect(prefixes).toHaveLength(regexLines.length);
    const s = section(read("docs/privacy.md"), HEADINGS[1]);
    for (const p of prefixes) expect(s, p).toContain(`${p}/`);
  });

  it("C4-doc: every asserted removal code is named in the removal section", () => {
    const s = section(read("docs/privacy.md"), HEADINGS[3]);
    for (const c of ["a", "b"] as const) {
      for (const run of ["doctor", "import", "adopt"] as RemovalRun[]) {
        const e = REMOVAL[c][run];
        for (const code of [...e.errors, ...e.warnings])
          expect(s, `${c}/${run}/${code}`).toContain(`\`${code}\``);
      }
    }
  });
});
