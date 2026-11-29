// CAP-010 T4, core cases: the same-id16 candidate that is not intact refuses
// `policy set` on the apply and the dry run (ADR-0006 gf-arch42, item 2), and the
// one approval item comes from the change set (R-a). Through the library
// functions; test/cli/policy.test.ts covers the commands through run().
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ApprovalItem } from "../../../src/core/book/approval.js";
import type { LedgerEntry } from "../../../src/core/book/ledger.js";
import { setPolicy } from "../../../src/core/policy/commands.js";
import { checkShape, policyVersion } from "../../../src/core/policy/schema.js";
import { HOST, ledger, makeBook, NOW, snapshot } from "../../helpers/book.js";
import { basePolicy, policyText } from "../../helpers/policy.js";

const AS_OF = "2026-11-29";
const ctx = {
  command: "policy set",
  profile: "interactive" as const,
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

function input(root: string, text = policyText()): string {
  const file = path.join(root, ".capdesk", "scratch", "p.yaml");
  writeFileSync(file, text);
  return file;
}

function built() {
  const r = checkShape(basePolicy());
  if (!r.ok) throw new Error("setup");
  return policyVersion(r.policy);
}

describe("setPolicy: a broken file named with the built id16 (A2, ADR-0006 gf-arch42)", () => {
  for (const dryRun of [true, false]) {
    it(`${dryRun ? "dry run" : "apply"}: exactly that FILE_MODIFIED, no errors_total, nothing written`, () => {
      const root = makeBook();
      const file = input(root);
      const broken = `policy/0001-${built().id.slice(7, 23)}.yaml`;
      writeFileSync(path.join(root, broken), "not the version\n");
      const before = snapshot(root);
      const r = setPolicy(root, AS_OF, ctx, { text: "yes" }, "p.yaml", file, {
        dryRun,
      });
      expect(r.ok).toBe(false);
      expect(r.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: "the stored version does not match the id in its name",
          file: broken,
          hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
        },
      ]);
      expect(r.data).toEqual({});
      expect(snapshot(root)).toEqual(before);
    });
  }
});

describe("setPolicy: the approval item (R-a)", () => {
  it("a gated apply records exactly one policy item: the SHA-256 of the written policy.yaml", () => {
    const root = makeBook();
    const r = setPolicy(
      root,
      AS_OF,
      ctx,
      { text: "set it" },
      "p.yaml",
      input(root),
      {
        dryRun: false,
      },
    );
    expect(r.ok).toBe(true);
    const entry = ledger(root)[1] as unknown as LedgerEntry;
    const policyYaml = entry.files.find((f) => f.path === "policy.yaml");
    expect(entry.approval?.items).toEqual<ApprovalItem[]>([
      { kind: "policy", id: `sha256:${policyYaml?.sha256 ?? ""}` },
    ]);
    expect(policyYaml?.sha256).toBe(built().id.slice(7));
  });

  it("an apply without an approval is APPROVAL_REQUIRED, before the input file is read", () => {
    const root = makeBook();
    const before = snapshot(root);
    const r = setPolicy(
      root,
      AS_OF,
      ctx,
      undefined,
      "missing.yaml",
      path.join(root, "missing.yaml"),
      {
        dryRun: false,
      },
    );
    expect(r.errors.map((e) => e.code)).toEqual(["APPROVAL_REQUIRED"]);
    expect(snapshot(root)).toEqual(before);
  });
});

// Criterion 23 (ADR-0006 "The write cap", ADR-0026 gf-arch39, owner-approved
// 2026-11-29). No policy file of at most 1048576 bytes builds a version over
// 16777216 bytes (criterion 24), so the test passes a smaller bound into setPolicy;
// its default is VERSION_FILE_MAX_BYTES imported from read.ts (review item).
describe("criterion 23: VERSION_TOO_LARGE on policy set", () => {
  const size = built().bytes.length;
  for (const dryRun of [true, false]) {
    it(`${dryRun ? "dry run" : "apply"}: a version one byte over the bound is exactly VERSION_TOO_LARGE, no data, book byte-identical`, () => {
      const root = makeBook();
      const file = input(root);
      const before = snapshot(root);
      const r = setPolicy(root, AS_OF, ctx, { text: "x" }, "p.yaml", file, {
        dryRun,
        maxVersionBytes: size - 1,
      });
      expect(r.ok).toBe(false);
      expect(r.errors).toEqual([
        {
          code: "VERSION_TOO_LARGE",
          message: "the new version would be larger than 16777216 bytes",
          hint: "a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)",
        },
      ]);
      expect(r.data).toEqual({});
      expect(snapshot(root)).toEqual(before);
    });

    it(`${dryRun ? "dry run" : "apply"}: a version of exactly the bound is accepted`, () => {
      const root = makeBook();
      const r = setPolicy(
        root,
        AS_OF,
        ctx,
        { text: "x" },
        "p.yaml",
        input(root),
        {
          dryRun,
          maxVersionBytes: size,
        },
      );
      expect(r.ok).toBe(true);
    });
  }

  it("comes after S4 and before the same-id16 lookup and NO_CHANGE", () => {
    const root = makeBook();
    const file = input(root);
    // An S4 fault wins: the check runs first.
    writeFileSync(
      file,
      policyText({ ...basePolicy(), sleeves: [{ id: "a", target: 0.5 }] }),
    );
    const s4 = setPolicy(root, AS_OF, ctx, { text: "x" }, "p.yaml", file, {
      dryRun: true,
      maxVersionBytes: 1,
    });
    expect(s4.errors.map((e) => e.code)).toEqual(["VALUE_INVALID"]);
    // A broken same-id16 file loses to the cap.
    writeFileSync(file, policyText());
    writeFileSync(
      path.join(root, `policy/0001-${built().id.slice(7, 23)}.yaml`),
      "broken\n",
    );
    const cap = setPolicy(root, AS_OF, ctx, { text: "x" }, "p.yaml", file, {
      dryRun: true,
      maxVersionBytes: size - 1,
    });
    expect(cap.errors.map((e) => e.code)).toEqual(["VERSION_TOO_LARGE"]);
  });
});
