import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");
const text = read("../../.github/workflows/ci.yml");
const pkg = JSON.parse(read("../../package.json")) as {
  scripts: Record<string, string>;
};

interface Step {
  name?: string;
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
}
interface Job {
  "runs-on": string;
  "timeout-minutes": number;
  strategy: {
    "fail-fast": boolean;
    matrix: { include: { node: string; os: string }[] };
  };
  steps: Step[];
}
interface Workflow {
  on: {
    pull_request?: Record<string, unknown> | null;
    pull_request_target?: unknown;
    push?: { branches?: string[] };
  };
  permissions: Record<string, string>;
  jobs: Record<string, Job>;
}

const workflow = parse(text) as Workflow;
const jobs = Object.entries(workflow.jobs);
const job = workflow.jobs["gates"] as Job;
const runs = job.steps.flatMap((s) => (s.run === undefined ? [] : [s.run]));
const actions = job.steps.filter((s) => s.uses !== undefined);

describe("ci workflow structure (CAP-004, ADR-0016)", () => {
  it("has exactly two jobs: gates, that the matrix fans out, and totals", () => {
    expect(jobs.map(([id]) => id)).toEqual(["gates", "totals"]);
  });

  it("runs exactly the five ADR-0016 node/os pairs with fail-fast off", () => {
    const pairs = job.strategy.matrix.include
      .map((m) => `${m.node} ${m.os}`)
      .sort();
    expect(pairs).toEqual(
      [
        "24.11.0 ubuntu-latest",
        "24.x macos-latest",
        "24.x ubuntu-latest",
        "26.x macos-latest",
        "26.x ubuntu-latest",
      ].sort(),
    );
    expect(job.strategy["fail-fast"]).toBe(false);
  });

  it("runs the seven commands in order, install first", () => {
    expect(runs).toEqual([
      "npm ci --ignore-scripts",
      "npm run lint",
      "npm run typecheck",
      "npm test",
      "npm run build",
      "node scripts/check-licences.mjs",
      "npm audit --audit-level=high",
    ]);
  });

  it("runs the licence gate after the install, in the same job (A3)", () => {
    expect(runs.indexOf("npm ci --ignore-scripts")).toBeLessThan(
      runs.indexOf("node scripts/check-licences.mjs"),
    );
  });

  it("runs no install without --ignore-scripts and no npm rebuild (A2a)", () => {
    for (const [, j] of jobs) {
      for (const step of j.steps) {
        const cmds = (step.run ?? "").split(/&&|;|\n/).map((c) => c.trim());
        for (const cmd of cmds) {
          if (/^npm (ci|install|i|rebuild)\b/.test(cmd)) {
            expect(cmd).toMatch(/^npm (ci|install|i) .*--ignore-scripts/);
          }
        }
      }
    }
  });

  it("only runs npm scripts that exist in package.json", () => {
    const named = runs
      .map((r) => /^npm run (\S+)$/.exec(r)?.[1])
      .filter((s): s is string => s !== undefined);
    expect(named).toEqual(["lint", "typecheck", "build"]);
    for (const script of [...named, "test"]) {
      expect(pkg.scripts).toHaveProperty(script);
    }
  });

  it("pins every action by a full commit SHA and drops checkout credentials", () => {
    expect(actions.map((s) => (s.uses as string).split("@")[0])).toEqual([
      "actions/checkout",
      "actions/setup-node",
      "actions/upload-artifact",
    ]);
    for (const s of actions) {
      expect(s.uses).toMatch(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+@[0-9a-f]{40}$/);
    }
    const checkout = actions.find((s) =>
      s.uses?.startsWith("actions/checkout@"),
    );
    expect(checkout?.with?.["persist-credentials"]).toBe(false);
  });

  it("triggers on every pull_request and on push to main only", () => {
    expect(Object.keys(workflow.on).sort()).toEqual(["pull_request", "push"]);
    expect(workflow.on.pull_request ?? {}).not.toHaveProperty("branches");
    expect(workflow.on.push?.branches).toEqual(["main"]);
    expect(workflow.on.pull_request_target).toBeUndefined();
  });

  it("holds a read-only token and no secrets", () => {
    expect(workflow.permissions).toEqual({ contents: "read" });
    expect(text).not.toContain("secrets.");
    expect(text).not.toContain("GITHUB_TOKEN");
  });

  it("uses the matrix for runner and node, with a bounded timeout", () => {
    expect(job["runs-on"]).toBe("${{ matrix.os }}");
    const setup = actions.find((s) =>
      s.uses?.startsWith("actions/setup-node@"),
    );
    expect(setup?.with?.["node-version"]).toBe("${{ matrix.node }}");
    expect(job["timeout-minutes"]).toBeGreaterThan(0);
    expect(job["timeout-minutes"]).toBeLessThanOrEqual(30);
  });
});
