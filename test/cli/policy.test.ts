// CAP-010 T8: `policy validate`, `policy show` and `policy set` through run() with
// DEFAULT_COMMANDS (criteria 1 to 21 and 25). Every refusal carries the NFR-10
// compare: file hashes, ledger, git HEAD, commit count and `git status`. The
// [scan] clauses of criteria 16 and 20 are asserted whole (CAP-009 is on the
// base): each expected warning and error is derived from doctor(root)'s own
// finding, never a literal, so a later hint change (CAP-097) edits no test here.
// Invisible characters are built in code (CAP-058).
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  policySetCommand,
  policyValidateCommand,
} from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { bareSha256, type LedgerEntry } from "../../src/core/book/ledger.js";
import { doctor } from "../../src/core/book/doctor.js";
import {
  applyChanges,
  OUT_OF_BAND_PENDING,
} from "../../src/core/book/writer.js";
import { canonicalJson } from "../../src/core/model/canonical.js";
import { sha256 } from "../../src/core/model/hash.js";
import { parseBook, stringifyBook } from "../../src/core/model/yaml.js";
import {
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import { unapprovedEntries } from "../helpers/ledger-replay.js";
import { basePolicy, fixture, policyText } from "../helpers/policy.js";

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}
interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

/** A working directory for policy files, the cwd of every run. */
function workDir() {
  const cwd = tempDir();
  const io: Io = {
    now: new Date(NOW),
    env: {},
    cwd,
    host: HOST,
    pid: process.pid,
  };
  const put = (name: string, text: string | Uint8Array) => {
    writeFileSync(path.join(cwd, name), text);
    return name;
  };
  const runJson = async (argv: string[]) => {
    const r = await run([...argv, "--json"], io);
    return {
      code: r.code,
      stdout: r.stdout,
      body: JSON.parse(r.stdout) as Envelope,
    };
  };
  const runText = (argv: string[]) => run(argv, io);
  return { cwd, io, put, runJson, runText };
}

/** The NFR-10 compare: every file hash, HEAD, the commit count and git status. */
function state(root: string) {
  return { ...snapshot(root), status: git(root, "status", "--porcelain") };
}

const read = (root: string, rel: string) => readFileSync(path.join(root, rel));
const policyFiles = (root: string) =>
  readdirSync(path.join(root, "policy")).sort();
const heads = (root: string) =>
  parseBook(read(root, ".capdesk/state.yaml").toString("utf8")) as {
    ok: true;
    value: { policy: string | null; positions: string | null };
  };

const codes = (b: Envelope) => b.errors.map((e) => e.code);

/** doctor's own finding `code` on `file`: the write side's step 2a error. */
function finding(root: string, code: string, file: string): Problem {
  const found = doctor(root).errors.find(
    (e) => e.code === code && e.file === file,
  );
  if (found === undefined) throw new Error(`no ${code} finding on ${file}`);
  return found;
}

/** The same finding as a read's OUT_OF_BAND_PENDING warning (ADR-0011 gf-arch52 Q1). */
function pending(root: string, code: string, file: string): Problem {
  const f = finding(root, code, file);
  return {
    code: "OUT_OF_BAND_PENDING",
    message: `${code}: ${f.message}`,
    file,
    ...(f.hint === undefined ? {} : { hint: f.hint }),
  };
}

/** [scan] `policy set <file> --approval` refuses in step 2a with exactly the scan finding. */
async function setRefused(
  w: ReturnType<typeof workDir>,
  root: string,
  code: string,
  file: string,
) {
  const expected = finding(root, code, file);
  const before = state(root);
  const r = await w.runJson([
    "policy",
    "set",
    w.put("scan.yaml", policyText()),
    "--approval",
    "x",
    "--book",
    root,
  ]);
  expect(r.code).toBe(2);
  expect(r.body.errors).toEqual([expected]);
  expect(r.body.warnings).toEqual([OUT_OF_BAND_PENDING]);
  expect(state(root)).toEqual(before);
}
const p = (over: Record<string, unknown>) =>
  policyText({ ...basePolicy(), ...over });

/** Writes instruments.yaml through the guarded writer with its approval, so the ledger replays clean. */
function setInstruments(root: string, list: unknown[]) {
  const bytes = new TextEncoder().encode(JSON.stringify(list));
  const r = applyChanges(
    root,
    {
      command: "test instruments",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
      approval: {
        input: { text: "yes" },
        items: () => [{ kind: "instruments", id: sha256(bytes) }],
      },
    },
    () => new Map([["instruments.yaml", bytes]]),
  );
  if (!r.ok) throw new Error(r.errors[0].code);
}

const inst = (id: string, sleeve: string) => ({
  id,
  name: "synthetic",
  type: "etf",
  currency: "EUR",
  sleeve,
});

/** A book whose policy head is `text`, set with an approval. */
async function bookWith(text: string) {
  const w = workDir();
  const root = makeBook();
  const r = await w.runJson([
    "policy",
    "set",
    w.put("f.yaml", text),
    "--approval",
    "ok",
    "--book",
    root,
  ]);
  if (r.code !== 0) throw new Error(JSON.stringify(r.body.errors));
  return {
    ...w,
    root,
    id: r.body.data.id as string,
    file: r.body.data.file as string,
  };
}

describe("criteria 1, 2, 7, 9, 10: policy validate <file>", () => {
  it("criterion 1: targets summing to 0.95 exit 2 with field sleeves[].target", async () => {
    const w = workDir();
    const root = makeBook();
    const { code, body } = await w.runJson([
      "policy",
      "validate",
      w.put(
        "p.yaml",
        p({
          sleeves: [
            { id: "a", target: 0.6 },
            { id: "b", target: 0.35 },
          ],
        }),
      ),
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(body.errors.map((e) => e.field)).toEqual(["sleeves[].target"]);
  });

  it("criterion 2: the key drift_bnad exits 2 and the error names it", async () => {
    const w = workDir();
    const root = makeBook();
    const r = await w.runText([
      "policy",
      "validate",
      w.put("p.yaml", p({ drift_bnad: 1 })),
      "--book",
      root,
    ]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain(
      "capdesk: VALUE_INVALID: unknown key; allowed keys: ",
    );
    expect(r.stderr).toContain("field: drift_bnad)");
  });

  it("criterion 7: a custom tag exits 2 and the error names the line", async () => {
    const w = workDir();
    const root = makeBook();
    const text = fixture("valid.yaml").replace(
      "base_currency: EUR",
      "base_currency: !currency EUR",
    );
    const { code, body } = await w.runJson([
      "policy",
      "validate",
      w.put("p.yaml", text),
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({
      code: "YAML_MALFORMED",
      file: "p.yaml",
      line: 3,
    });
    expect(body.data).toEqual({ errors_total: 1 });
  });

  it("criterion 9: cash.excess_must_be_labelled: true exits 0 with EXCESS_LABELS_UNAVAILABLE", async () => {
    const w = workDir();
    const root = makeBook();
    const { code, body } = await w.runJson([
      "policy",
      "validate",
      w.put(
        "p.yaml",
        p({ cash: { floor: 0.05, excess_must_be_labelled: true } }),
      ),
      "--book",
      root,
    ]);
    expect(code).toBe(0);
    expect(body.warnings.map((x) => x.code)).toEqual([
      "EXCESS_LABELS_UNAVAILABLE",
    ]);
  });

  it.each([
    [
      { stale_price_days: -1, stale_positions_days: 45 },
      "monitoring.stale_price_days",
    ],
    [
      { stale_price_days: 7, stale_positions_days: 45, stale_days: 3 },
      "monitoring.stale_days",
    ],
  ])(
    "criterion 10: monitoring %j exits 2 with field %s",
    async (monitoring, field) => {
      const w = workDir();
      const root = makeBook();
      const r = await w.runText([
        "policy",
        "validate",
        w.put("p.yaml", p({ monitoring })),
        "--book",
        root,
      ]);
      expect(r.code).toBe(2);
      expect(r.stderr).toContain(`field: ${field})`);
    },
  );
});

describe("criteria 3, 4, 11, 21: policy set stores a version", () => {
  it("criterion 3: the 3 defaults are listed, stored explicitly, and shown", async () => {
    const w = workDir();
    const root = makeBook();
    const f = w.put("f.yaml", fixture("defaults-omitted.yaml"));
    const v = await w.runJson(["policy", "validate", f, "--book", root]);
    expect(v.code).toBe(0);
    expect(v.body.data.defaults_applied).toEqual([
      "cash.excess_must_be_labelled",
      "monitoring.stale_positions_days",
      "monitoring.stale_price_days",
    ]);
    const s = await w.runJson([
      "policy",
      "set",
      f,
      "--approval",
      "ok",
      "--book",
      root,
    ]);
    expect(s.code).toBe(0);
    const stored = parseBook(
      read(root, s.body.data.file as string).toString("utf8"),
    );
    expect(stored.ok && stored.value).toMatchObject({
      cash: { excess_must_be_labelled: false },
      monitoring: { stale_price_days: 7, stale_positions_days: 45 },
    });
    const shown = await w.runJson(["policy", "show", "--book", root]);
    expect(shown.code).toBe(0);
    const text = shown.body.data.policy as string;
    expect(text).toContain('"excess_must_be_labelled": false\n');
    expect(text).toContain('"stale_price_days": 7\n');
    expect(text).toContain('"stale_positions_days": 45\n');
    expect(
      (await w.runText(["policy", "show", "--book", root])).stdout,
    ).toContain('"stale_price_days": 7\n');
  });

  it("criterion 4: policy/0001-<id16>.yaml, policy.yaml identical, the full head, 1 entry with the approval, 1 commit", async () => {
    const w = workDir();
    const root = makeBook();
    const before = state(root);
    const { code, body } = await w.runJson([
      "policy",
      "set",
      w.put("f.yaml", fixture("defaults-omitted.yaml")),
      "--approval",
      "owner says yes",
      "--book",
      root,
    ]);
    expect(code).toBe(0);
    const [file] = policyFiles(root);
    const bytes = read(root, `policy/${file}`);
    const id = sha256(bytes);
    expect(file).toBe(`0001-${id.slice(7, 23)}.yaml`);
    expect(body.data).toEqual({ id, file: `policy/${file}` });
    expect(read(root, "policy.yaml").equals(bytes)).toBe(true);
    expect(heads(root).value).toEqual({ policy: id, positions: null });
    const entries = ledger(root);
    expect(entries).toHaveLength(2);
    expect((entries[1]?.approval as { instruction: string }).instruction).toBe(
      "owner says yes",
    );
    expect(state(root).commits).toBe(before.commits + 1);
    expect(git(root, "status", "--porcelain")).toBe("");
  });

  it("criterion 11: the dry run exits 0, writes nothing, and its id is the stored version's full id", async () => {
    const w = workDir();
    const root = makeBook();
    const f = w.put("f.yaml", fixture("defaults-omitted.yaml"));
    const before = state(root);
    const dry = await w.runJson([
      "policy",
      "set",
      f,
      "--dry-run",
      "--book",
      root,
    ]);
    expect(dry.code).toBe(0);
    expect(dry.body.warnings).toEqual([]);
    expect(state(root)).toEqual(before);
    const applied = await w.runJson([
      "policy",
      "set",
      f,
      "--approval",
      "ok",
      "--book",
      root,
    ]);
    expect(applied.body.data.id).toBe(dry.body.data.id);
    expect(dry.body.data.file).toBe(applied.body.data.file);
    expect(read(root, applied.body.data.file as string).toString("utf8")).toBe(
      dry.body.data.version,
    );
    expect(heads(root).value.policy).toBe(dry.body.data.id);
  });

  it("criterion 21 (R-a, criterion-2 form): the instruction, the one policy item and mode chat reach the entry under its hash; the replay returns 0", async () => {
    const w = workDir();
    const root = makeBook();
    const { code, body } = await w.runJson([
      "policy",
      "set",
      w.put("f.yaml", policyText()),
      "--approval",
      "yes, set that policy",
      "--book",
      root,
    ]);
    expect(code).toBe(0);
    const entries = ledger(root) as unknown as LedgerEntry[];
    expect(entries).toHaveLength(2);
    const entry = entries[1] as LedgerEntry;
    expect(entry.approval).toEqual({
      instruction: "yes, set that policy",
      items: [{ kind: "policy", id: body.data.id }],
      mode: "chat",
    });
    const { hash, ...rest } = entry;
    expect(hash).toBe(bareSha256(canonicalJson(rest)));
    const { approval: dropped, ...withoutApproval } = rest;
    expect(dropped).toEqual(entry.approval);
    expect(bareSha256(canonicalJson(withoutApproval))).not.toBe(hash);
    expect(unapprovedEntries(entries)).toEqual([]);
  });
});

describe("criteria 5, 6, 12, 15, 25: refusals leave the book byte-identical", () => {
  it("criterion 5 (R-a, criterion-1 form): no approval is exactly APPROVAL_REQUIRED, book byte-identical", async () => {
    const w = workDir();
    const root = makeBook();
    const before = state(root);
    const { code, body } = await w.runJson([
      "policy",
      "set",
      w.put("f.yaml", policyText()),
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      {
        code: "APPROVAL_REQUIRED",
        message: "this write needs the owner's approval",
        hint: "pass the owner's instruction with --approval <text> or --approval-file <path>",
      },
    ]);
    expect(state(root)).toEqual(before);
  });

  it("criterion 6: an invalid policy with an approval exits 2, book byte-identical", async () => {
    const w = workDir();
    const root = makeBook();
    const before = state(root);
    const { code } = await w.runJson([
      "policy",
      "set",
      w.put("f.yaml", p({ schema: 2 })),
      "--approval",
      "ok",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(state(root)).toEqual(before);
  });

  it("extra rows: an --approval holding a lone surrogate is APPROVAL_REQUIRED; an input with a lone surrogate escape is YAML_MALFORMED with its line", async () => {
    const w = workDir();
    const root = makeBook();
    const before = state(root);
    const lone = String.fromCharCode(0xd800);
    const a = await w.runJson([
      "policy",
      "set",
      w.put("f.yaml", policyText()),
      "--approval",
      `ok${lone}`,
      "--book",
      root,
    ]);
    expect(a.body.errors.map((e) => [e.code, e.field])).toEqual([
      ["APPROVAL_REQUIRED", "approval"],
    ]);
    const b = await w.runJson([
      "policy",
      "set",
      w.put("g.yaml", 'schema: 1\nbase_currency: "\\uD800"\n'),
      "--approval",
      "ok",
      "--book",
      root,
    ]);
    expect(b.body.errors.map((e) => [e.code, e.line])).toEqual([
      ["YAML_MALFORMED", 2],
    ]);
    expect(state(root)).toEqual(before);
  });

  for (const argv of [
    ["policy", "validate"],
    ["policy", "set", "--dry-run"],
  ]) {
    it(`criterion 12: ${argv.join(" ")} on a too-large, a missing and a folder input gives exactly one INPUT_FILE_* each`, async () => {
      const w = workDir();
      const root = makeBook();
      const before = state(root);
      const big = w.put("big.yaml", Buffer.alloc(1048577, 0x20));
      mkdirSync(path.join(w.cwd, "dir"));
      const cases: [string, string, string][] = [
        [big, "INPUT_FILE_TOO_LARGE", "1048576 bytes"],
        ["missing.yaml", "INPUT_FILE_UNREADABLE", "ENOENT"],
        ["dir", "INPUT_FILE_NOT_REGULAR", ""],
      ];
      for (const [file, code, needle] of cases) {
        const r = await w.runJson([...argv, file, "--book", root]);
        expect(r.code).toBe(2);
        expect(r.body.errors).toHaveLength(1);
        const e = r.body.errors[0] as Problem;
        expect([e.code, e.file, e.line, e.field]).toEqual([
          code,
          file,
          undefined,
          undefined,
        ]);
        if (code === "INPUT_FILE_TOO_LARGE") expect(e.hint).toContain(needle);
        if (code === "INPUT_FILE_UNREADABLE")
          expect(e.message).toContain(needle);
      }
      expect(state(root)).toEqual(before);
    });
  }

  it("criterion 15: --approval on validate, show and the dry run is exactly APPROVAL_NOT_APPLICABLE, book byte-identical", async () => {
    const w = workDir();
    const root = makeBook();
    const f = w.put("f.yaml", policyText());
    const before = state(root);
    for (const argv of [
      ["policy", "validate", f],
      ["policy", "show"],
      ["policy", "set", f, "--dry-run"],
    ]) {
      const { code, body } = await w.runJson([
        ...argv,
        "--approval",
        "x",
        "--book",
        root,
      ]);
      expect(code).toBe(2);
      expect(body.errors.map((e) => [e.code, e.field])).toEqual([
        ["APPROVAL_NOT_APPLICABLE", "approval"],
      ]);
    }
    expect(state(root)).toEqual(before);
  });

  it("criterion 25: an alias is exactly one YAML_MALFORMED at its line on validate, the dry run and the apply; a written-out copy passes", async () => {
    const w = workDir();
    const root = makeBook();
    setInstruments(root, [inst("ETF-WORLD", "a"), inst("ETF-EM", "b")]);
    const before = state(root);
    const lines = [
      "schema: 1",
      "base_currency: EUR",
      "sleeves:",
      "  - id: a",
      "    target: 0.5",
      "    vehicles: &v [{ instrument: ETF-WORLD, weight: 0.5 }, { instrument: ETF-EM, weight: 0.5 }]",
      "  - id: b",
      "    target: 0.5",
      "    vehicles: *v",
      "drift_band: { abs_pp: 5, rel_pct: 25 }",
      "cash: { floor: 0.05 }",
      "limits: { position_max_at_cost: 0.06, position_max_at_market: 0.1, sector_max: 0.25, country_max: 0.2, non_base_currency_max: 0.3 }",
      "",
    ];
    const f = w.put("alias.yaml", lines.join("\n"));
    for (const argv of [
      ["policy", "validate", f],
      ["policy", "set", f, "--dry-run"],
      ["policy", "set", f, "--approval", "x"],
    ]) {
      const { code, body } = await w.runJson([...argv, "--book", root]);
      expect(code).toBe(2);
      expect(body.errors).toHaveLength(1);
      const e = body.errors[0] as Problem;
      expect([e.code, e.file, e.line, e.field]).toEqual([
        "YAML_MALFORMED",
        f,
        9,
        undefined,
      ]);
      expect(e.message).toContain("YAML aliases (*name) are not allowed");
      expect(body.data).toEqual({ errors_total: 1 });
    }
    expect(state(root)).toEqual(before);
    const copy = lines
      .join("\n")
      .replace(
        "vehicles: *v",
        "vehicles: [{ instrument: ETF-WORLD, weight: 0.5 }, { instrument: ETF-EM, weight: 0.5 }]",
      );
    expect(
      (
        await w.runJson([
          "policy",
          "validate",
          w.put("copy.yaml", copy),
          "--book",
          root,
        ])
      ).code,
    ).toBe(0);
  });

  it("criterion 25: a stored head file holding an alias, named by its own SHA-256, is one FILE_MODIFIED on show", async () => {
    const w = workDir();
    const root = makeBook();
    const bytes = Buffer.from(
      policyText().replace(
        '"sector_max":0.25,"country_max":0.2',
        '"sector_max":&m 0.25,"country_max":*m',
      ),
    );
    expect(bytes.toString("utf8")).toContain("*m");
    const id = sha256(bytes);
    const file = `policy/0001-${id.slice(7, 23)}.yaml`;
    writeFileSync(path.join(root, file), bytes);
    writeFileSync(
      path.join(root, ".capdesk/state.yaml"),
      `"policy": "${id}"\n"positions": null\n`,
    );
    const before = state(root);
    const { code, body } = await w.runJson(["policy", "show", "--book", root]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the stored version is not a valid policy version",
        file,
        hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
      },
    ]);
    expect(state(root)).toEqual(before);
  });
});

// T1, CAP-093 QE G4 (Security bf2ee06f, 137adb6e): one duplicate key and one K2
// pair (`1:` and `"1":` in one map) through each of CAP-010's three readers of a
// YAML file: the input file, the stored head and the book's instruments.yaml.
// Confirmation rows: each reader goes through parseBook, which refuses both.
describe("T1 (G4): a duplicate key and a K2 pair through each policy reader", () => {
  /** The policy in block form with `extra` inserted after its first line (so the second key is on line 3). */
  const withFault = (extra: string) => {
    const [first, ...rest] = stringifyBook(basePolicy()).split("\n");
    return [first, ...extra.split("\n"), ...rest].join("\n");
  };
  const faults: [string, string, string][] = [
    ["a duplicate key", '"base_currency": "EUR"', "- id: A\n  id: A\n"],
    ["a K2 pair", '1: 0\n"1": 0', '- 1: a\n  "1": b\n'],
  ];

  it.each(faults)(
    "%s: policy validate <file> is exactly one YAML_MALFORMED at the second key's line",
    async (_, extra) => {
      const w = workDir();
      const root = makeBook();
      const text = withFault(extra);
      const parsed = parseBook(text);
      if (parsed.ok) throw new Error("the fault must not parse");
      expect(parsed.line).toBe(3);
      const before = state(root);
      const { code, body } = await w.runJson([
        "policy",
        "validate",
        w.put("g4.yaml", text),
        "--book",
        root,
      ]);
      expect(code).toBe(2);
      expect(
        body.errors.map((e) => [e.code, e.message, e.file, e.line, e.field]),
      ).toEqual([
        [
          "YAML_MALFORMED",
          `the policy file is not valid YAML: ${parsed.reason}`,
          "g4.yaml",
          3,
          undefined,
        ],
      ]);
      expect(body.data).toEqual({ errors_total: 1 });
      expect(state(root)).toEqual(before);
    },
  );

  it.each(faults)(
    "%s: a self-named stored head holding it is exactly one FILE_MODIFIED on policy show",
    async (_, extra) => {
      const w = workDir();
      const root = makeBook();
      const bytes = Buffer.from(withFault(extra));
      const id = sha256(bytes);
      const file = `policy/0001-${id.slice(7, 23)}.yaml`;
      writeFileSync(path.join(root, file), bytes);
      writeFileSync(
        path.join(root, ".capdesk/state.yaml"),
        `"policy": "${id}"\n"positions": null\n`,
      );
      const before = state(root);
      const { code, body } = await w.runJson([
        "policy",
        "show",
        "--book",
        root,
      ]);
      expect(code).toBe(2);
      expect(body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: "the stored version is not a valid policy version",
          file,
          hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
        },
      ]);
      expect(body.data).toEqual({});
      expect(state(root)).toEqual(before);
    },
  );

  it.each(faults)(
    "%s: an instruments.yaml holding it is exactly one FILE_MODIFIED on policy validate without <file>",
    async (_, __, master) => {
      const b = await bookWith(policyText());
      writeFileSync(path.join(b.root, "instruments.yaml"), master);
      const before = state(b.root);
      const { code, body } = await b.runJson([
        "policy",
        "validate",
        "--book",
        b.root,
      ]);
      expect(code).toBe(2);
      expect(body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: "the instrument master is not valid YAML",
          file: "instruments.yaml",
          hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
        },
      ]);
      expect(body.data).toEqual({ errors_total: 1 });
      expect(state(b.root)).toEqual(before);
    },
  );
});

describe("criterion 8: SLEEVE_IN_USE (ADR-0009, gf-arch25 C4)", () => {
  it("validate with and without <file> names the instrument and the sleeve", async () => {
    const b = await bookWith(policyText());
    setInstruments(b.root, [inst("A", "growth"), inst("B", "equity-wrold")]);
    const before = state(b.root);
    for (const argv of [
      ["policy", "validate"],
      ["policy", "validate", "f.yaml"],
    ]) {
      const { code, body } = await b.runJson([...argv, "--book", b.root]);
      expect(code).toBe(2);
      expect(body.errors.map((e) => [e.code, e.file, e.field])).toEqual([
        ["SLEEVE_IN_USE", "instruments.yaml", "[1].sleeve"],
      ]);
      expect(body.data).toEqual({
        errors_total: 1,
        sleeves_in_use: [{ instrument: "B", sleeve: "equity-wrold" }],
      });
      const text = await b.runText([...argv, "--book", b.root]);
      // ADR-0007 gf-arch51: both pair values in the quoted form.
      expect(text.stderr).toContain(
        '  instrument: "B", sleeve: "equity-wrold"\n',
      );
    }
    expect(state(b.root)).toEqual(before);
  }, 10_000);

  it("T6 (gf-arch51): a pair value that looks like another field stays inside its quotes, on validate and set", () => {
    const forged = "C, sleeve: FAKE";
    for (const spec of [policyValidateCommand, policySetCommand]) {
      const text = spec.refusalText?.({
        ok: false,
        command: spec.name,
        as_of: "2026-11-29",
        data: {
          errors_total: 201,
          sleeves_in_use: [
            { instrument: forged, sleeve: 'a"b' },
            { instrument: "x\\", sleeve: `n${String.fromCodePoint(0x0a)}m` },
          ],
        },
        errors: [],
        warnings: [],
      });
      expect(text).toBe(
        "  shown: 200 of 201 errors; fix these and run the command again to see the rest.\n" +
          '  instrument: "C, sleeve: FAKE", sleeve: "a\\"b"\n' +
          '  instrument: "x\\\\", sleeve: "n\\x0am"\n',
      );
    }
  });
});

describe("criterion 13: the 200 cap (ADR-0007 gf-arch18)", () => {
  for (const argv of [
    ["policy", "validate"],
    ["policy", "set", "--dry-run"],
  ]) {
    it(`${argv.join(" ")}: 250 targets of 2 keep 200 errors in order, errors_total 250, byte-identical reruns, the cut line in text`, async () => {
      const w = workDir();
      const root = makeBook();
      const before = state(root);
      const f = w.put(
        "big.yaml",
        p({
          sleeves: Array.from({ length: 250 }, (_, i) => ({
            id: `s${i}`,
            target: 2,
          })),
        }),
      );
      const first = await w.runJson([...argv, f, "--book", root]);
      expect(first.code).toBe(2);
      expect(first.body.errors.map((e) => e.field)).toEqual(
        Array.from({ length: 200 }, (_, i) => `sleeves[${i}].target`),
      );
      expect(first.body.data.errors_total).toBe(250);
      expect((await w.runJson([...argv, f, "--book", root])).stdout).toBe(
        first.stdout,
      );
      const text = await w.runText([...argv, f, "--book", root]);
      const cut = text.stderr
        .split("\n")
        .filter((l) => l.startsWith("  shown: "));
      expect(cut).toEqual([
        "  shown: 200 of 250 errors; fix these and run the command again to see the rest.",
      ]);
      expect(state(root)).toEqual(before);
    });
  }

  it("one fault gives errors_total 1; a valid policy has no errors_total", async () => {
    const w = workDir();
    const root = makeBook();
    const one = await w.runJson([
      "policy",
      "validate",
      w.put("a.yaml", p({ x: 1 })),
      "--book",
      root,
    ]);
    expect(one.body.data.errors_total).toBe(1);
    const ok = await w.runJson([
      "policy",
      "validate",
      w.put("b.yaml", policyText()),
      "--book",
      root,
    ]);
    expect(ok.code).toBe(0);
    expect(Object.hasOwn(ok.body.data, "errors_total")).toBe(false);
  });
});

describe("criterion 14: escaping in the stored version (ADR-0002 rule 4)", () => {
  it("sleeve ids NO and one holding U+202E read back exactly, NO double-quoted, no raw U+202E", async () => {
    const rlo = String.fromCodePoint(0x202e);
    const b = await bookWith(
      p({
        sleeves: [
          { id: "NO", target: 0.5 },
          { id: `a${rlo}b`, target: 0.5 },
        ],
      }),
    );
    const text = read(b.root, b.file).toString("utf8");
    expect(text.includes(rlo)).toBe(false);
    expect(text).toContain('"id": "NO"');
    const parsed = parseBook(text);
    expect(
      parsed.ok &&
        (parsed.value as { sleeves: { id: string }[] }).sleeves.map(
          (s) => s.id,
        ),
    ).toEqual(["NO", `a${rlo}b`]);
  });
});

describe("criterion 16: no policy head (ADR-0026 gf-arch22 item 1)", () => {
  it("show and validate without <file> on a fresh book are exactly POLICY_HEAD_NONE, also with a hand-copied policy.yaml", async () => {
    const w = workDir();
    const root = makeBook();
    for (const copied of [false, true]) {
      if (copied) writeFileSync(path.join(root, "policy.yaml"), policyText());
      const before = state(root);
      for (const argv of [
        ["policy", "show"],
        ["policy", "validate"],
      ]) {
        const { code, body } = await w.runJson([...argv, "--book", root]);
        expect(code).toBe(2);
        expect(body.errors).toEqual([
          {
            code: "POLICY_HEAD_NONE",
            message: "the book has no policy head",
            hint: "set a policy with capdesk policy set <file> --approval <text>",
          },
        ]);
        // [scan] the hand copy is the scan's FILE_UNTRACKED on policy.yaml.
        expect(body.warnings).toEqual(
          copied ? [pending(root, "FILE_UNTRACKED", "policy.yaml")] : [],
        );
      }
      expect(state(root)).toEqual(before);
    }
    // [scan] and policy set with an approval refuses in step 2a.
    await setRefused(w, root, "FILE_UNTRACKED", "policy.yaml");
  });

  it("[scan] the dry run is a read: with a hand-copied policy.yaml it exits 0 and warns, and writes nothing", async () => {
    const w = workDir();
    const root = makeBook();
    writeFileSync(path.join(root, "policy.yaml"), policyText());
    const file = w.put("f.yaml", policyText());
    const before = state(root);
    const { code, body } = await w.runJson([
      "policy",
      "set",
      file,
      "--dry-run",
      "--book",
      root,
    ]);
    expect(code).toBe(0);
    expect(body.errors).toEqual([]);
    expect(body.warnings).toEqual([
      pending(root, "FILE_UNTRACKED", "policy.yaml"),
    ]);
    expect(state(root)).toEqual(before);
  });

  it("validate <file> on a fresh book exits 0: the head is not read", async () => {
    const w = workDir();
    const root = makeBook();
    expect(
      (
        await w.runJson([
          "policy",
          "validate",
          w.put("f.yaml", policyText()),
          "--book",
          root,
        ])
      ).code,
    ).toBe(0);
  });
});

describe("criteria 17, 18: NO_CHANGE (ADR-0026 gf-arch22 item 4)", () => {
  it("criterion 17: F and V's stored file each give NO_CHANGE with nothing written; no approval gives only APPROVAL_REQUIRED", async () => {
    const b = await bookWith(fixture("defaults-omitted.yaml"));
    b.put("v.yaml", read(b.root, b.file));
    for (const input of ["f.yaml", "v.yaml"]) {
      const before = state(b.root);
      const text = `no-change approval ${input}`;
      const { code, body } = await b.runJson([
        "policy",
        "set",
        input,
        "--approval",
        text,
        "--book",
        b.root,
      ]);
      expect(code).toBe(0);
      expect(body.errors).toEqual([]);
      expect(body.warnings.map((x) => x.code)).toEqual(["NO_CHANGE"]);
      expect(body.data).toEqual({ id: b.id, file: b.file });
      expect(state(b.root)).toEqual(before);
      expect(policyFiles(b.root)).toHaveLength(1);
      expect(
        readFileSync(path.join(b.root, ".capdesk/ledger.jsonl"), "utf8"),
      ).not.toContain(text);
      const none = await b.runJson(["policy", "set", input, "--book", b.root]);
      expect(none.code).toBe(2);
      expect(codes(none.body)).toEqual(["APPROVAL_REQUIRED"]);
      expect(none.body.warnings).toEqual([]);
    }
  });

  it("criterion 18: the dry run of F and of V's file returns the head id and the bytes, with NO_CHANGE", async () => {
    const b = await bookWith(fixture("defaults-omitted.yaml"));
    b.put("v.yaml", read(b.root, b.file));
    const before = state(b.root);
    for (const input of ["f.yaml", "v.yaml"]) {
      const { code, body } = await b.runJson([
        "policy",
        "set",
        input,
        "--dry-run",
        "--book",
        b.root,
      ]);
      expect(code).toBe(0);
      expect(body.data).toEqual({
        id: heads(b.root).value.policy,
        file: b.file,
        version: read(b.root, b.file).toString("utf8"),
      });
      expect(body.warnings.map((x) => x.code)).toEqual(["NO_CHANGE"]);
    }
    expect(state(b.root)).toEqual(before);
  });
});

describe("criterion 19: an earlier policy moves the head back (ADR-0006 gf-arch22 items 1, 2)", () => {
  it("A, B, then A: dry run and apply, one entry writing policy.yaml and state.yaml, then C as 0003", async () => {
    const b = await bookWith(p({ sleeves: [{ id: "a", target: 1 }] }));
    const idA = b.id;
    const fileA = b.file;
    const bytesA = read(b.root, fileA);
    const B = await b.runJson([
      "policy",
      "set",
      b.put("b.yaml", p({ sleeves: [{ id: "b", target: 1 }] })),
      "--approval",
      "B",
      "--book",
      b.root,
    ]);
    expect(B.body.data.file).toMatch(/^policy\/0002-[0-9a-f]{16}\.yaml$/);

    const before = state(b.root);
    const entriesBefore = ledger(b.root).length;
    const dry = await b.runJson([
      "policy",
      "set",
      "f.yaml",
      "--dry-run",
      "--book",
      b.root,
    ]);
    expect(dry.code).toBe(0);
    expect(dry.body.warnings).toEqual([]);
    expect(dry.body.data).toEqual({
      id: idA,
      file: fileA,
      version: bytesA.toString("utf8"),
    });
    expect(state(b.root)).toEqual(before);

    const moved = await b.runJson([
      "policy",
      "set",
      "f.yaml",
      "--approval",
      "back to A",
      "--book",
      b.root,
    ]);
    expect(moved.code).toBe(0);
    expect(heads(b.root).value.policy).toBe(idA);
    expect(read(b.root, "policy.yaml").equals(bytesA)).toBe(true);
    expect(policyFiles(b.root)).toHaveLength(2);
    expect(read(b.root, fileA).equals(bytesA)).toBe(true);
    const entries = ledger(b.root) as unknown as LedgerEntry[];
    expect(entries).toHaveLength(entriesBefore + 1);
    const last = entries.at(-1) as LedgerEntry;
    expect(last.files.map((f) => f.path)).toEqual([
      ".capdesk/state.yaml",
      "policy.yaml",
    ]);
    expect(last.approval?.items).toEqual([{ kind: "policy", id: idA }]);
    expect(state(b.root).commits).toBe(before.commits + 1);
    const shown = await b.runJson(["policy", "show", "--book", b.root]);
    expect(shown.body.data.head).toBe(idA);
    expect(shown.body.data.policy).toBe(bytesA.toString("utf8"));

    // The replay rule: every entry writing policy.yaml carries a policy item with its SHA-256.
    for (const entry of entries) {
      const written = entry.files.find((f) => f.path === "policy.yaml");
      if (written === undefined) continue;
      expect(entry.approval?.items).toContainEqual({
        kind: "policy",
        id: `sha256:${written.sha256 ?? ""}`,
      });
    }
    expect(unapprovedEntries(entries)).toEqual([]);

    const C = await b.runJson([
      "policy",
      "set",
      b.put("c.yaml", p({ sleeves: [{ id: "c", target: 1 }] })),
      "--approval",
      "C",
      "--book",
      b.root,
    ]);
    expect(C.body.data.file).toMatch(/^policy\/0003-[0-9a-f]{16}\.yaml$/);
  }, 10_000);
});

describe("criterion 20: the head version read (ADR-0006 gf-arch22 item 4)", () => {
  it("a hand edit to policy.yaml only: show answers from the head version file", async () => {
    const b = await bookWith(policyText());
    const stored = read(b.root, b.file).toString("utf8");
    writeFileSync(
      path.join(b.root, "policy.yaml"),
      p({ base_currency: "USD" }),
    );
    const before = state(b.root);
    const { code, body } = await b.runJson([
      "policy",
      "show",
      "--book",
      b.root,
    ]);
    expect(code).toBe(0);
    expect(body.data).toEqual({ head: b.id, file: b.file, policy: stored });
    // [scan] the edit is the scan's FILE_MODIFIED on policy.yaml.
    expect(body.warnings).toEqual([
      pending(b.root, "FILE_MODIFIED", "policy.yaml"),
    ]);
    expect(state(b.root)).toEqual(before);
    await setRefused(b, b.root, "FILE_MODIFIED", "policy.yaml");
  }, 10_000);

  type Break = (root: string, file: string) => void;
  const cases: [
    string,
    Break,
    (id: string, file: string) => Partial<Problem>,
    (id: string) => Record<string, unknown>,
    // [scan] the scan finding the break leaves: code and path.
    (file: string) => [string, string],
  ][] = [
    [
      "one changed byte in the head file",
      (root, file) => {
        const bytes = read(root, file);
        bytes.writeUInt8(
          bytes.readUInt8(bytes.length - 2) ^ 1,
          bytes.length - 2,
        );
        writeFileSync(path.join(root, file), bytes);
      },
      (_, file) => ({ code: "FILE_MODIFIED", file, field: undefined }),
      () => ({}),
      (file) => ["FILE_MODIFIED", file],
    ],
    [
      "the head file deleted",
      (root, file) => rmSync(path.join(root, file)),
      () => ({ code: "FILE_MISSING", file: undefined, field: "policy" }),
      (id) => ({ missing: { policy: id } }),
      (file) => ["FILE_MISSING", file],
    ],
    [
      'state.yaml holding policy: "abc"',
      (root) =>
        writeFileSync(
          path.join(root, ".capdesk/state.yaml"),
          'policy: "abc"\npositions: null\n',
        ),
      () => ({
        code: "FILE_MODIFIED",
        file: ".capdesk/state.yaml",
        field: "policy",
      }),
      () => ({}),
      () => ["FILE_MODIFIED", ".capdesk/state.yaml"],
    ],
    [
      "state.yaml deleted",
      (root) => rmSync(path.join(root, ".capdesk/state.yaml")),
      () => ({
        code: "FILE_MISSING",
        file: ".capdesk/state.yaml",
        field: undefined,
      }),
      () => ({}),
      () => ["FILE_MISSING", ".capdesk/state.yaml"],
    ],
  ];
  it.each(cases)(
    "%s: show and validate are exactly that one error, nothing shown, nothing written",
    async (_, breakIt, want, data, scanned) => {
      const b = await bookWith(policyText());
      breakIt(b.root, b.file);
      const before = state(b.root);
      const expected = want(b.id, b.file);
      const [scanCode, scanFile] = scanned(b.file);
      for (const argv of [
        ["policy", "show"],
        ["policy", "validate"],
      ]) {
        const { code, body } = await b.runJson([...argv, "--book", b.root]);
        expect(code).toBe(2);
        expect(body.errors).toHaveLength(1);
        const e = body.errors[0] as Problem;
        expect({ code: e.code, file: e.file, field: e.field }).toEqual(
          expected,
        );
        expect(body.data).toEqual(data(b.id));
        // [scan] the read-side warning for the same path.
        expect(body.warnings).toEqual([pending(b.root, scanCode, scanFile)]);
      }
      expect(state(b.root)).toEqual(before);
      // [scan] in every case, policy set with an approval refuses in step 2a.
      await setRefused(b, b.root, scanCode, scanFile);
    },
    10_000,
  );
});
