// CAP-010 T4, core cases: the same-id16 candidate that is not intact refuses
// `policy set` on the apply and the dry run (ADR-0006 gf-arch42, item 2), and the
// one approval item comes from the change set (R-a). Through the library
// functions; test/cli/policy.test.ts covers the commands through run().
import { readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApprovalItem } from "../../../src/core/book/approval.js";
import { doctor, outOfBandScan } from "../../../src/core/book/doctor.js";
import type { LedgerEntry } from "../../../src/core/book/ledger.js";
import { OUT_OF_BAND_PENDING } from "../../../src/core/book/writer.js";
import { parseWork } from "../../../src/core/model/yaml.js";
import { setPolicy } from "../../../src/core/policy/commands.js";
import { checkShape, policyVersion } from "../../../src/core/policy/schema.js";
import {
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";
import { basePolicy, policyText } from "../../helpers/policy.js";

type RealFs = typeof import("node:fs");

// T2 seam (the CAP-082 pattern, cap082-unlisted.test.ts): readdirSync of one
// exact path throws an EACCES-shaped error once `pass` listings of it went
// through. Disarmed (the default) it is the real readdirSync. No chmod, no skip.
const rec = vi.hoisted(() => ({
  fault: new Map<string, string>(),
  pass: new Map<string, number>(),
  count: undefined as { key: string; n: number } | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    readdirSync: ((p: string, ...rest: unknown[]) => {
      const key = String(p);
      if (rec.count?.key === key) rec.count.n += 1;
      const pass = rec.pass.get(key) ?? 0;
      if (pass > 0) {
        rec.pass.set(key, pass - 1);
        return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
      }
      const code = rec.fault.get(key);
      if (code !== undefined) {
        throw Object.assign(
          new Error(`a\ncapdesk: OK: forged ${code}: scandir '${key}'`),
          { code, syscall: "scandir", path: key },
        );
      }
      return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
    }) as RealFs["readdirSync"],
  };
  return { ...wrapped, default: wrapped };
});

beforeEach(() => {
  rec.fault.clear();
  rec.pass.clear();
  rec.count = undefined;
});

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

/** doctor's own FILE_UNTRACKED hint for `file` (the scan owns its text, CAP-097). */
function untrackedHint(root: string, file: string): string | undefined {
  const found = doctor(root).errors.find(
    (e) => e.code === "FILE_UNTRACKED" && e.file === file,
  );
  if (found === undefined) throw new Error("no FILE_UNTRACKED finding");
  return found.hint;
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
      // The apply runs CAP-009's step 2a first, which refuses an untracked file
      // (the row below). Recorded in the ledger, the file passes step 2a and the
      // A2 same-id16 check is what refuses. A dry run has no step 2a.
      if (!dryRun) recordHandEdit(root, broken);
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

  it("apply, the file not in the ledger: step 2a refuses it with FILE_UNTRACKED before the A2 check, nothing written", () => {
    const root = makeBook();
    const file = input(root);
    const broken = `policy/0001-${built().id.slice(7, 23)}.yaml`;
    writeFileSync(path.join(root, broken), "not the version\n");
    const hint = untrackedHint(root, broken);
    const before = snapshot(root);
    const r = setPolicy(root, AS_OF, ctx, { text: "yes" }, "p.yaml", file, {
      dryRun: false,
    });
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual([
      {
        code: "FILE_UNTRACKED",
        message: "the entry is not in the ledger",
        file: broken,
        hint,
      },
    ]);
    expect(r.warnings).toEqual([OUT_OF_BAND_PENDING]);
    expect(r.data).toEqual({});
    expect(snapshot(root)).toEqual(before);
  });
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

// T2 (CAP-082 d987c83c, CAP-080 S80-1): `policy set` writes nothing when
// policy/ cannot be listed. nextNumber returns `string | Unlisted`; an Unlisted
// must refuse, never become a file name. The NFR-10 snapshot is taken while the
// seam is disarmed, because the snapshot itself lists policy/.
describe("T2: setPolicy with a policy/ that cannot be listed (S80-1)", () => {
  const unlisted = {
    code: "FILE_MODIFIED",
    message: "the directory cannot be listed (EACCES)",
    file: "policy",
    hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
  };

  /** A book whose head is V (basePolicy), and an input file holding a new policy. */
  function headV(): { root: string; file: string } {
    const root = makeBook();
    const v = setPolicy(
      root,
      AS_OF,
      ctx,
      { text: "V" },
      "p.yaml",
      input(root),
      {
        dryRun: false,
      },
    );
    expect(v.ok).toBe(true);
    const next = basePolicy();
    next.sleeves = [
      { id: "growth", target: 0.6 },
      { id: "income", target: 0.4 },
    ];
    return { root, file: input(root, policyText(next)) };
  }

  /** How many times `fn` lists policy/, with the seam disarmed. */
  function listings(root: string, fn: () => unknown): number {
    rec.count = { key: path.join(root, "policy"), n: 0 };
    fn();
    const { n } = rec.count;
    rec.count = undefined;
    return n;
  }

  /** Listings before setPolicy's own: the apply's step 2a scan (CAP-009). */
  const before = (root: string, dryRun: boolean) =>
    dryRun ? 0 : listings(root, () => outOfBandScan(root));

  function call(root: string, file: string, dryRun: boolean) {
    return setPolicy(root, AS_OF, ctx, { text: "set" }, "p.yaml", file, {
      dryRun,
    });
  }

  function expectRefused(
    r: ReturnType<typeof setPolicy>,
    root: string,
    snap: ReturnType<typeof snapshot>,
  ) {
    rec.fault.clear();
    rec.pass.clear();
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual([unlisted]);
    expect(r.data).toEqual({});
    const json = JSON.stringify(r);
    expect(json).not.toContain("forged");
    expect(json).not.toContain("[object Object]");
    expect(json).not.toContain(root);
    expect(snapshot(root)).toEqual(snap);
    expect(
      readdirSync(path.join(root, "policy")).filter((n) =>
        n.includes("object"),
      ),
    ).toEqual([]);
  }

  for (const dryRun of [true, false]) {
    const form = dryRun ? "dry run" : "apply";

    it(`(a) ${form}: armed from setPolicy's first listing, exactly that FILE_MODIFIED, data {}, book unchanged`, () => {
      const { root, file } = headV();
      const snap = snapshot(root);
      rec.pass.set(path.join(root, "policy"), before(root, dryRun));
      rec.fault.set(path.join(root, "policy"), "EACCES");
      expectRefused(call(root, file, dryRun), root, snap);
    });

    it(`(b) ${form}: armed only on nextNumber's listing, the same refusal and no [object Object] file`, () => {
      const { root, file } = headV();
      // setPolicy lists policy/ twice on a new version: readVersion's lookup of
      // the built id16, then nextNumber. Pinned on a disarmed dry run.
      expect(listings(root, () => call(root, file, true))).toBe(2);
      const snap = snapshot(root);
      rec.pass.set(path.join(root, "policy"), before(root, dryRun) + 1);
      rec.fault.set(path.join(root, "policy"), "EACCES");
      expectRefused(call(root, file, dryRun), root, snap);
    });
  }
});

// T5a, the P4 policy half (CAP-094 criterion 8; ADR-0006, ADR-0026 gf-arch50):
// policy set counts the built version's parse work right after the byte check,
// before the self-parse, the same-id16 lookup and NO_CHANGE. No 1 MiB input
// reaches the real budget (criterion 24), so the test passes a smaller budget;
// its default is PARSE_WORK_MAX imported from yaml.ts (review item).
describe("T5a: the parse-work count on policy set (P4)", () => {
  const work = parseWork(built().text, Number.MAX_SAFE_INTEGER);
  const size = built().bytes.length;
  const p4 = {
    code: "VERSION_TOO_LARGE",
    message:
      "the new version would need more parse work than the read limit allows",
    hint: "a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)",
  };

  for (const dryRun of [true, false]) {
    const form = dryRun ? "dry run" : "apply";

    it(`${form}: budget = count - 1 is exactly VERSION_TOO_LARGE with the parse-work message, data {}, book byte-identical`, () => {
      const root = makeBook();
      const file = input(root);
      const before = snapshot(root);
      const r = setPolicy(root, AS_OF, ctx, { text: "x" }, "p.yaml", file, {
        dryRun,
        parseWorkBudget: work - 1,
      });
      expect(r.ok).toBe(false);
      expect(r.errors).toEqual([p4]);
      expect(r.data).toEqual({});
      expect(r.warnings).toEqual([]);
      expect(snapshot(root)).toEqual(before);
    });

    it(`${form}: budget = count is accepted`, () => {
      const root = makeBook();
      const r = setPolicy(
        root,
        AS_OF,
        ctx,
        { text: "x" },
        "p.yaml",
        input(root),
        { dryRun, parseWorkBudget: work },
      );
      expect(r.ok).toBe(true);
    });

    it(`${form}: over both limits gets the byte message`, () => {
      const root = makeBook();
      const file = input(root);
      const before = snapshot(root);
      const r = setPolicy(root, AS_OF, ctx, { text: "x" }, "p.yaml", file, {
        dryRun,
        maxVersionBytes: size - 1,
        parseWorkBudget: work - 1,
      });
      expect(r.errors.map((e) => [e.code, e.message])).toEqual([
        [
          "VERSION_TOO_LARGE",
          "the new version would be larger than 16777216 bytes",
        ],
      ]);
      expect(snapshot(root)).toEqual(before);
    });

    it(`${form}: a NO_CHANGE input over the budget is VERSION_TOO_LARGE, with no NO_CHANGE warning`, () => {
      const root = makeBook();
      const head = setPolicy(
        root,
        AS_OF,
        ctx,
        { text: "head" },
        "p.yaml",
        input(root),
        { dryRun: false },
      );
      expect(head.ok).toBe(true);
      const before = snapshot(root);
      const r = setPolicy(
        root,
        AS_OF,
        ctx,
        { text: "x" },
        "p.yaml",
        input(root),
        { dryRun, parseWorkBudget: work - 1 },
      );
      expect(r.errors).toEqual([p4]);
      expect(r.warnings).toEqual([]);
      expect(r.data).toEqual({});
      expect(snapshot(root)).toEqual(before);
    });
  }
});
