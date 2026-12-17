// CAP-026 criterion 23 (ADR-0032 decision 4b): the privacy doc names the stored
// packs among what the book keeps for good, right after the proposals.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("criterion 23: the packs line follows the proposals line in Book history is permanent", () => {
  const lines = readFileSync(
    new URL("../../docs/privacy.md", import.meta.url),
    "utf8",
  ).split("\n");
  const start = lines.indexOf("## Book history is permanent");
  const end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  const section = lines.slice(start, end);
  const at = section.findIndex((l) =>
    l.startsWith("- `runs/<run>/proposals/`"),
  );
  expect(start).toBeGreaterThan(-1);
  expect(at).toBeGreaterThan(-1);
  expect(section[at + 1]).toBe(
    "- `runs/<run>/packs/`: every context pack a run stored.",
  );
});
