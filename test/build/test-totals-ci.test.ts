// CAP-102 R-3a criterion 8: the CI wiring of the cross-leg test total. Each matrix leg
// uploads the test-total.json that the skip guard writes, and a totals job after the
// matrix downloads every record and runs scripts/check-test-totals.mjs. The rest of the
// workflow keeps the ADR-0016 matrix, the gate steps in order, the read-only token and
// actions pinned by full commit SHA.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { TOTAL_FILE } from "../../scripts/check-test-totals.mjs";

const text = readFileSync(
  fileURLToPath(new URL("../../.github/workflows/ci.yml", import.meta.url)),
  "utf8",
);
type Obj = Record<string, unknown>;
const workflow = parse(text) as Obj;
const jobs = workflow["jobs"] as Record<string, Obj>;
const gates = jobs["gates"] as Obj;
const gateSteps = gates["steps"] as Obj[];
const totals: Obj = jobs["totals"] ?? {};
const totalSteps = (totals["steps"] ?? []) as Obj[];
const on = workflow["on"] as Obj;

const uses = (s: Obj) =>
  typeof s["uses"] === "string" ? s["uses"].split("@")[0] : "";
const upload = gateSteps.find((s) => uses(s) === "actions/upload-artifact");
const download = totalSteps.find(
  (s) => uses(s) === "actions/download-artifact",
);

/** A glob of `*` only, as download-artifact's pattern input uses it. */
const globMatches = (glob: string, name: string) =>
  new RegExp(
    `^${glob
      .split("*")
      .map((p) => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
      .join(".*")}$`,
  ).test(name);

describe("the CI wiring of the cross-leg test total (CAP-102 criterion 8)", () => {
  it("the totals job runs after the matrix job, on the same triggers", () => {
    expect(totals["needs"]).toBe("gates");
    expect(Object.keys(on).sort()).toEqual(["pull_request", "push"]);
    expect((on["push"] as Obj)["branches"]).toEqual(["main"]);
  });

  it("the totals job holds no if, continue-on-error, permissions or env, and a timeout of 5 minutes or less", () => {
    expect(Object.keys(totals).sort()).toEqual(
      ["name", "needs", "runs-on", "steps", "timeout-minutes"].sort(),
    );
    expect(totals["timeout-minutes"]).toBeGreaterThan(0);
    expect(totals["timeout-minutes"]).toBeLessThanOrEqual(5);
    for (const step of totalSteps) {
      for (const key of Object.keys(step)) {
        expect(["name", "uses", "with", "run"]).toContain(key);
      }
    }
  });

  it("every matrix leg uploads the guard's total under a name that holds its node and os, right after unit", () => {
    const names = gateSteps.map((s) => s["name"]);
    expect(names.indexOf("upload test total")).toBe(names.indexOf("unit") + 1);
    expect(upload?.["name"]).toBe("upload test total");
    const w = (upload?.["with"] ?? {}) as Obj;
    expect(w["name"]).toBe("test-total-${{ matrix.node }}-${{ matrix.os }}");
    expect(w["path"]).toBe(TOTAL_FILE);
    expect(w["if-no-files-found"]).toBe("error");
    expect(w["overwrite"]).toBe(true);
  });

  it("the totals job downloads every leg's record and runs the comparison on it", () => {
    const w = (download?.["with"] ?? {}) as Obj;
    expect(w["path"]).toBe("totals");
    expect(w).not.toHaveProperty("merge-multiple");
    const pattern = String(w["pattern"]);
    const include = ((gates["strategy"] as Obj)["matrix"] as { include: Obj[] })
      .include;
    for (const leg of include) {
      expect(
        globMatches(
          pattern,
          `test-total-${String(leg["node"])}-${String(leg["os"])}`,
        ),
      ).toBe(true);
    }
    expect(globMatches(pattern, "coverage-report")).toBe(false);
    expect(totalSteps.map((s) => s["run"]).filter(Boolean)).toEqual([
      "node scripts/check-test-totals.mjs totals",
    ]);
    expect(totalSteps.map(uses).filter((u) => u !== "")).toEqual([
      "actions/checkout",
      "actions/setup-node",
      "actions/download-artifact",
    ]);
    const checkout = totalSteps.find((s) => uses(s) === "actions/checkout");
    expect(checkout?.["with"]).toEqual({ "persist-credentials": false });
  });

  it("the matrix still holds exactly the 5 ADR-0016 legs", () => {
    const include = ((gates["strategy"] as Obj)["matrix"] as { include: Obj[] })
      .include;
    expect(
      include.map((m) => `${String(m["node"])} ${String(m["os"])}`),
    ).toEqual([
      "24.11.0 ubuntu-latest",
      "24.x ubuntu-latest",
      "24.x macos-latest",
      "26.x ubuntu-latest",
      "26.x macos-latest",
    ]);
  });

  it("the gate steps install, lint, typecheck, unit, build, licences and audit are present, in that order", () => {
    const names = gateSteps.map((s) => String(s["name"]));
    const gate = [
      "install",
      "lint",
      "typecheck",
      "unit",
      "build",
      "licences",
      "audit",
    ];
    const at = gate.map((n) => names.indexOf(n));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("every action is pinned by a full 40-hex commit SHA with a version comment", () => {
    const lines = text.split("\n").filter((l) => /^\s*(?:-\s*)?uses:/.test(l));
    expect(lines.length).toBe(6);
    for (const line of lines) {
      expect(line).toMatch(
        /uses: [A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/,
      );
    }
  });

  it("the workflow token stays contents: read", () => {
    expect(workflow["permissions"]).toEqual({ contents: "read" });
  });
});

// CAP-109 (CAP-102 follow-ups G5, G8, S6). New cases only: the ignore of the local total
// file, and the exact `with` of the totals job's setup-node and of the upload step.
describe("the CI inputs of the cross-leg test total, pinned exactly (CAP-109)", () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));

  it.each(["test-total.json", "test/build/test-total.json"])(
    "git ignores %s through a .gitignore line, so git add . cannot commit it (G5)",
    (p) => {
      const r = spawnSync(
        "git",
        ["check-ignore", "--no-index", "-v", "--", p],
        {
          cwd: root,
          encoding: "utf8",
        },
      );
      expect(r.status).toBe(0);
      expect(r.stdout.startsWith(".gitignore:")).toBe(true);
    },
  );

  it("the totals job's setup-node step takes exactly node-version 24.11.0 (S6)", () => {
    const setup = totalSteps.find((s) => uses(s) === "actions/setup-node");
    expect(setup?.["with"]).toEqual({ "node-version": "24.11.0" });
  });

  it("the upload step takes exactly its five planned inputs (G8)", () => {
    expect(upload?.["with"]).toEqual({
      name: "test-total-${{ matrix.node }}-${{ matrix.os }}",
      path: "test-total.json",
      "if-no-files-found": "error",
      "retention-days": 1,
      overwrite: true,
    });
  });
});
