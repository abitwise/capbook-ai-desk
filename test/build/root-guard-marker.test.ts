// CAP-095: the marker for the root-guard wiring proof (root-guard.test.ts W1). It lives in
// the main suite on purpose: under test/fixtures/ the config would exclude it, and the child
// run would exit non-zero for "no test files", a false pass of the exit-code check.
import { writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { isRootRun } from "../helpers/no-root.js";

it("the worker is not root (and writes the wiring sentinel when asked)", () => {
  const sentinel = process.env["CAPDESK_ROOT_GUARD_SENTINEL"];
  if (sentinel !== undefined) {
    writeFileSync(sentinel, "ran\n");
  }
  expect(isRootRun(process)).toBe(false);
});
