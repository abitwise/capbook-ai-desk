// Publish guard (CAP-054; Security/NFR item A6 in context cap-001; owner decision
// 4cacb766 item 2): package.json holds the interim `"private": true`, so npm refuses
// `npm publish` until the packaging decision (O-7) is made. Removing the flag is a
// deliberate first-publish change that also edits this test.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function privateProblems(manifest: unknown): string[] {
  const seen =
    typeof manifest === "object" && manifest !== null && "private" in manifest
      ? JSON.stringify((manifest as { private: unknown }).private)
      : "missing";
  return seen === "true"
    ? []
    : [`package.json "private" must be the boolean true, got ${seen}`];
}

const manifest = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../package.json", import.meta.url)),
    "utf8",
  ),
) as Record<string, unknown>;

describe("package.json private flag", () => {
  it("is the boolean true in the repository package.json", () => {
    expect(typeof manifest.private).toBe("boolean");
    expect(manifest.private).toBe(true);
    expect(privateProblems(manifest)).toEqual([]);
  });

  it("names the field when private is missing", () => {
    const copy = structuredClone(manifest);
    delete copy.private;
    const problems = privateProblems(copy);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('"private"');
    expect(problems[0]).toContain("missing");
  });

  it("names the field when private is false", () => {
    const problems = privateProblems({
      ...structuredClone(manifest),
      private: false,
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('"private"');
    expect(problems[0]).toContain("false");
  });

  it('names the field when private is the string "true"', () => {
    const problems = privateProblems({
      ...structuredClone(manifest),
      private: "true",
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('"private"');
    expect(problems[0]).toContain('"true"');
  });
});
