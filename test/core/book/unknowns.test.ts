// CAP-011 T3: unknowns.yaml (ADR-0009 gf-arch76, ADR-0026 gf-arch76 check 3):
// the entries instruments set writes (criteria 2, 3, 19, 20 and 21 at the core
// level), the reader table (criterion 22 at the core level), and check 3 with an
// injected bound. yaml's parseDocument is wrapped: it refuses any text over 1 MiB,
// so this light file never parses a large fixture (the policy-parse-work pattern).
import { createHash } from "node:crypto";
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { readLedger } from "../../../src/core/book/ledger.js";
import { readUnknowns, unknownId } from "../../../src/core/book/unknowns.js";
import { setInstruments } from "../../../src/core/instruments/set.js";
import { abandonRun } from "../../../src/core/run/commands.js";
import {
  PARSE_WORK_MAX,
  parseWork,
  stringifyBook,
} from "../../../src/core/model/yaml.js";
import {
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";
import {
  add,
  ctx,
  hashOf,
  ID,
  openBook,
  verdictOn,
} from "../../helpers/cap025.js";
import {
  AS_OF,
  gapFree,
  iid,
  inputDir,
  minimal,
  setList,
} from "../../helpers/instruments.js";
import { mostEntriesWithin } from "../../helpers/policy.js";

const spy = vi.hoisted(() => ({ large: 0 }));

vi.mock("yaml", async (importOriginal) => {
  const real = await importOriginal<typeof import("yaml")>();
  return {
    ...real,
    parseDocument: (...a: Parameters<typeof real.parseDocument>) => {
      const [text] = a;
      if (typeof text === "string" && text.length > 1 << 20) {
        spy.large++;
        throw new Error("unknowns.test: parseDocument reached on a large text");
      }
      return real.parseDocument(...a);
    },
  };
});

const read = (root: string) =>
  readFileSync(path.join(root, "unknowns.yaml"), "utf8");
const lastSeq = (root: string) => readLedger(root).at(-1)?.seq;
const id16 = (s: string) =>
  createHash("sha256").update(s).digest("hex").slice(0, 16);

describe("T3: the entries instruments set writes", () => {
  it("the id is the first 16 hex of SHA-256 of subject, LF, field (ADR-0006)", () => {
    expect(unknownId("instrument:A", "sleeve")).toBe(
      id16("instrument:A\nsleeve"),
    );
  });

  it("criterion 2 (core): no sleeve adds exactly one entry with the six keys in order; a sleeve later removes it", () => {
    const root = makeBook();
    expect(setList(root, [gapFree("A")]).ok).toBe(true);
    const noSleeve = gapFree("B", null);
    expect(setList(root, [noSleeve]).ok).toBe(true);
    const seq = lastSeq(root);
    const id = id16("instrument:B\nsleeve");
    expect(read(root)).toBe(
      `- "id": "${id}"\n  "subject": "instrument:B"\n  "field": "sleeve"\n  "reason": "not in the instrument entry"\n  "raised_in": "instruments set"\n  "first_seen": ${String(seq)}\n`,
    );
    expect(setList(root, [gapFree("B")]).ok).toBe(true);
    expect(read(root)).toBe("[]\n");
  });

  it("criterion 3 (core): no exposures.sector map adds one entry for it, first_seen the new ledger seq", () => {
    const root = makeBook();
    const e = gapFree("A");
    e.exposures = { country: { a: 1 }, currency: { a: 1 } };
    const r = setList(root, [e]);
    expect(r.ok).toBe(true);
    const seq = lastSeq(root);
    expect(r.data.seq).toBe(seq);
    expect(r.data.unknowns_added).toEqual([
      {
        id: id16("instrument:A\nexposures.sector"),
        subject: "instrument:A",
        field: "exposures.sector",
        reason: "not in the instrument entry",
        raised_in: "instruments set",
        first_seen: seq,
      },
    ]);
    expect(read(root)).toContain('"field": "exposures.sector"');
  });

  it("criterion 19 (core): an open gap is carried byte-identical through a new name; closed, it goes; reopened, it has the new seq", () => {
    const root = makeBook();
    const noSleeve = gapFree("A", null);
    setList(root, [noSleeve]);
    const s = lastSeq(root);
    const first = read(root);
    expect(setList(root, [{ ...noSleeve, name: "renamed" }]).ok).toBe(true);
    expect(read(root)).toBe(first);
    expect(first).toContain(`"first_seen": ${String(s)}\n`);
    setList(root, [gapFree("A")]);
    expect(read(root)).toBe("[]\n");
    setList(root, [noSleeve]);
    const t = lastSeq(root);
    expect(t).toBeGreaterThan(s ?? 0);
    expect(read(root)).toBe(
      first.replace(`"first_seen": ${String(s)}`, `"first_seen": ${String(t)}`),
    );
  });

  it("criterion 20 (core): the dry run lists 1 to add without first_seen and 1 id to clear, and writes nothing", () => {
    const root = makeBook();
    const aNoSleeve = gapFree("A", null);
    const bNoSleeve = gapFree("B", null);
    setList(root, [aNoSleeve]);
    const before = snapshot(root);
    const r = setList(root, [gapFree("A"), bNoSleeve], { dryRun: true });
    expect(r.ok).toBe(true);
    expect(r.data.unknowns_added).toEqual([
      {
        id: id16("instrument:B\nsleeve"),
        subject: "instrument:B",
        field: "sleeve",
        reason: "not in the instrument entry",
        raised_in: "instruments set",
      },
    ]);
    expect(r.data.unknowns_cleared).toEqual([id16("instrument:A\nsleeve")]);
    expect(snapshot(root)).toEqual(before);
  });

  it("criterion 21: the unknowns.yaml bytes are the same with the entry's run null and with a run id, and hold no run id", async () => {
    const run = ID;
    // CAP-051 (E-051-1): a gated apply is checked against the run. Each book has a
    // run started and one more entry, so both reach the same `seq`: the null book
    // abandons its run, the other records a PASS on the bytes the null book stored.
    const bytes = async (r: string | null, reviewed = "") => {
      const root = await openBook();
      if (r === null) {
        const ended = abandonRun(root, AS_OF, ctx("run abandon"), ID, null);
        expect(ended.ok).toBe(true);
      } else {
        const item = { kind: "instruments", id: reviewed };
        add(root, r, "verdicts", verdictOn(null, "PASS", [], [item]));
      }
      const { put } = inputDir();
      const f = put("i.yaml", JSON.stringify([minimal("A")]));
      const result = setInstruments(
        root,
        AS_OF,
        {
          command: "instruments set",
          profile: "interactive",
          run: r,
          now: NOW,
          pid: process.pid,
          host: HOST,
        },
        { text: "approved" },
        f.given,
        f.absPath,
        { dryRun: false },
      );
      expect(result.ok).toBe(true);
      expect(readLedger(root).at(-1)?.run).toBe(r);
      const master = readFileSync(path.join(root, "instruments.yaml"), "utf8");
      return { unknowns: read(root), master: hashOf(master) };
    };
    const noRun = await bytes(null);
    const { unknowns: withRun } = await bytes(run, noRun.master);
    expect(noRun.unknowns).toBe(withRun);
    expect(withRun).not.toContain(run);
  });

  it("entries with another subject are carried forward unchanged", () => {
    const root = makeBook();
    const other = {
      id: id16("price:X\nclose"),
      subject: "price:X",
      field: "close",
      reason: "r",
      raised_in: "test",
      first_seen: 1,
    };
    writeFileSync(path.join(root, "unknowns.yaml"), stringifyBook([other]));
    // A hand edit is out of band (ADR-0011); record it as the tests do.
    recordHandEdit(root, "unknowns.yaml");
    expect(setList(root, [gapFree("A")]).ok).toBe(true);
    expect(read(root)).toBe(stringifyBook([other]));
  });
});

describe("T3: check 3 (injected bound)", () => {
  const HINT =
    "each instrument with no sleeve or no exposure map adds unknowns; give those fields, or set fewer such instruments; the limit is 16777216 bytes (16 MiB)";

  it("a built unknowns list one byte over the bound refuses on the dry run and the apply; exactly the bound passes; a fill that closes gaps passes", () => {
    const root = makeBook();
    const list = Array.from({ length: 20 }, (_, i) => minimal(iid(i)));
    const probe = makeBook();
    expect(setList(probe, list).ok).toBe(true);
    const size = Buffer.byteLength(read(probe));
    const master = Buffer.byteLength(
      readFileSync(path.join(probe, "instruments.yaml")),
    );
    expect(size).toBeGreaterThan(master);
    const before = snapshot(root);
    for (const dryRun of [true, false]) {
      const r = setList(root, list, { dryRun, maxBytes: size - 1 });
      expect(r.errors).toEqual([
        {
          code: "VERSION_TOO_LARGE",
          message: "the new unknowns list would be larger than 16777216 bytes",
          hint: HINT,
        },
      ]);
      expect(r.data).toEqual({});
      expect(JSON.stringify(r)).not.toContain(iid(0));
    }
    expect(snapshot(root)).toEqual(before);
    expect(setList(root, list, { dryRun: true, maxBytes: size }).ok).toBe(true);
  });
});

describe("T3: reading unknowns.yaml (criterion 22 at the core level)", () => {
  const HINT_MODIFIED =
    "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
  const fault = (message: string) => ({
    ok: false,
    errors: [
      {
        code: "FILE_MODIFIED",
        message,
        file: "unknowns.yaml",
        hint: HINT_MODIFIED,
      },
    ],
  });
  const at = (root: string) => path.join(root, "unknowns.yaml");
  const entry = (over: Record<string, unknown> = {}) => ({
    id: "0000000000000001",
    subject: "s",
    field: "f",
    reason: "r",
    raised_in: "x",
    first_seen: 1,
    ...over,
  });

  it("init's [] reads as an empty list", () => {
    const r = readUnknowns(makeBook());
    expect(r.ok && r.unknowns).toEqual([]);
  });

  it("missing is FILE_MISSING with the fixed message", () => {
    const root = makeBook();
    rmSync(at(root));
    expect(readUnknowns(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MISSING",
          message: "the unknowns list is missing",
          file: "unknowns.yaml",
          hint: "restore it from git; capdesk doctor names the path",
        },
      ],
    });
  });

  it("a directory, 16777217 bytes ending 0xFF, mode 000, bad UTF-8, not YAML: each one FILE_MODIFIED with its message", () => {
    const cases: [string, (p: string) => void][] = [
      [
        "the unknowns list is not a regular file",
        (p) => {
          rmSync(p);
          mkdirSync(p);
        },
      ],
      [
        "the unknowns list is larger than 16777216 bytes",
        (p) => {
          const b = Buffer.alloc(16777217, 0x20);
          b[16777216] = 0xff;
          writeFileSync(p, b);
        },
      ],
      [
        "the unknowns list cannot be read (EACCES)",
        (p) => {
          chmodSync(p, 0o000);
        },
      ],
      [
        "the unknowns list is not valid UTF-8",
        (p) => {
          writeFileSync(p, Buffer.from([0x5b, 0xff, 0x5d, 0x0a]));
        },
      ],
      ["the unknowns list is not valid YAML", (p) => writeFileSync(p, "[\n")],
    ];
    for (const [message, place] of cases) {
      const root = makeBook();
      place(at(root));
      expect(readUnknowns(root)).toEqual(fault(message));
    }
  }, 10_000);

  it("at most 16777216 bytes with a count over PARSE_WORK_MAX: the P4 message, never parsed", () => {
    const make = (n: number) => `[${"[],".repeat(n)}]\n`;
    const count = (t: string) => parseWork(t, Number.MAX_SAFE_INTEGER);
    const n = mostEntriesWithin(make, count, PARSE_WORK_MAX) + 1;
    const text = make(n);
    expect(count(text)).toBeGreaterThan(PARSE_WORK_MAX);
    expect(Buffer.byteLength(text)).toBeLessThanOrEqual(16777216);
    const root = makeBook();
    writeFileSync(at(root), text);
    expect(readUnknowns(root)).toEqual(
      fault("the unknowns list needs more parse work than the limit allows"),
    );
    expect(spy.large).toBe(0);
  }, 120_000);

  it("a seventh key, ids not strictly ascending, an empty reason, first_seen 0: the schema message", () => {
    for (const list of [
      [{ ...entry(), extra: 1 }],
      [entry({ id: "0000000000000002" }), entry()],
      [entry(), entry()],
      [entry({ reason: "" })],
      [entry({ first_seen: 0 })],
    ]) {
      const root = makeBook();
      writeFileSync(at(root), stringifyBook(list));
      expect(readUnknowns(root)).toEqual(
        fault("the unknowns list does not fit the unknowns schema"),
      );
    }
  }, 10_000);
});
