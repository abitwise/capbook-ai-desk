// CAP-011 QE (cap-011-qe): cases the engineer's tests leave open, each found by a
// mutation of src that the CAP-011 test files did not catch (QE note, context
// cap-011). Light: small books, no child, no heap flag, no new timeout.
// - the order of refusals: the book reads (instruments.yaml, then unknowns.yaml,
//   then the policy head) before the input file (Tech Lead plan steps 1 and 2,
//   ADR-0026 gf-arch76 "Order"); check 1 before check 3; checks 1 to 3 before
//   NO_CHANGE;
// - a book-read fault is outside the capped check: no data.errors_total;
// - the default parse-work budget is PARSE_WORK_MAX exactly (check 2, criterion 16);
// - unknowns.yaml: sorted by id with several gaps, a `sleeve: null` master entry
//   is a gap (ADR-0009 gf-arch76 "absent or null"), and the file is in the change
//   set only when its bytes change;
// - SLEEVES_UNCHECKED on the dry run as on the apply;
// - the apply reads the ledger seq under the book lock (ADR-0009 "Seq source");
// - `policy validate --instruments <draft>` with no <file>: a draft read fault
//   carries data.errors_total 1.
import {
  existsSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import {
  PARSE_WORK_MAX,
  parseBook,
  stringifyBook,
} from "../../src/core/model/yaml.js";
import {
  git,
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import {
  full,
  gapFree,
  listText,
  minimal,
  setHead,
  setList,
} from "../helpers/instruments.js";
import { basePolicy, policyText } from "../helpers/policy.js";

/** What the wrapped functions saw. */
const seen = vi.hoisted(() => ({ seqUnderLock: [] as boolean[] }));

// readLedger, wrapped: a call from set.ts's nextSeq records whether the book
// lock file exists at that moment. Every call still reads the real ledger.
vi.mock("../../src/core/book/ledger.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../src/core/book/ledger.js")>();
  const fs = await import("node:fs");
  const nodePath = await import("node:path");
  return {
    ...real,
    readLedger: (root: string) => {
      if ((new Error().stack ?? "").includes("nextSeq")) {
        seen.seqUnderLock.push(
          fs.existsSync(nodePath.join(root, ".capdesk/lock")),
        );
      }
      return real.readLedger(root);
    },
  };
});

// parseWork, wrapped: a text holding a marker id gets a fixed count, so the
// default budget is checked at PARSE_WORK_MAX and one over it without a 13 MiB
// master. Every other text gets the real count.
vi.mock("../../src/core/model/yaml.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../src/core/model/yaml.js")>();
  return {
    ...real,
    parseWork: (text: string, budget?: number) => {
      if (text.includes("ZZWORKOVER")) return real.PARSE_WORK_MAX + 1;
      if (text.includes("ZZWORKAT")) return real.PARSE_WORK_MAX;
      return real.parseWork(text, budget);
    },
  };
});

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
    return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
  };
  return { cwd, put, runJson };
}

/** The NFR-10 compare: every file hash, HEAD, the commit count and git status. */
const state = (root: string) => ({
  ...snapshot(root),
  status: git(root, "status", "--porcelain"),
});

const dry = (file: string, root: string) => [
  "instruments",
  "set",
  file,
  "--dry-run",
  "--book",
  root,
];
const apply = (file: string, root: string) => [
  "instruments",
  "set",
  file,
  "--approval",
  "approved",
  "--book",
  root,
];

const read = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");
const bytesOf = (root: string, rel: string) =>
  Buffer.byteLength(readFileSync(path.join(root, rel)));

const MASTER_HINT =
  "the instrument master holds every instrument; the limit is 16777216 bytes (16 MiB)";
const BYTES = "the new instrument master would be larger than 16777216 bytes";
const WORK =
  "the new instrument master would need more parse work than the read limit allows";

/** The policy head's stored version, as a book-relative path. */
function headVersion(root: string): string {
  const dir = path.join(root, "policy");
  const [name] = readdirSync(dir).filter((n) => n.endsWith(".yaml"));
  if (name === undefined) throw new Error("headVersion: no policy version");
  return path.join("policy", name);
}

describe("QE: the order of refusals (book reads, then the input file)", () => {
  it("an unknowns.yaml fault comes before an input file fault: exactly the book fault, no data.errors_total", async () => {
    const w = workDir();
    const root = makeBook();
    rmSync(path.join(root, "unknowns.yaml"));
    const before = state(root);
    const r = await w.runJson(dry("missing.yaml", root));
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MISSING", "unknowns.yaml"],
    ]);
    expect(r.body.data).toEqual({});
    expect(state(root)).toEqual(before);
  });

  it("an instruments.yaml fault comes before an unknowns.yaml fault: exactly the master fault, no data.errors_total", async () => {
    const w = workDir();
    const root = makeBook();
    writeFileSync(path.join(root, "instruments.yaml"), "[\n");
    rmSync(path.join(root, "unknowns.yaml"));
    const before = state(root);
    const r = await w.runJson(
      dry(w.put("a.yaml", listText([minimal("A")])), root),
    );
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file, e.message])).toEqual([
      [
        "FILE_MODIFIED",
        "instruments.yaml",
        "the instrument master is not valid YAML",
      ],
    ]);
    expect(r.body.data).toEqual({});
    expect(state(root)).toEqual(before);
  });

  it("an unknowns.yaml fault comes before a policy head fault", async () => {
    const w = workDir();
    const root = makeBook();
    setHead(root, ["growth"]);
    const version = path.join(root, headVersion(root));
    writeFileSync(version, `${readFileSync(version, "utf8")}# edited\n`);
    rmSync(path.join(root, "unknowns.yaml"));
    const before = state(root);
    const r = await w.runJson(
      dry(w.put("a.yaml", listText([minimal("A")])), root),
    );
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MISSING", "unknowns.yaml"],
    ]);
    expect(state(root)).toEqual(before);
    // With unknowns.yaml back, the head fault is the one error.
    writeFileSync(path.join(root, "unknowns.yaml"), "[]\n");
    const head = await w.runJson(
      dry(w.put("b.yaml", listText([minimal("A")])), root),
    );
    expect(head.code).toBe(2);
    expect(head.body.errors).toHaveLength(1);
    expect(head.body.errors[0]?.code).toBe("FILE_MODIFIED");
    expect(head.body.errors[0]?.file).not.toBe("unknowns.yaml");
  });
});

describe("QE: the order of the write checks", () => {
  it("a built master and a built unknowns list both over the bound: the check 1 message (check 1 runs before check 3)", () => {
    const list = Array.from({ length: 20 }, (_, i) => minimal(`A${i}`));
    const probe = makeBook();
    expect(setList(probe, list).ok).toBe(true);
    const master = bytesOf(probe, "instruments.yaml");
    expect(bytesOf(probe, "unknowns.yaml")).toBeGreaterThan(master);
    const root = makeBook();
    const before = snapshot(root);
    for (const dryRun of [true, false]) {
      const r = setList(root, list, { dryRun, maxBytes: master - 1 });
      expect(r.errors).toEqual([
        { code: "VERSION_TOO_LARGE", message: BYTES, hint: MASTER_HINT },
      ]);
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("an input whose merged master equals instruments.yaml still gets check 1 before NO_CHANGE", () => {
    const root = makeBook();
    expect(setList(root, [full("A"), full("B")]).ok).toBe(true);
    const size = bytesOf(root, "instruments.yaml");
    const before = snapshot(root);
    for (const dryRun of [true, false]) {
      const r = setList(root, [full("B")], { dryRun, maxBytes: size - 1 });
      expect(r.errors).toEqual([
        { code: "VERSION_TOO_LARGE", message: BYTES, hint: MASTER_HINT },
      ]);
      expect(r.warnings).toEqual([]);
    }
    expect(snapshot(root)).toEqual(before);
    const same = setList(root, [full("B")], { dryRun: true, maxBytes: size });
    expect(same.warnings.map((x) => x.code)).toEqual(["NO_CHANGE"]);
  });

  it("check 2 at the default budget: a count of PARSE_WORK_MAX passes, one over refuses (parseWork stubbed for two marker ids)", () => {
    const root = makeBook();
    const before = snapshot(root);
    for (const dryRun of [true, false]) {
      const r = setList(root, [gapFree("ZZWORKOVER")], { dryRun });
      expect(r.errors).toEqual([
        { code: "VERSION_TOO_LARGE", message: WORK, hint: MASTER_HINT },
      ]);
      expect(r.data).toEqual({});
    }
    expect(snapshot(root)).toEqual(before);
    expect(PARSE_WORK_MAX).toBe(144179200);
    expect(setList(root, [gapFree("ZZWORKAT")], { dryRun: true }).ok).toBe(
      true,
    );
  });
});

describe("QE: the unknowns list as written", () => {
  it("several gaps over several instruments are written sorted strictly by id, and the next set reads the file back", () => {
    const root = makeBook();
    expect(setList(root, [minimal("A"), minimal("B"), minimal("C")]).ok).toBe(
      true,
    );
    const parsed = parseBook(read(root, "unknowns.yaml"));
    const ids = (parsed.ok ? (parsed.value as { id: string }[]) : []).map(
      (u) => u.id,
    );
    expect(ids).toHaveLength(12);
    expect(ids).toEqual([...ids].sort());
    expect(new Set(ids).size).toBe(12);
    const next = setList(root, [gapFree("D")]);
    expect(next.ok).toBe(true);
    expect(next.errors).toEqual([]);
  });

  it("a master entry with sleeve null is a sleeve gap (ADR-0009: absent or null)", () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, "instruments.yaml"),
      stringifyBook([{ ...gapFree("X", null), sleeve: null }]),
    );
    recordHandEdit(root, "instruments.yaml");
    const r = setList(root, [gapFree("Y")]);
    expect(r.ok).toBe(true);
    const seq = readLedger(root).at(-1)?.seq;
    const parsed = parseBook(read(root, "unknowns.yaml"));
    expect(parsed.ok && parsed.value).toEqual([
      expect.objectContaining({
        subject: "instrument:X",
        field: "sleeve",
        first_seen: seq,
      }) as unknown,
    ]);
    // The null is not written back: the stored form leaves the key out.
    expect(read(root, "instruments.yaml")).not.toContain('"sleeve": null');
  });

  it("an input sleeve of null is the same gap as no sleeve", () => {
    const root = makeBook();
    expect(setList(root, [{ ...gapFree("Z", null), sleeve: null }]).ok).toBe(
      true,
    );
    const parsed = parseBook(read(root, "unknowns.yaml"));
    expect(parsed.ok && parsed.value).toEqual([
      expect.objectContaining({
        subject: "instrument:Z",
        field: "sleeve",
      }) as unknown,
    ]);
  });

  it("unknowns.yaml is in the change set only when its bytes change", () => {
    const root = makeBook();
    expect(setList(root, [gapFree("A")]).ok).toBe(true);
    const paths = () =>
      (readLedger(root).at(-1)?.files ?? []).map((f) => f.path).sort();
    expect(paths()).toEqual(["instruments.yaml"]);
    expect(setList(root, [gapFree("B", null)]).ok).toBe(true);
    expect(paths()).toEqual(["instruments.yaml", "unknowns.yaml"]);
    // A gap carried forward, another instrument changed: unknowns.yaml unchanged.
    expect(setList(root, [{ ...gapFree("A"), name: "renamed" }]).ok).toBe(true);
    expect(paths()).toEqual(["instruments.yaml"]);
  });
});

describe("QE: SLEEVES_UNCHECKED and the dry run", () => {
  it("without a policy head, a dry run that would write warns SLEEVES_UNCHECKED, as the apply does; with a head it does not", () => {
    const root = makeBook();
    const r = setList(root, [gapFree("A", "anything")], { dryRun: true });
    expect(r.ok).toBe(true);
    expect(r.warnings.map((w) => w.code)).toEqual(["SLEEVES_UNCHECKED"]);
    const headed = makeBook();
    setHead(headed, ["growth"]);
    const h = setList(headed, [gapFree("A")], { dryRun: true });
    expect([h.ok, h.warnings]).toEqual([true, []]);
  });
});

describe("QE: the ledger seq is read under the book lock (ADR-0009 Seq source)", () => {
  it("the apply's seq read happens while .capdesk/lock exists, and first_seen is that seq", () => {
    const root = makeBook();
    seen.seqUnderLock.length = 0;
    const r = setList(root, [gapFree("A", null)]);
    expect(r.ok).toBe(true);
    expect(seen.seqUnderLock.length).toBeGreaterThan(0);
    expect(seen.seqUnderLock.every((held) => held)).toBe(true);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
    const parsed = parseBook(read(root, "unknowns.yaml"));
    expect(parsed.ok && parsed.value).toEqual([
      expect.objectContaining({
        first_seen: readLedger(root).at(-1)?.seq,
      }) as unknown,
    ]);
  });
});

describe("QE: policy validate --instruments with no <file>", () => {
  it("a draft that cannot be read is exactly one INPUT_FILE_UNREADABLE with data.errors_total 1, book unchanged", async () => {
    const w = workDir();
    const root = makeBook();
    const set = await w.runJson([
      "policy",
      "set",
      w.put("p.yaml", policyText(basePolicy())),
      "--approval",
      "x",
      "--book",
      root,
    ]);
    expect(set.code).toBe(0);
    const before = state(root);
    const r = await w.runJson([
      "policy",
      "validate",
      "--instruments",
      "missing.yaml",
      "--book",
      root,
    ]);
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["INPUT_FILE_UNREADABLE", "missing.yaml"],
    ]);
    expect(r.body.data).toEqual({ errors_total: 1 });
    expect(state(root)).toEqual(before);
  });

  it("the apply form of instruments set refuses an unreadable input the same way, book unchanged", async () => {
    const w = workDir();
    const root = makeBook();
    const before = state(root);
    const r = await w.runJson(apply("missing.yaml", root));
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["INPUT_FILE_UNREADABLE", "missing.yaml"],
    ]);
    expect(r.body.data).toEqual({ errors_total: 1 });
    expect(state(root)).toEqual(before);
  });
});
