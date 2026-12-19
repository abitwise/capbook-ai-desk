// CAP-166 criterion 8 (CAP-026 C26-1, CAP-025 C25-2): docs/privacy.md says what a
// stored context pack holds, that removing a source leaves its copies in packs,
// and that pushing the book sends the run records too.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const lines = readFileSync(
  new URL("../../docs/privacy.md", import.meta.url),
  "utf8",
).split("\n");

/** The lines from `## <heading>` to the next `## ` line. */
function section(heading: string): string[] {
  const start = lines.indexOf(`## ${heading}`);
  expect(start, heading).toBeGreaterThan(-1);
  const end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  return lines.slice(start, end === -1 ? undefined : end);
}

it("the packs paragraph comes directly after the list in Book history is permanent", () => {
  const body = section("Book history is permanent");
  const first = body.findIndex((l) => l.startsWith("- "));
  const last = body.findLastIndex((l) => l.startsWith("- "));
  expect(first).toBeGreaterThan(-1);
  expect(body.slice(first, last + 1).every((l) => l.startsWith("- "))).toBe(
    true,
  );
  const after = body.slice(last + 1).find((l) => l !== "");
  expect(after).toBe(
    "A stored context pack is a copy of the parts of the book a role needed. It can hold positions, account ids, policy, strategy, strategy digest, profile, open unknowns and report text. Removing a version or an import file does not remove the copies in packs.",
  );
});

it("Pushing the book names the run records", () => {
  expect(section("Pushing the book").join("\n")).toContain(
    "every stored version, every raw import file, every run record (manifests, proposals and context packs) and the ledger",
  );
});
