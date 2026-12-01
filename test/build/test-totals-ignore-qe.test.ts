// CAP-109 QE (cap-109-qe): the ignore of the local test total holds in git's final
// decision, not only in a matching line. The CAP-109 A2 case runs
// `git check-ignore -v`, which also exits 0 and names `.gitignore:` when the last
// matching line is a negation (`!test-total.json`), so an un-ignore line keeps it green
// while `git add .` would stage the file. `-q` without `-v` exits 0 only when the path
// is ignored. A2's `-v` source check still guards against an ignore that comes from a
// user or global excludes file; this check adds the final decision, at three depths.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));

describe("the local test total stays ignored in git's final decision (CAP-109 QE)", () => {
  it.each([
    "test-total.json",
    "test/build/test-total.json",
    "a/b/c/d/test-total.json",
  ])("git check-ignore -q (no -v) reports %s as ignored", (p) => {
    const r = spawnSync("git", ["check-ignore", "--no-index", "-q", "--", p], {
      cwd: root,
      encoding: "utf8",
    });
    expect(r.error).toBeUndefined();
    expect(r.status).toBe(0);
  });
});
