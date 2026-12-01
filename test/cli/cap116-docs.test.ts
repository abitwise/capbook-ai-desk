// CAP-116 N4 (R-111-SEC-1, ADR-0004 gf-arch79): the three docs texts. Lines are
// found by their text, never by number.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const lines = readFileSync(path.join(repo, "docs/commands.md"), "utf8").split(
  "\n",
);

describe("CAP-116 N4: the doctor sentence and sentence W", () => {
  it("S: the doctor sentence compares with -c core.useReplaceRefs=false", () => {
    const hit = lines.filter((l) =>
      l.includes("capdesk reads git with replacement refs off, so"),
    );
    expect(hit).toHaveLength(1);
    expect(hit[0]).toContain(
      "git --no-replace-objects -c core.useReplaceRefs=false show HEAD:<path>",
    );
  });

  it("W: the write paragraph names the setting added last to GIT_CONFIG_PARAMETERS", () => {
    const hit = lines.filter((l) =>
      l.startsWith("A write then goes through the guarded writer"),
    );
    expect(hit).toHaveLength(1);
    const text = hit[0] ?? "";
    expect(text).toContain("core.useReplaceRefs=false");
    expect(text).toContain("GIT_CONFIG_PARAMETERS");
    expect(text).toContain("GIT_NO_LAZY_FETCH=1");
    expect(text).toContain("GIT_NO_REPLACE_OBJECTS=1");
  });
});

describe("CAP-116 N4 R (A): the Recovery bullet carries -c core.useReplaceRefs=false in both commands", () => {
  it("R (A): the bullet restores and compares with --no-replace-objects -c core.useReplaceRefs=false", () => {
    const hit = lines.filter((l) => l.startsWith("- **After `CHAIN_BROKEN`"));
    expect(hit).toHaveLength(1);
    const text = hit[0] ?? "";
    expect(text).toContain(
      "git --no-replace-objects -c core.useReplaceRefs=false checkout HEAD -- .capdesk/ledger.jsonl",
    );
    expect(text).toContain(
      "git --no-replace-objects -c core.useReplaceRefs=false show HEAD:.capdesk/ledger.jsonl",
    );
  });
});
