// CAP-011 T6: `--instruments <draft>` on `policy validate` and `policy set
// --dry-run` (ADR-0009, ADR-0021 decision 1, ADR-0026 gf-arch15 two-file read,
// ADR-0007 gf-arch18 cap): criteria 5, 7, 8 (second half), 11, 12 and 14 (the
// validate half), through run() with DEFAULT_COMMANDS. The rules run on the
// book's master merged with the draft; CAP-010's SLEEVE_IN_USE check is reused.
// Every refusal carries the NFR-10 compare.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import {
  git,
  HOST,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import {
  gapFree,
  iid,
  listText,
  minimal,
  setList,
} from "../helpers/instruments.js";
import { basePolicy, policyText } from "../helpers/policy.js";

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
}
interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

function workDir() {
  const cwd = tempDir();
  const io: Io = {
    now: new Date(NOW),
    env: {},
    cwd,
    host: HOST,
    pid: process.pid,
  };
  const put = (name: string, text: string) => {
    writeFileSync(path.join(cwd, name), text);
    return name;
  };
  const runJson = async (argv: string[]) => {
    const r = await run([...argv, "--json"], io);
    return {
      code: r.code,
      stdout: r.stdout,
      stderr: r.stderr,
      body: JSON.parse(r.stdout) as Envelope,
    };
  };
  return { cwd, put, runJson };
}

function state(root: string) {
  return { ...snapshot(root), status: git(root, "status", "--porcelain") };
}

/** basePolicy (sleeves growth and income) with vehicles naming `ids` in growth. */
const policyWith = (ids: string[] = []) =>
  policyText({
    ...basePolicy(),
    sleeves: [
      ids.length === 0
        ? { id: "growth", target: 0.7 }
        : {
            id: "growth",
            target: 0.7,
            vehicles: ids.map((instrument, i) => ({
              instrument,
              weight: i === 0 ? 1 : 0,
            })),
          },
      { id: "income", target: 0.3 },
    ],
  });

describe("policy validate --instruments", () => {
  it("criterion 5: an empty master and a draft instrument whose sleeve the policy lacks: SLEEVE_IN_USE naming the instrument and sleeve, book unchanged", async () => {
    const w = workDir();
    const root = makeBook();
    const p = w.put("p.yaml", policyWith());
    const d = w.put("d.yaml", listText([gapFree("A"), gapFree("B", "other")]));
    const before = state(root);
    const r = await w.runJson([
      "policy",
      "validate",
      p,
      "--instruments",
      d,
      "--book",
      root,
    ]);
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file, e.field])).toEqual([
      ["SLEEVE_IN_USE", d, "[1].sleeve"],
    ]);
    expect(r.body.data).toEqual({
      errors_total: 1,
      sleeves_in_use: [{ instrument: "B", sleeve: "other" }],
    });
    expect(state(root)).toEqual(before);
  });

  it("the rules run on the merged master: a vehicle only in the draft passes; a book entry's sleeve still names instruments.yaml at its index", async () => {
    const w = workDir();
    const root = makeBook();
    expect(setList(root, [gapFree("K", "old"), gapFree("M")]).ok).toBe(true);
    const p = w.put("p.yaml", policyWith(["NEW"]));
    const d = w.put(
      "d.yaml",
      listText([gapFree("NEW"), gapFree("M", "income")]),
    );
    const r = await w.runJson([
      "policy",
      "validate",
      p,
      "--instruments",
      d,
      "--book",
      root,
    ]);
    expect(r.body.errors.map((e) => [e.code, e.file, e.field])).toEqual([
      ["SLEEVE_IN_USE", "instruments.yaml", "[0].sleeve"],
    ]);
    const ok = await w.runJson([
      "policy",
      "validate",
      p,
      "--instruments",
      w.put("e.yaml", listText([gapFree("NEW"), gapFree("K", "income")])),
      "--book",
      root,
    ]);
    expect([ok.code, ok.body.errors]).toEqual([0, []]);
    const without = await w.runJson(["policy", "validate", p, "--book", root]);
    expect(without.body.errors.map((e) => e.code)).toContain(
      "INSTRUMENT_UNKNOWN",
    );
  });

  it("criterion 11: a valid policy and 300 type x entries: at most 200 errors, errors_total over 200", async () => {
    const w = workDir();
    const root = makeBook();
    const d = w.put(
      "d.yaml",
      listText(
        Array.from({ length: 300 }, (_, i) => ({
          ...minimal(iid(i)),
          type: "x",
        })),
      ),
    );
    const before = state(root);
    const r = await w.runJson([
      "policy",
      "validate",
      w.put("p.yaml", policyWith()),
      "--instruments",
      d,
      "--book",
      root,
    ]);
    expect(r.code).toBe(2);
    expect(r.body.errors.length).toBeLessThanOrEqual(200);
    expect(r.body.data.errors_total).toBeGreaterThan(200);
    expect(r.body.errors[0]).toMatchObject({
      code: "VALUE_INVALID",
      file: d,
      field: "[0].type",
    });
    expect(state(root)).toEqual(before);
  });

  it("criterion 12: a missing policy and a folder draft: INPUT_FILE_UNREADABLE (ENOENT) for the policy, then INPUT_FILE_NOT_REGULAR for the draft", async () => {
    const w = workDir();
    const root = makeBook();
    mkdirSync(path.join(w.cwd, "folder"));
    const before = state(root);
    const r = await w.runJson([
      "policy",
      "validate",
      "missing.yaml",
      "--instruments",
      "folder",
      "--book",
      root,
    ]);
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["INPUT_FILE_UNREADABLE", "missing.yaml"],
      ["INPUT_FILE_NOT_REGULAR", "folder"],
    ]);
    expect(r.body.errors[0]?.message).toContain("ENOENT");
    expect(state(root)).toEqual(before);
  });

  it("criterion 14 (validate half): an alias in the draft is exactly one YAML_MALFORMED with the draft's file and line", async () => {
    const w = workDir();
    const root = makeBook();
    const d = w.put(
      "d.yaml",
      [
        "- id: A",
        "  name: n",
        "  type: etf",
        "  currency: EUR",
        "  sleeve: &ZZMARK growth",
        "- id: B",
        "  name: n",
        "  type: etf",
        "  currency: EUR",
        "  sleeve: *ZZMARK",
        "",
      ].join("\n"),
    );
    const before = state(root);
    const r = await w.runJson([
      "policy",
      "validate",
      w.put("p.yaml", policyWith()),
      "--instruments",
      d,
      "--book",
      root,
    ]);
    expect(r.code).toBe(2);
    expect(r.body.errors).toHaveLength(1);
    const e = r.body.errors[0] as Problem;
    expect([e.code, e.file, e.line, e.field]).toEqual([
      "YAML_MALFORMED",
      d,
      10,
      undefined,
    ]);
    expect(e.message).toContain("YAML aliases (*name) are not allowed");
    expect(r.body.data).toEqual({ errors_total: 1 });
    expect(r.stdout + r.stderr).not.toContain("ZZMARK");
    expect(state(root)).toEqual(before);
  });

  it("with no <file>, the policy head is checked against the merged master", async () => {
    const w = workDir();
    const root = makeBook();
    const set = await w.runJson([
      "policy",
      "set",
      w.put("p.yaml", policyWith()),
      "--approval",
      "x",
      "--book",
      root,
    ]);
    expect(set.code).toBe(0);
    const r = await w.runJson([
      "policy",
      "validate",
      "--instruments",
      w.put("d.yaml", listText([gapFree("A", "other")])),
      "--book",
      root,
    ]);
    expect(r.body.errors.map((e) => [e.code, e.field])).toEqual([
      ["SLEEVE_IN_USE", "[0].sleeve"],
    ]);
  });
});

describe("policy set --instruments", () => {
  it("criterion 7: with --dry-run and matching sleeves it exits 0 and writes nothing; without --dry-run it is FLAG_NOT_APPLICABLE and writes nothing", async () => {
    const w = workDir();
    const root = makeBook();
    const p = w.put("p.yaml", policyWith(["A"]));
    const d = w.put("d.yaml", listText([gapFree("A"), gapFree("B", "income")]));
    const before = state(root);
    const dry = await w.runJson([
      "policy",
      "set",
      p,
      "--dry-run",
      "--instruments",
      d,
      "--book",
      root,
    ]);
    expect(dry.code).toBe(0);
    expect(dry.body.errors).toEqual([]);
    expect(dry.body.data).toHaveProperty("version");
    const apply = await w.runJson([
      "policy",
      "set",
      p,
      "--instruments",
      d,
      "--approval",
      "x",
      "--book",
      root,
    ]);
    expect(apply.code).toBe(2);
    expect(apply.body.errors).toEqual([
      {
        code: "FLAG_NOT_APPLICABLE",
        message: "--instruments applies only to policy set --dry-run",
        field: "instruments",
        hint: "check the pair with --dry-run, or set the policy without --instruments",
      },
    ]);
    expect(state(root)).toEqual(before);
  });

  it("criterion 8 (second half): a missing policy and a folder draft on the dry run: both file faults, the positional first", async () => {
    const w = workDir();
    const root = makeBook();
    mkdirSync(path.join(w.cwd, "folder"));
    const before = state(root);
    const r = await w.runJson([
      "policy",
      "set",
      "missing.yaml",
      "--dry-run",
      "--instruments",
      "folder",
      "--book",
      root,
    ]);
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["INPUT_FILE_UNREADABLE", "missing.yaml"],
      ["INPUT_FILE_NOT_REGULAR", "folder"],
    ]);
    expect(r.body.errors[0]?.message).toContain("ENOENT");
    expect(r.body.data).toEqual({ errors_total: 2 });
    expect(state(root)).toEqual(before);
  });
});
