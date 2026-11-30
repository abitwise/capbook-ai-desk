// QE hardening of the CAP-004 workflow structure test. Each case below closes an
// edit that leaves workflow.test.ts green while it silently weakens a criterion
// or the security floor: a step or job that may fail without failing the job,
// a trigger filter that skips PRs, a job-level token override, a matrix key
// that adds or removes cells, a secret read without the `secrets.` text, or a
// setup step that moves after the gates it is meant to configure.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const text = readFileSync(
  fileURLToPath(new URL("../../.github/workflows/ci.yml", import.meta.url)),
  "utf8",
);
type Obj = Record<string, unknown>;
const workflow = parse(text) as Obj;
const jobs = workflow["jobs"] as Record<string, Obj>;
const job = jobs["gates"] as Obj;
const steps = job["steps"] as Obj[];
const on = workflow["on"] as Obj;

describe("ci workflow hardening (CAP-004 QE)", () => {
  it("given the workflow, then its top level holds only name, on, permissions and jobs", () => {
    // No workflow-level env (a secret could ride there), defaults (a
    // working-directory would point the gates at another package.json) or
    // concurrency (cancel-in-progress would cancel jobs, not fail them).
    expect(Object.keys(workflow).sort()).toEqual(
      ["jobs", "name", "on", "permissions"].sort(),
    );
  });

  it("given the gates job, then it holds no if, continue-on-error, permissions, env or defaults", () => {
    // A job-level `if` can skip PRs, `continue-on-error` turns a red job into a
    // green status, and job `permissions` overrides the workflow's read-only token.
    expect(Object.keys(job).sort()).toEqual(
      ["name", "runs-on", "steps", "strategy", "timeout-minutes"].sort(),
    );
  });

  it("given each step, then it holds no if, continue-on-error, env, shell or working-directory", () => {
    // Criterion 3 needs lint to fail the job; criterion 5 needs the licence step
    // NOT to run after a refused install, so no step may carry `if: always()`.
    for (const step of steps) {
      for (const key of Object.keys(step)) {
        expect(["name", "uses", "with", "run"]).toContain(key);
      }
    }
  });

  it("given the matrix, then include is its only key, so no cross product or exclude changes the five cells", () => {
    const strategy = job["strategy"] as Obj;
    expect(Object.keys(strategy).sort()).toEqual(["fail-fast", "matrix"]);
    expect(Object.keys(strategy["matrix"] as Obj)).toEqual(["include"]);
    for (const cell of (strategy["matrix"] as Obj)["include"] as Obj[]) {
      expect(Object.keys(cell).sort()).toEqual(["node", "os"]);
    }
  });

  it("given the triggers, then pull_request carries no filter at all and push carries only branches", () => {
    // paths-ignore, types or branches-ignore on pull_request would skip CI on
    // some PRs while the existing `no branches key` assertion stays green.
    const pr = on["pull_request"];
    expect(
      pr === null || (typeof pr === "object" && Object.keys(pr).length === 0),
    ).toBe(true);
    expect(Object.keys(on["push"] as Obj)).toEqual(["branches"]);
  });

  it("given the steps, then checkout and setup node come first, before every run step", () => {
    // If setup-node moved after the gates, they would run on the runner's
    // default Node and the matrix would prove nothing (criterion 1, NFR-13).
    const firstTwo = steps
      .slice(0, 2)
      .map((s) => String(s["uses"]).split("@")[0]);
    expect(firstTwo).toEqual(["actions/checkout", "actions/setup-node"]);
    expect(
      steps
        .slice(2)
        .filter((s) => s["uses"] !== undefined)
        .map((s) => String(s["uses"]).split("@")[0]),
    ).toEqual(["actions/upload-artifact"]);
  });

  it("given the two actions, then their inputs are exactly the planned ones", () => {
    const [checkout, setup] = steps;
    expect(checkout?.["with"]).toEqual({ "persist-credentials": false });
    // check-latest: 24.x and 26.x resolve to the latest of the line (ADR-0016),
    // not to whatever older patch the runner image caches.
    expect(setup?.["with"]).toEqual({
      "node-version": "${{ matrix.node }}",
      "check-latest": true,
    });
  });

  it("given the raw file, then every expression reads only matrix.node or matrix.os", () => {
    // Closes `secrets['X']`, `github.token`, `env.*` and any other context the
    // `secrets.` / `GITHUB_TOKEN` text checks miss.
    const exprs = [...text.matchAll(/\$\{\{([^}]*)\}\}/g)].map((m) =>
      (m[1] ?? "").trim(),
    );
    expect(exprs.length).toBeGreaterThan(0);
    for (const e of exprs) {
      expect(["matrix.node", "matrix.os"]).toContain(e);
    }
  });

  it("given the steps, then each has the planned readable name, in order", () => {
    expect(steps.map((s) => s["name"])).toEqual([
      "checkout",
      "setup node",
      "install",
      "lint",
      "typecheck",
      "unit",
      "upload test total",
      "build",
      "licences",
      "audit",
    ]);
  });
});
