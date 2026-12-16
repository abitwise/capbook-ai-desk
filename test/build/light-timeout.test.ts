// CAP-161, ADR-0001 "Heavy-child test harness" (gf-arch72): project "light" has a
// 15 000 ms default test timeout, and "heavy" sets none (vitest's own 5000 ms
// default stays there, since heavy does not extend the root). A light test that
// uses the limit as its speed check declares 5_000. Raising the light value
// loosens every such check that is not pinned, so it is an assertion change.
import { describe, expect, it } from "vitest";
import config from "../../vitest.config.js";

type Project = { test: { name: string; testTimeout?: number } };

function project(name: string): Project["test"] {
  const found = (config.test?.projects as Project[]).find(
    (p) => p.test.name === name,
  );
  if (found === undefined) throw new Error(`no project ${name}`);
  return found.test;
}

describe("test timeouts (CAP-161)", () => {
  it("project light has a 15 000 ms default test timeout", () => {
    expect(project("light").testTimeout).toBe(15_000);
  });

  it("project heavy sets no test timeout", () => {
    expect("testTimeout" in project("heavy")).toBe(false);
  });
});
