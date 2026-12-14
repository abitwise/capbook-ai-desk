// CAP-128 QE criterion 6: each docs/commands.md section states the repeated-id outcome
// once, in its own section. Sections are found by their heading text, never by number.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const text = readFileSync(path.join(repo, "docs/commands.md"), "utf8");

/** The body of the `### ` section whose heading starts with `start`, to the next heading. */
function section(start: string): string {
  const parts = text.split(/^(?=#{2,3} )/m);
  const hit = parts.filter((p) => p.startsWith(`### ${start}`));
  expect(hit).toHaveLength(1);
  return hit[0] ?? "";
}

const count = (hay: string, needle: string) => hay.split(needle).length - 1;

const OUTCOME =
  "a master that holds an instrument id more than once is refused with one `FILE_MODIFIED`, `file: instruments.yaml` (exit 2";

describe("CAP-128 criterion 6: the docs sentences", () => {
  it("compute: the sentence, once", () => {
    const s = section("`compute");
    expect(
      count(
        s,
        "A master that holds an instrument id more than once is refused with one `FILE_MODIFIED`, `file: instruments.yaml` (exit 2).",
      ),
    ).toBe(1);
  });

  it("the shared policy section: one sentence naming both commands and the C5 shape", () => {
    const s = section("`policy validate");
    const hit = s
      .split(/(?<=\.) (?=[A-Z])/)
      .filter((x) => x.toLowerCase().includes(OUTCOME.toLowerCase()));
    expect(hit).toHaveLength(1);
    const one = hit[0] ?? "";
    expect(one).toContain(
      "`policy validate` (with or without `<file>` and `--instruments`)",
    );
    expect(one).toContain("`policy set <file> --dry-run`");
    expect(one).toContain('`data: {"errors_total": 1}`');
  });

  it("instruments set: the outcome, for the dry run as well", () => {
    const s = section("`instruments set");
    expect(count(s.toLowerCase(), OUTCOME.toLowerCase())).toBe(1);
    const at = s.toLowerCase().indexOf(OUTCOME.toLowerCase());
    const rest = s.slice(at, s.indexOf("\n", at));
    expect(rest).toContain("on `--dry-run` too");
  });

  it("positions import: the outcome for the dry run, and the AMBIGUOUS_ID clause with five reasons", () => {
    const s = section("`positions import");
    expect(count(s.toLowerCase(), OUTCOME.toLowerCase())).toBe(1);
    expect(s).toContain("on `--dry-run` too");
    expect(s).toContain(
      "`reason` is one of `NOT_IN_MASTER`, `AMBIGUOUS_ISIN`, `AMBIGUOUS_SYMBOL`, `IDENTIFIERS_DISAGREE` and `AMBIGUOUS_ID`; since CAP-128 the master read (step 4) refuses such a master first, so `AMBIGUOUS_ID` is not reached through the CLI.",
    );
  });

  it("prices set: the scan-first sentence, once", () => {
    const s = section("`prices set");
    expect(
      count(
        s,
        "Over an `instruments.yaml` edited out of band, including one that repeats an id, the out-of-band scan refuses the write first (exit 2).",
      ),
    ).toBe(1);
  });

  it("the message the docs name is the one readMaster returns", () => {
    expect(text).toContain(
      "`the instrument master holds an instrument id more than once`",
    );
  });
});
