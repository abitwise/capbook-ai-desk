// CAP-062 T6: `capdesk positions diff [<a> <b>]` acceptance, criteria 1 to 12,
// through the real run() with a fixed clock. Every case takes the NFR-10 snapshot
// (file hashes, git HEAD and commit count) before and after and finds it equal.
// The [scan] clauses (criterion 6 second case, criterion 7 bullet 1, criterion 12
// bullets 5 and 6) are carried by CAP-009, which merged second (Dependencies,
// CAP-055 pattern): the tests named "[scan]" assert them through run().
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { serializeVersion } from "../../src/core/positions/version.js";
import type { PositionVersion } from "../../src/core/positions/version.js";
import { HOST, makeBook, NOW, snapshot, tempDir } from "../helpers/book.js";
import { assertDeterministic } from "../helpers/determinism.js";
import {
  bookV1,
  bookV1V2,
  storeLedgered,
  V1,
  type Stored,
} from "../helpers/positions-book.js";
import { importOrigin, put } from "../helpers/versions.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const STATE = ".capdesk/state.yaml";
const HINT_MODIFIED =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";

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
  as_of: string;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}
type Lists = Record<"added" | "removed" | "changed", Record<string, unknown>[]>;
interface DiffData {
  from: { id: string; parent: string | null; as_of: string } | null;
  to: { id: string; parent: string | null; as_of: string };
  positions: Lists;
  cash: Lists;
  accounts: Lists;
}

async function diffJson(root: string, ...args: string[]) {
  const r = await run(
    ["positions", "diff", ...args, "--book", root, "--json"],
    io,
  );
  return {
    code: r.code,
    stdout: r.stdout,
    body: JSON.parse(r.stdout) as Envelope,
  };
}

async function diffText(root: string, ...args: string[]) {
  return run(["positions", "diff", ...args, "--book", root], io);
}

/** Flips one byte of a stored file in place: its SHA-256 no longer fits its name. */
function flipByte(root: string, s: Stored) {
  const copy = Uint8Array.from(s.bytes);
  copy[copy.length - 2] = copy[copy.length - 2] === 0x30 ? 0x31 : 0x30;
  writeFileSync(path.join(root, s.file), copy);
}

const id16 = (s: Stored) => s.id.slice(7, 23);

// The read-side scan's warnings (CAP-009, ADR-0011 gf-arch52 Q1): the finding's
// `<CODE>: <message>`, file and hint, word for word from src/core/book/scan.ts.
const modified = (file: string): Problem => ({
  code: "OUT_OF_BAND_PENDING",
  message: "FILE_MODIFIED: the file differs from its ledger entry",
  file,
  hint: "restore it from git; ledger adopt cannot record a change to this file",
});
const untracked = (file: string): Problem => ({
  code: "OUT_OF_BAND_PENDING",
  message: "FILE_UNTRACKED: the entry is not in the ledger",
  file,
  hint: "the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again",
});
// CAP-086 declared integrity edit E-9: an untracked dated prices file gets the
// adoptable hint (T2), so it has its own helper.
const untrackedAdoptable = (file: string): Problem => ({
  ...untracked(file),
  hint: "the core manages this location: record it with capdesk ledger adopt, or move it out of the book",
});
const DIFF_KEYS = ["accounts", "cash", "from", "positions", "to"];
const LIST_KEYS = ["added", "changed", "removed"];

describe("criterion 1: a reference whose file is not intact", () => {
  it("<V1 full> <V2 full> on a changed V1 gives exactly 1 FILE_MODIFIED, no REF_*, no diff", async () => {
    const { root, s1, s2 } = bookV1V2();
    flipByte(root, s1);
    const before = snapshot(root);
    const { code, body } = await diffJson(root, s1.id, s2.id);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the stored version does not match the id in its name",
        file: s1.file,
        hint: HINT_MODIFIED,
      },
    ]);
    expect(body.data).toEqual({ refs: { a: s1.id, b: s2.id } });
    for (const key of DIFF_KEYS)
      expect(Object.hasOwn(body.data, key)).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 2: two runs give byte-identical output listing every change", () => {
  it("JSON and text, in-process, twice", async () => {
    const { root, s1, s2 } = bookV1V2();
    const before = snapshot(root);
    const j1 = await diffJson(root, s1.id, s2.id);
    const j2 = await diffJson(root, s1.id, s2.id);
    expect(j1.code).toBe(0);
    expect(j2.stdout).toBe(j1.stdout);
    const d = j1.body.data as unknown as DiffData;
    expect(
      [d.positions, d.cash, d.accounts].map((l) => [
        l.added.length,
        l.removed.length,
        l.changed.length,
      ]),
    ).toEqual([
      [1, 1, 1],
      [0, 0, 1],
      [0, 0, 1],
    ]);
    const t1 = await diffText(root, s1.id, s2.id);
    const t2 = await diffText(root, s1.id, s2.id);
    expect(t1.code).toBe(0);
    expect(t2.stdout).toBe(t1.stdout);
    expect(t1.stdout.split("\n").filter((l) => l !== "")).toHaveLength(5);
    expect(snapshot(root)).toEqual(before);
  });

  it("the built bin gives the same bytes under every TZ, locale and clock (NFR-01)", () => {
    const { root, s1, s2 } = bookV1V2();
    const before = snapshot(root);
    // Text mode carries no date: the whole matrix.
    const text = assertDeterministic(process.execPath, [
      bin,
      "positions",
      "diff",
      s1.id,
      id16(s2),
      "--book",
      root,
    ]);
    expect(text[0]?.stdout.toString()).toContain("positions changed: ");
    // JSON carries the envelope as_of, today's date: one fixed clock at which
    // every matrix time zone has the same local date.
    const json = assertDeterministic(
      process.execPath,
      [bin, "positions", "diff", "--book", root, "--json"],
      { env: { CAPDESK_TEST_FAKE_NOW: "2026-06-15T06:00:00.000Z" } },
    );
    const body = JSON.parse(json[0]?.stdout.toString() ?? "") as Envelope;
    expect(body.as_of).toBe("2026-06-15");
    expect((body.data as unknown as DiffData).to.id).toBe(s2.id);
    expect(snapshot(root)).toEqual(before);
  }, 120_000);
});

describe("criterion 3: the argument count, before NOT_A_BOOK", () => {
  const MESSAGE = "positions diff takes 0 or 2 arguments, got 1";

  it("one argument is exactly 1 ARGUMENT_MISSING with a fixed message, in a book and outside one", async () => {
    const { root } = bookV1V2();
    const before = snapshot(root);
    const { code, body } = await diffJson(root, "x");
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      { code: "ARGUMENT_MISSING", message: MESSAGE },
    ]);
    expect(body.errors[0]?.message).not.toContain("x");
    const dir = tempDir();
    const outside = await diffJson(dir, "x");
    expect(outside.code).toBe(2);
    expect(outside.body.errors).toEqual([
      { code: "ARGUMENT_MISSING", message: MESSAGE },
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("three arguments are ARGUMENT_UNEXPECTED", async () => {
    const { root } = bookV1V2();
    const before = snapshot(root);
    const { code, body } = await diffJson(root, "x", "y", "z");
    expect(code).toBe(2);
    expect(body.errors.map((e) => e.code)).toEqual(["ARGUMENT_UNEXPECTED"]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 4: a book straight after init", () => {
  it("no argument is exactly 1 POSITIONS_HEAD_NONE with a hint naming positions import", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]?.code).toBe("POSITIONS_HEAD_NONE");
    expect(body.errors[0]?.hint).toContain("positions import");
    expect(snapshot(root)).toEqual(before);
  });

  it("two well-formed id16s give exactly 2 REF_NOT_FOUND, a then b, and no POSITIONS_HEAD_NONE", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const { code, body } = await diffJson(
      root,
      "0123456789abcdef",
      "fedcba9876543210",
    );
    expect(code).toBe(2);
    expect(body.errors.map((e) => [e.code, e.field])).toEqual([
      ["REF_NOT_FOUND", "a"],
      ["REF_NOT_FOUND", "b"],
    ]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 5: reference forms", () => {
  it("each malformed <a> is exactly 1 REF_MALFORMED, field a, the argument in data only", async () => {
    const { root, s1, s2 } = bookV1V2();
    const before = snapshot(root);
    for (const arg of [
      "HEAD",
      id16(s1).toUpperCase(),
      s1.id.slice(7),
      "",
      "0001",
      "none",
    ]) {
      const { code, body } = await diffJson(root, arg, s2.id);
      expect(code).toBe(2);
      expect(body.errors).toHaveLength(1);
      const [e] = body.errors;
      expect(e?.code).toBe("REF_MALFORMED");
      expect(e?.field).toBe("a");
      expect(e && Object.hasOwn(e, "file")).toBe(false);
      expect(e && Object.hasOwn(e, "line")).toBe(false);
      expect((body.data.refs as Record<string, string>).a).toBe(arg);
      if (arg !== "") expect(e?.message).not.toContain(arg);
    }
    expect(id16(s1).toUpperCase()).not.toBe(id16(s1));
    expect(snapshot(root)).toEqual(before);
  });

  it("a policy version's id16 and an unmatched id16 are exactly 1 REF_NOT_FOUND, field a", async () => {
    const { root, s2 } = bookV1V2();
    const policyId16 = "fedcba9876543210";
    put(root, `policy/0001-${policyId16}.yaml`, "schema: 1\n");
    const before = snapshot(root);
    for (const arg of [policyId16, "0123456789abcdef"]) {
      const { code, body } = await diffJson(root, arg, s2.id);
      expect(code).toBe(2);
      expect(body.errors.map((e) => [e.code, e.field])).toEqual([
        ["REF_NOT_FOUND", "a"],
      ]);
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("both failing give exactly 2 errors, a first", async () => {
    const { root } = bookV1V2();
    const before = snapshot(root);
    const { code, body } = await diffJson(root, "0123456789abcdef", "HEAD");
    expect(code).toBe(2);
    expect(body.errors.map((e) => [e.code, e.field])).toEqual([
      ["REF_NOT_FOUND", "a"],
      ["REF_MALFORMED", "b"],
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("V1's full id and V1's id16 both exit 0 with byte-identical stdout", async () => {
    const { root, s1, s2 } = bookV1V2();
    const before = snapshot(root);
    const full = await diffJson(root, s1.id, s2.id);
    const short = await diffJson(root, id16(s1), s2.id);
    expect(full.code).toBe(0);
    expect(short.code).toBe(0);
    expect(short.stdout).toBe(full.stdout);
    expect((await diffText(root, id16(s1), s2.id)).stdout).toBe(
      (await diffText(root, s1.id, s2.id)).stdout,
    );
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 6, second case: a byte-identical copy is one version", () => {
  it("<V1 id16> <V2 id16> with V1's bytes under a second name exits 0", async () => {
    const { root, s1, s2 } = bookV1V2();
    put(root, `positions/0009-${id16(s1)}.yaml`, s1.bytes);
    const before = snapshot(root);
    const { code, body } = await diffJson(root, id16(s1), id16(s2));
    expect(code).toBe(0);
    expect(body.errors).toEqual([]);
    expect((body.data as unknown as DiffData).from?.id).toBe(s1.id);
    expect(snapshot(root)).toEqual(before);
  });

  it("[scan] warnings[] holds exactly 1 OUT_OF_BAND_PENDING for the scan's FILE_UNTRACKED on the copy", async () => {
    const { root, s1, s2 } = bookV1V2();
    const copy = `positions/0009-${id16(s1)}.yaml`;
    put(root, copy, s1.bytes);
    const before = snapshot(root);
    const { code, body } = await diffJson(root, id16(s1), id16(s2));
    expect(code).toBe(0);
    expect(body.warnings).toEqual([untracked(copy)]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 7: the book's own references (no argument)", () => {
  it("a changed V1 gives exactly 1 FILE_MODIFIED naming V1's path, and no diff", async () => {
    const { root, s1 } = bookV1V2();
    flipByte(root, s1);
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the stored version does not match the id in its name",
        file: s1.file,
        hint: HINT_MODIFIED,
      },
    ]);
    expect(body.data).toEqual({});
    expect(snapshot(root)).toEqual(before);
  });

  it("[scan] a changed V1: warnings[] holds exactly 1 OUT_OF_BAND_PENDING for V1's path", async () => {
    const { root, s1 } = bookV1V2();
    flipByte(root, s1);
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(2);
    expect(body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", s1.file],
    ]);
    expect(body.warnings).toEqual([modified(s1.file)]);
    expect(snapshot(root)).toEqual(before);
  });

  it("V1 deleted gives exactly 1 FILE_MISSING, field parent, no file, V1's id in data", async () => {
    const { root, s1 } = bookV1V2();
    rmSync(path.join(root, s1.file));
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({
      code: "FILE_MISSING",
      field: "parent",
    });
    expect(Object.hasOwn(body.errors[0] ?? {}, "file")).toBe(false);
    expect(body.data).toEqual({ missing: { parent: s1.id } });
    expect(snapshot(root)).toEqual(before);
  });

  it("V2 deleted gives exactly 1 FILE_MISSING, field positions, V2's id in data", async () => {
    const { root, s2 } = bookV1V2();
    rmSync(path.join(root, s2.file));
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({
      code: "FILE_MISSING",
      field: "positions",
    });
    expect(body.data).toEqual({ missing: { positions: s2.id } });
    expect(snapshot(root)).toEqual(before);
  });

  it('state.yaml with positions: "abc" gives exactly 1 FILE_MODIFIED on state.yaml, field positions', async () => {
    const { root } = bookV1V2();
    writeFileSync(path.join(root, STATE), 'policy: null\npositions: "abc"\n');
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({
      code: "FILE_MODIFIED",
      file: STATE,
      field: "positions",
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("state.yaml deleted gives exactly 1 FILE_MISSING with file state.yaml", async () => {
    const { root } = bookV1V2();
    rmSync(path.join(root, STATE));
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({ code: "FILE_MISSING", file: STATE });
    expect(snapshot(root)).toEqual(before);
  });

  it("<V1 id16> <V1 full> on a changed V1 gives exactly 1 FILE_MODIFIED, reported once, no REF_*", async () => {
    const { root, s1 } = bookV1V2();
    flipByte(root, s1);
    const before = snapshot(root);
    const { code, body } = await diffJson(root, id16(s1), s1.id);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the stored version does not match the id in its name",
        file: s1.file,
        hint: HINT_MODIFIED,
      },
    ]);
    expect(snapshot(root)).toEqual(before);
  });
});

/** Every list of `data` sorted by its key fields with code-unit order. */
function expectSorted(d: DiffData) {
  const key = (r: Record<string, unknown>, fields: string[]) =>
    JSON.stringify(fields.map((f) => r[f]));
  const sorted = (rows: Record<string, unknown>[], fields: string[]) => {
    const keys = rows.map((r) => key(r, fields));
    expect(keys).toEqual([...keys].sort());
  };
  for (const list of LIST_KEYS as (keyof Lists)[]) {
    sorted(d.positions[list], ["account", "instrument"]);
    sorted(d.cash[list], ["account", "currency"]);
    sorted(d.accounts[list], ["account"]);
  }
}

describe("criterion 8: the diff result", () => {
  it("V1 against V2 (no argument): the refs, the keys, one entry per change, stored strings, sorted", async () => {
    const { root, s1, s2 } = bookV1V2();
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(0);
    const d = body.data as unknown as DiffData;
    expect(Object.keys(d).sort()).toEqual(DIFF_KEYS);
    expect(d.from).toEqual({ id: s1.id, parent: null, as_of: "2026-11-02" });
    expect(d.to).toEqual({ id: s2.id, parent: s1.id, as_of: "2026-11-05" });
    for (const k of ["positions", "cash", "accounts"] as const) {
      expect(Object.keys(d[k]).sort()).toEqual(LIST_KEYS);
    }
    expect(d.positions).toEqual({
      added: [
        {
          account: "A",
          instrument: "GOLD-ETC",
          quantity: "2",
          cost_basis: "310.00",
          currency: "EUR",
        },
      ],
      removed: [
        {
          account: "A",
          instrument: "ETF-EM",
          quantity: "4",
          cost_basis: "80.00",
          currency: "EUR",
        },
      ],
      changed: [
        {
          account: "A",
          instrument: "ETF-WORLD",
          from: {
            account: "A",
            instrument: "ETF-WORLD",
            quantity: "12.5",
            cost_basis: "1234.56",
            currency: "EUR",
          },
          to: {
            account: "A",
            instrument: "ETF-WORLD",
            quantity: "13",
            cost_basis: "1234.56",
            currency: "EUR",
          },
        },
      ],
    });
    expect(d.cash).toEqual({
      added: [],
      removed: [],
      changed: [
        {
          account: "A",
          currency: "EUR",
          from: { account: "A", currency: "EUR", amount: "500.00" },
          to: { account: "A", currency: "EUR", amount: "450.00" },
        },
      ],
    });
    expect(d.accounts).toEqual({
      added: [],
      removed: [],
      changed: [
        {
          account: "A",
          from: { account: "A", as_of: "2026-11-01" },
          to: { account: "A", as_of: "2026-11-05" },
        },
      ],
    });
    const lists = JSON.stringify([d.positions, d.cash, d.accounts]);
    expect(lists).not.toContain('"B"');
    expectSorted(d);
    expect(snapshot(root)).toEqual(before);
  });

  it("<V2 full> <V1 full> swaps from, added and removed, and each changed entry's from and to", async () => {
    const { root, s1, s2 } = bookV1V2();
    const before = snapshot(root);
    const fwd = (await diffJson(root, s1.id, s2.id)).body
      .data as unknown as DiffData;
    const { code, body } = await diffJson(root, s2.id, s1.id);
    expect(code).toBe(0);
    const back = body.data as unknown as DiffData;
    expect(back.from).toEqual(fwd.to);
    expect(back.to).toEqual(fwd.from);
    expect(back.from).not.toBeNull();
    for (const k of ["positions", "cash", "accounts"] as const) {
      expect(back[k].added).toEqual(fwd[k].removed);
      expect(back[k].removed).toEqual(fwd[k].added);
      expect(back[k].changed).toEqual(
        fwd[k].changed.map((c) => ({ ...c, from: c.to, to: c.from })),
      );
    }
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 9: one version against itself", () => {
  it("<V2 full> <V2 id16> gives 9 empty lists and empty errors and warnings; text is one fixed line", async () => {
    const { root, s2 } = bookV1V2();
    const before = snapshot(root);
    const { code, body } = await diffJson(root, s2.id, id16(s2));
    expect(code).toBe(0);
    const d = body.data as unknown as DiffData;
    for (const k of ["positions", "cash", "accounts"] as const) {
      expect(d[k]).toEqual({ added: [], removed: [], changed: [] });
    }
    expect(body.errors).toEqual([]);
    expect(body.warnings).toEqual([]);
    const text = await diffText(root, s2.id, id16(s2));
    expect(text.code).toBe(0);
    expect(text.stdout).toBe("no changes\n");
    expect(text.stderr).toBe("");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 10: a head with parent: null diffs from an empty base", () => {
  it("from is null, every row and account is added, and the key set is criterion 8's", async () => {
    const { root, s1, version } = bookV1();
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(0);
    const d = body.data as unknown as DiffData;
    expect(Object.keys(d).sort()).toEqual(DIFF_KEYS);
    expect(d.from).toBeNull();
    expect(d.to).toEqual({ id: s1.id, parent: null, as_of: version.as_of });
    expect(d.positions.added).toHaveLength(version.positions.length);
    expect(d.positions.added).toEqual(
      expect.arrayContaining(version.positions),
    );
    expect(d.cash.added).toEqual(expect.arrayContaining(version.cash));
    expect(d.cash.added).toHaveLength(version.cash.length);
    expect(d.accounts.added.map((a) => a.account)).toEqual(["A", "B"]);
    for (const k of ["positions", "cash", "accounts"] as const) {
      expect(Object.keys(d[k]).sort()).toEqual(LIST_KEYS);
      expect(d[k].removed).toEqual([]);
      expect(d[k].changed).toEqual([]);
    }
    expectSorted(d);
    expect(snapshot(root)).toEqual(before);
  });

  it("text mode: one line per added entry, in data order, and no other line", async () => {
    const { root, version } = bookV1();
    const text = await diffText(root);
    expect(text.code).toBe(0);
    const lines = text.stdout.split("\n");
    expect(lines.pop()).toBe("");
    const n =
      version.positions.length + version.cash.length + version.accounts.length;
    expect(lines).toHaveLength(n);
    const labels = lines.map((l) => /^[a-z]+ [a-z]+: /.exec(l)?.[0]);
    expect(labels).toEqual([
      ...version.positions.map(() => "positions added: "),
      ...version.cash.map(() => "cash added: "),
      ...version.accounts.map(() => "accounts added: "),
    ]);
  });
});

describe("criterion 11: book text in the output", () => {
  const RLO = String.fromCodePoint(0x202e);
  const EVIL = `A${RLO}B\ncapdesk: forged`;

  function evilBook() {
    const root = makeBook();
    const base: PositionVersion = {
      schema: 1,
      parent: null,
      origin: importOrigin(EVIL),
      as_of: "2026-11-02",
      accounts: [{ account: EVIL, as_of: "2026-11-02" }],
      positions: [],
      cash: [{ account: EVIL, currency: "EUR", amount: "1" }],
    };
    const s1 = storeLedgered(root, base);
    const next: PositionVersion = {
      ...base,
      parent: s1.id,
      as_of: "2026-11-03",
      accounts: [{ account: EVIL, as_of: "2026-11-03" }],
      positions: [
        {
          account: EVIL,
          instrument: "ETF-WORLD",
          quantity: "1",
          cost_basis: "1",
          currency: "EUR",
        },
      ],
      cash: [{ account: EVIL, currency: "EUR", amount: "2" }],
    };
    storeLedgered(root, next);
    return root;
  }

  it("text mode: no raw U+202E, every line starts with fixed literal text, none with capdesk:", async () => {
    const root = evilBook();
    const before = snapshot(root);
    const text = await diffText(root);
    expect(text.code).toBe(0);
    expect(text.stdout).not.toContain(RLO);
    const lines = text.stdout.split("\n").filter((l) => l !== "");
    expect(lines).toHaveLength(3);
    for (const l of lines) {
      expect(l).toMatch(
        /^(positions|cash|accounts) (added|removed|changed): account: /,
      );
      expect(l.startsWith("capdesk:")).toBe(false);
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("--json: the parsed account id equals the original; no message or hint holds book text", async () => {
    const root = evilBook();
    const { code, body } = await diffJson(root);
    expect(code).toBe(0);
    const d = body.data as unknown as DiffData;
    expect(d.positions.added[0]?.account).toBe(EVIL);
    expect(d.cash.changed[0]?.account).toBe(EVIL);
    for (const p of [...body.errors, ...body.warnings]) {
      expect(`${p.message}${p.hint ?? ""}`).not.toContain(RLO);
    }
    expect(body.errors).toEqual([]);
  });
});

describe("criterion 12: flags, profile and the book's state", () => {
  it("--as-of is FLAG_NOT_APPLICABLE, field as-of", async () => {
    const { root } = bookV1V2();
    const before = snapshot(root);
    const { code, body } = await diffJson(root, "--as-of", "2026-11-28");
    expect(code).toBe(2);
    expect(body.errors.map((e) => [e.code, e.field])).toEqual([
      ["FLAG_NOT_APPLICABLE", "as-of"],
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("--approval x is exactly 1 APPROVAL_NOT_APPLICABLE, in a book and outside one", async () => {
    const { root } = bookV1V2();
    const before = snapshot(root);
    for (const dir of [root, tempDir()]) {
      const { code, body } = await diffJson(dir, "--approval", "x");
      expect(code).toBe(2);
      expect(body.errors.map((e) => [e.code, e.field])).toEqual([
        ["APPROVAL_NOT_APPLICABLE", "approval"],
      ]);
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("no flags outside a book is NOT_A_BOOK", async () => {
    const dir = tempDir();
    const { code, body } = await diffJson(dir);
    expect(code).toBe(2);
    expect(body.errors.map((e) => e.code)).toEqual(["NOT_A_BOOK"]);
    expect(snapshot(dir).files).toEqual({});
  });

  it("--profile readonly exits 0 with the same data", async () => {
    const { root } = bookV1V2();
    const before = snapshot(root);
    const plain = await diffJson(root);
    const ro = await diffJson(root, "--profile", "readonly");
    expect(ro.code).toBe(0);
    expect(ro.body.data).toEqual(plain.body.data);
    expect(snapshot(root)).toEqual(before);
  });

  it("a hand edit of state.yaml to V1's id answers from V1 as the head (from is null)", async () => {
    const { root, s1 } = bookV1V2();
    writeFileSync(
      path.join(root, STATE),
      `policy: null\npositions: "${s1.id}"\n`,
    );
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(0);
    const d = body.data as unknown as DiffData;
    expect(d.from).toBeNull();
    expect(d.to.id).toBe(s1.id);
    expect(snapshot(root)).toEqual(before);
  });

  it("[scan] an untracked file in a core-managed path exits 0 with exactly 1 OUT_OF_BAND_PENDING", async () => {
    const { root } = bookV1V2();
    const plain = await diffJson(root);
    expect(plain.body.warnings).toEqual([]);
    put(root, "prices/2026-11-27.yaml", new TextEncoder().encode("x: 1\n"));
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(0);
    expect(body.data).toEqual(plain.body.data);
    expect(body.warnings).toEqual([
      untrackedAdoptable("prices/2026-11-27.yaml"),
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("[scan] the state.yaml hand edit: warnings[] holds exactly 1 OUT_OF_BAND_PENDING for its FILE_MODIFIED", async () => {
    const { root, s1 } = bookV1V2();
    writeFileSync(
      path.join(root, STATE),
      `policy: null\npositions: "${s1.id}"\n`,
    );
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(0);
    expect((body.data as unknown as DiffData).from).toBeNull();
    expect(body.warnings).toEqual([modified(STATE)]);
    expect(snapshot(root)).toEqual(before);
  });
});

// The serializer the helper uses is the core's: V1's id is its bytes' SHA-256.
describe("fixture check", () => {
  it("V1's stored id is the core serializer's", () => {
    expect(bookV1().s1.id).toBe(serializeVersion(V1()).id);
  });
});
