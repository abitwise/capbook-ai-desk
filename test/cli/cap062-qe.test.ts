// CAP-062 QE (cap-062-qe): edge cases of `capdesk positions diff [<a> <b>]` beyond
// the engineer's acceptance tests. References: path-like, option-like, near-miss,
// very long and non-ASCII arguments, unknown full ids and REF_AMBIGUOUS on `b`, on
// both, and behind a broken candidate. Refusals: an unreadable, oversized or
// linked stored version, a linked positions/, a version that is intact but not
// UTF-8. Output: add, remove and change per account, an empty diff in the
// no-argument form, the stored strings, code-unit order with non-ASCII account ids
// across time zones and locales (NFR-01). Every case finds the NFR-10 snapshot
// (file hashes, git HEAD, commit count) equal before and after. Synthetic data only.
import { createHash } from "node:crypto";
import {
  chmodSync,
  mkdirSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { diffPositions } from "../../src/core/positions/commands.js";
import type { PositionVersion } from "../../src/core/positions/version.js";
import { HOST, makeBook, NOW, snapshot } from "../helpers/book.js";
import { assertDeterministic } from "../helpers/determinism.js";
import {
  bookV1V2,
  storeLedgered,
  type Stored,
} from "../helpers/positions-book.js";
import { IMPORT_FILE, importOrigin, put } from "../helpers/versions.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const isRoot = process.getuid?.() === 0;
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
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}
type Lists = Record<"added" | "removed" | "changed", Record<string, unknown>[]>;
interface DiffData {
  from: { id: string } | null;
  to: { id: string };
  positions: Lists;
  cash: Lists;
  accounts: Lists;
}

/** `positions diff <args> --json`; the args come after `--`, so none is a flag. */
async function refsJson(root: string, a: string, b: string) {
  const r = await run(
    ["positions", "diff", "--book", root, "--json", "--", a, b],
    io,
  );
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

async function diffJson(root: string, ...args: string[]) {
  const r = await run(
    ["positions", "diff", ...args, "--book", root, "--json"],
    io,
  );
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

const id16 = (s: Stored) => s.id.slice(7, 23);
const real = (b: Uint8Array) =>
  `sha256:${createHash("sha256").update(b).digest("hex")}`;

/** Exactly one REF_* error on `field`, with no file, line or argument in its text. */
function expectOneRef(
  body: Envelope,
  code: string,
  field: string,
  arg: string,
) {
  expect(body.errors).toHaveLength(1);
  const [e] = body.errors;
  expect(e?.code).toBe(code);
  expect(e?.field).toBe(field);
  expect(e && Object.hasOwn(e, "file")).toBe(false);
  expect(e && Object.hasOwn(e, "line")).toBe(false);
  if (arg !== "") {
    expect(`${e?.message}${e?.hint}`).not.toContain(arg);
  }
  expect(e?.message.length).toBeLessThan(200);
}

describe("references: path-like, option-like and near-miss arguments", () => {
  it("each is exactly 1 REF_MALFORMED on a, the argument only in data.refs", async () => {
    const { root, s1, s2 } = bookV1V2();
    const before = snapshot(root);
    const h = s1.id.slice(7);
    const args = [
      "../../etc/passwd",
      "/etc/passwd",
      s1.file,
      `${id16(s1)}.yaml`,
      "-x",
      "--json",
      "--",
      "@HEAD",
      "HEAD~1",
      "head",
      id16(s1).slice(0, 15),
      `${id16(s1)}0`,
      `sha256:${h.slice(0, 63)}`,
      `sha256:${h}0`,
      `sha256:${id16(s1)}`,
      `SHA256:${h}`,
      `sha256:${h.toUpperCase()}`,
      `sha512:${h}`,
      `sha256 ${h}`,
      `${id16(s1)}\n`,
      ` ${id16(s1)}`,
      `${id16(s1)} `,
      // Fullwidth digits and letters: not [0-9a-f].
      [...id16(s1)]
        .map((c) => String.fromCodePoint(c.codePointAt(0)! + 0xfee0))
        .join(""),
      `${String.fromCodePoint(0x202e)}${id16(s1).slice(1)}`,
    ];
    for (const arg of args) {
      const { code, body } = await refsJson(root, arg, s2.id);
      expect(code, JSON.stringify(arg)).toBe(2);
      expectOneRef(body, "REF_MALFORMED", "a", arg);
      expect(body.data).toEqual({ refs: { a: arg, b: s2.id } });
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("an option-like argument without -- is a usage error before any reference check", async () => {
    const { root, s2 } = bookV1V2();
    const before = snapshot(root);
    const { code, body } = await diffJson(root, "-x", s2.id);
    expect(code).toBe(2);
    expect(body.errors.map((e) => e.code)).toEqual(["FLAG_UNKNOWN"]);
    expect(snapshot(root)).toEqual(before);
  });

  it("a malformed b is REF_MALFORMED on b; a read check never runs for a then", async () => {
    const { root, s1 } = bookV1V2();
    const before = snapshot(root);
    const { code, body } = await refsJson(root, s1.id, "../positions");
    expect(code).toBe(2);
    expectOneRef(body, "REF_MALFORMED", "b", "../positions");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("references: very long and non-ASCII arguments", () => {
  it("a 1 MiB argument is REF_MALFORMED; JSON keeps it in data, the text-mode refusal never prints it", async () => {
    const { root, s2 } = bookV1V2();
    const before = snapshot(root);
    for (const arg of ["a".repeat(1 << 20), "0".repeat((1 << 20) + 7)]) {
      const { code, body } = await refsJson(root, arg, s2.id);
      expect(code).toBe(2);
      expectOneRef(body, "REF_MALFORMED", "a", arg.slice(0, 64));
      expect((body.data.refs as Record<string, string>).a).toBe(arg);
      const text = await run(
        ["positions", "diff", "--book", root, "--", arg, s2.id],
        io,
      );
      expect(text.code).toBe(2);
      expect(text.stdout).toBe("");
      expect(text.stderr).not.toContain(arg.slice(0, 64));
      expect(text.stderr.length).toBeLessThan(1000);
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("non-ASCII arguments round-trip in data and never reach the text-mode stderr", async () => {
    const { root } = bookV1V2();
    const before = snapshot(root);
    const RLO = String.fromCodePoint(0x202e);
    const a = `${RLO}abc\ncapdesk: forged`;
    const b = `é\u{1f600}${String.fromCodePoint(0x9b)}`;
    const { code, body } = await refsJson(root, a, b);
    expect(code).toBe(2);
    expect(body.errors.map((e) => [e.code, e.field])).toEqual([
      ["REF_MALFORMED", "a"],
      ["REF_MALFORMED", "b"],
    ]);
    expect(body.data).toEqual({ refs: { a, b } });
    const text = await run(
      ["positions", "diff", "--book", root, "--", a, b],
      io,
    );
    expect(text.code).toBe(2);
    expect(text.stderr).not.toContain(RLO);
    expect(text.stderr).not.toContain("forged");
    expect(text.stderr).not.toContain(String.fromCodePoint(0x9b));
    for (const line of text.stderr.split("\n").filter((l) => l !== "")) {
      expect(line).toMatch(/^(capdesk: REF_MALFORMED: | {2}hint: )/);
    }
    expect(snapshot(root)).toEqual(before);
  });
});

describe("references: unknown full ids", () => {
  it("a full id with no candidate is REF_NOT_FOUND on a, and on b", async () => {
    const { root, s1 } = bookV1V2();
    const before = snapshot(root);
    const unknown = `sha256:${"0".repeat(64)}`;
    const onA = await refsJson(root, unknown, s1.id);
    expect(onA.code).toBe(2);
    expectOneRef(onA.body, "REF_NOT_FOUND", "a", unknown);
    const onB = await refsJson(root, s1.id, unknown);
    expect(onB.code).toBe(2);
    expectOneRef(onB.body, "REF_NOT_FOUND", "b", unknown);
    expect(snapshot(root)).toEqual(before);
  });

  it("a full id that shares V1's id16 but not its tail is REF_NOT_FOUND (V1 intact)", async () => {
    const { root, s1, s2 } = bookV1V2();
    const before = snapshot(root);
    const last = s1.id.at(-1) === "0" ? "1" : "0";
    const other = `${s1.id.slice(0, -1)}${last}`;
    const { code, body } = await refsJson(root, other, s2.id);
    expect(code).toBe(2);
    expectOneRef(body, "REF_NOT_FOUND", "a", other);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("references: REF_AMBIGUOUS (injected hash, Test notes)", () => {
  const ID16 = "0123456789abcdef";
  const FULL_A = `sha256:${ID16}${"a".repeat(48)}`;
  const FULL_B = `sha256:${ID16}${"b".repeat(48)}`;
  const fake = (b: Uint8Array) => {
    const t = new TextDecoder().decode(b);
    if (t === "first\n" || t === "first copy\n") return FULL_A;
    if (t === "second\n") return FULL_B;
    return real(b);
  };

  function collide(root: string) {
    put(root, `positions/0010-${ID16}.yaml`, "second\n");
    put(root, `positions/0011-${ID16}.yaml`, "first\n");
    put(root, `positions/0012-${ID16}.yaml`, "first copy\n");
  }

  it("on b: exactly 1 REF_AMBIGUOUS, field b, the 2 distinct full ids sorted (3 candidates)", () => {
    const { root, s1 } = bookV1V2();
    collide(root);
    const before = snapshot(root);
    const r = diffPositions(root, "2026-11-28", [s1.id, ID16], {
      sha256: fake,
    });
    expect(r.errors.map((e) => [e.code, e.field, e.hint])).toEqual([
      ["REF_AMBIGUOUS", "b", "give the full id"],
    ]);
    expect(r.data).toEqual({
      refs: { a: s1.id, b: ID16 },
      candidates: { b: [FULL_A, FULL_B] },
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("on both: 2 errors, a first, candidates for both", () => {
    const { root } = bookV1V2();
    collide(root);
    const r = diffPositions(root, "2026-11-28", [ID16, ID16], {
      sha256: fake,
    });
    expect(r.errors.map((e) => [e.code, e.field])).toEqual([
      ["REF_AMBIGUOUS", "a"],
      ["REF_AMBIGUOUS", "b"],
    ]);
    expect(r.data.candidates).toEqual({
      a: [FULL_A, FULL_B],
      b: [FULL_A, FULL_B],
    });
  });

  it("a full id among colliding candidates resolves: REF_AMBIGUOUS is for a short id only", () => {
    const { root } = bookV1V2();
    collide(root);
    // Both bytes fail schema 1, so the result is the parse refusal, not a REF_*.
    const r = diffPositions(root, "2026-11-28", [FULL_A, FULL_B], {
      sha256: fake,
    });
    expect(r.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", `positions/0011-${ID16}.yaml`],
      ["FILE_MODIFIED", `positions/0010-${ID16}.yaml`],
    ]);
    expect(r.errors.every((e) => !e.code.startsWith("REF_"))).toBe(true);
  });

  it("a broken candidate beside the collision gives FILE_MODIFIED only, no REF_AMBIGUOUS (gf-arch25)", () => {
    const { root, s2 } = bookV1V2();
    collide(root);
    put(root, `positions/0013-${ID16}.yaml`, "broken\n");
    const r = diffPositions(root, "2026-11-28", [ID16, s2.id], {
      sha256: fake,
    });
    expect(r.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the stored version does not match the id in its name",
        file: `positions/0013-${ID16}.yaml`,
        hint: HINT_MODIFIED,
      },
    ]);
    expect(r.data).toEqual({ refs: { a: ID16, b: s2.id } });
  });
});

describe("refusals: a stored version that cannot be used", () => {
  /** The no-argument form and `<V1 id16> <V2 full>`: each exactly `expected`. */
  async function bothForms(
    root: string,
    s1: Stored,
    s2: Stored,
    expected: Problem[],
    snap = true,
  ) {
    const before = snap ? snapshot(root) : null;
    const none = await diffJson(root);
    expect(none.code).toBe(2);
    expect(none.body.errors).toEqual(expected);
    expect(none.body.data).toEqual({});
    const two = await refsJson(root, id16(s1), s2.id);
    expect(two.code).toBe(2);
    expect(two.body.errors).toEqual(expected);
    expect(two.body.data).toEqual({ refs: { a: id16(s1), b: s2.id } });
    if (before !== null) expect(snapshot(root)).toEqual(before);
  }

  it.skipIf(isRoot)(
    "an unreadable V1 is exactly 1 FILE_MODIFIED with the errno, in both forms",
    async () => {
      const { root, s1, s2 } = bookV1V2();
      const file = path.join(root, s1.file);
      // The snapshot reads every file, so it is taken while V1 is readable.
      const before = snapshot(root);
      chmodSync(file, 0o000);
      try {
        await bothForms(
          root,
          s1,
          s2,
          [
            {
              code: "FILE_MODIFIED",
              message: "the stored version cannot be read (EACCES)",
              file: s1.file,
              hint: HINT_MODIFIED,
            },
          ],
          false,
        );
      } finally {
        chmodSync(file, 0o644);
      }
      expect(snapshot(root)).toEqual(before);
    },
  );

  it("a V1 larger than the read bound is exactly 1 FILE_MODIFIED, in both forms", async () => {
    const { root, s1, s2 } = bookV1V2();
    writeFileSync(path.join(root, s1.file), Buffer.alloc(16777217, 0x20));
    await bothForms(root, s1, s2, [
      {
        code: "FILE_MODIFIED",
        message: "the stored version is larger than 16777216 bytes",
        file: s1.file,
        hint: HINT_MODIFIED,
      },
    ]);
  });

  it("a V1 that is a link to V1's own bytes is exactly 1 FILE_MODIFIED (no link is followed)", async () => {
    const { root, s1, s2 } = bookV1V2();
    const file = path.join(root, s1.file);
    renameSync(file, path.join(root, "v1-bytes.yaml"));
    symlinkSync(path.join(root, "v1-bytes.yaml"), file);
    await bothForms(root, s1, s2, [
      {
        code: "FILE_MODIFIED",
        message: "the stored version is not a regular file",
        file: s1.file,
        hint: HINT_MODIFIED,
      },
    ]);
  });

  it("V2's bytes under V1's name (a tampered name) are exactly 1 FILE_MODIFIED", async () => {
    const { root, s1, s2 } = bookV1V2();
    writeFileSync(path.join(root, s1.file), s2.bytes);
    await bothForms(root, s1, s2, [
      {
        code: "FILE_MODIFIED",
        message: "the stored version does not match the id in its name",
        file: s1.file,
        hint: HINT_MODIFIED,
      },
    ]);
  });

  it("an intact head that is not UTF-8 is 1 FILE_MODIFIED; no byte of it reaches the output", () => {
    const { root, s2 } = bookV1V2();
    const bytes = Buffer.concat([
      Buffer.from("schema: 1\nSECRETMARK: "),
      Buffer.from([0xff, 0xfe]),
    ]);
    writeFileSync(path.join(root, s2.file), bytes);
    const fake = (b: Uint8Array) =>
      Buffer.from(b).equals(bytes) ? s2.id : real(b);
    const before = snapshot(root);
    const r = diffPositions(root, "2026-11-28", [], { sha256: fake });
    expect(r.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", s2.file],
    ]);
    expect(JSON.stringify(r)).not.toContain("SECRETMARK");
    expect(snapshot(root)).toEqual(before);
  });

  it("a positions/ that is a link holds no candidate: REF_NOT_FOUND twice, FILE_MISSING with no argument", async () => {
    const { root, s1, s2 } = bookV1V2();
    renameSync(path.join(root, "positions"), path.join(root, "real"));
    symlinkSync(path.join(root, "real"), path.join(root, "positions"));
    const before = snapshot(root);
    const two = await refsJson(root, s1.id, id16(s2));
    expect(two.code).toBe(2);
    expect(two.body.errors.map((e) => [e.code, e.field])).toEqual([
      ["REF_NOT_FOUND", "a"],
      ["REF_NOT_FOUND", "b"],
    ]);
    const none = await diffJson(root);
    expect(none.code).toBe(2);
    expect(none.body.errors.map((e) => [e.code, e.field])).toEqual([
      ["FILE_MISSING", "positions"],
    ]);
    expect(none.body.data).toEqual({ missing: { positions: s2.id } });
    expect(snapshot(root)).toEqual(before);
  });

  it("a directory in place of V2 is exactly 1 FILE_MODIFIED (not a regular file)", async () => {
    const { root, s1, s2 } = bookV1V2();
    renameSync(path.join(root, s2.file), path.join(root, "v2-bytes.yaml"));
    mkdirSync(path.join(root, s2.file));
    const before = snapshot(root);
    const two = await refsJson(root, s1.id, s2.id);
    expect(two.code).toBe(2);
    expect(two.body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the stored version is not a regular file",
        file: s2.file,
        hint: HINT_MODIFIED,
      },
    ]);
    expect(snapshot(root)).toEqual(before);
  });
});

/** V1 on accounts A and B; V2 drops A, adds C, changes B (as_of, cash, a position). */
function perAccountBook() {
  const root = makeBook();
  const v1: PositionVersion = {
    schema: 1,
    parent: null,
    origin: importOrigin("A"),
    as_of: "2026-11-02",
    accounts: [
      { account: "A", as_of: "2026-11-01" },
      { account: "B", as_of: "2026-11-02" },
    ],
    positions: [
      {
        account: "A",
        instrument: "ETF-A",
        quantity: "1",
        cost_basis: "10",
        currency: "EUR",
      },
      {
        account: "B",
        instrument: "ETF-B",
        quantity: "1",
        cost_basis: "10.00",
        currency: "EUR",
      },
    ],
    cash: [
      { account: "A", currency: "EUR", amount: "5" },
      { account: "B", currency: "USD", amount: "7" },
    ],
  };
  const s1 = storeLedgered(root, v1);
  const v2: PositionVersion = {
    ...v1,
    parent: s1.id,
    origin: importOrigin("C"),
    as_of: "2026-11-04",
    accounts: [
      { account: "B", as_of: "2026-11-03" },
      { account: "C", as_of: "2026-11-04" },
    ],
    positions: [
      // Same figure, other string: changed (string equality, no normalisation).
      {
        account: "B",
        instrument: "ETF-B",
        quantity: "1.0",
        cost_basis: "11.00",
        currency: "USD",
      },
      {
        account: "C",
        instrument: "ETF-C",
        quantity: "2",
        cost_basis: "20",
        currency: "EUR",
      },
    ],
    cash: [
      { account: "B", currency: "USD", amount: "7" },
      { account: "C", currency: "CHF", amount: "9" },
    ],
  };
  const s2 = storeLedgered(root, v2);
  return { root, s1, s2 };
}

describe("the diff: add, remove and change per account", () => {
  it("A removed, C added, B changed; text shows each changed field as from -> to", async () => {
    const { root, s1, s2 } = perAccountBook();
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(0);
    const d = body.data as unknown as DiffData;
    expect(d.from?.id).toBe(s1.id);
    expect(d.to.id).toBe(s2.id);
    expect(d.accounts.added).toEqual([{ account: "C", as_of: "2026-11-04" }]);
    expect(d.accounts.removed).toEqual([{ account: "A", as_of: "2026-11-01" }]);
    expect(d.accounts.changed.map((c) => c.account)).toEqual(["B"]);
    expect(d.positions.added.map((r) => r.account)).toEqual(["C"]);
    expect(d.positions.removed.map((r) => r.account)).toEqual(["A"]);
    expect(d.positions.changed).toHaveLength(1);
    expect(d.cash.added).toEqual([
      { account: "C", currency: "CHF", amount: "9" },
    ]);
    expect(d.cash.removed).toEqual([
      { account: "A", currency: "EUR", amount: "5" },
    ]);
    expect(d.cash.changed).toEqual([]);

    const text = await run(["positions", "diff", "--book", root], io);
    expect(text.code).toBe(0);
    expect(text.stdout).toBe(
      [
        "positions added: account: C, instrument: ETF-C, quantity: 2, cost_basis: 20, currency: EUR\n",
        "positions removed: account: A, instrument: ETF-A, quantity: 1, cost_basis: 10, currency: EUR\n",
        "positions changed: account: B, instrument: ETF-B, quantity: 1 -> 1.0, cost_basis: 10.00 -> 11.00, currency: EUR -> USD\n",
        "cash added: account: C, currency: CHF, amount: 9\n",
        "cash removed: account: A, currency: EUR, amount: 5\n",
        "accounts added: account: C, as_of: 2026-11-04\n",
        "accounts removed: account: A, as_of: 2026-11-01\n",
        "accounts changed: account: B, as_of: 2026-11-02 -> 2026-11-03\n",
      ].join(""),
    );
    expect(snapshot(root)).toEqual(before);
  });

  it("a head whose rows equal its parent's (another origin) is an empty diff: no changes", async () => {
    const root = makeBook();
    const v1: PositionVersion = {
      schema: 1,
      parent: null,
      origin: importOrigin("A"),
      as_of: "2026-11-02",
      accounts: [{ account: "A", as_of: "2026-11-02" }],
      positions: [],
      cash: [{ account: "A", currency: "EUR", amount: "1" }],
    };
    const s1 = storeLedgered(root, v1);
    const s2 = storeLedgered(root, {
      ...v1,
      parent: s1.id,
      origin: {
        kind: "import",
        account: "A",
        file: IMPORT_FILE,
        format: "csv",
        source: "other",
      },
    });
    expect(s2.id).not.toBe(s1.id);
    const before = snapshot(root);
    const { code, body } = await diffJson(root);
    expect(code).toBe(0);
    const d = body.data as unknown as DiffData;
    expect(d.from?.id).toBe(s1.id);
    for (const k of ["positions", "cash", "accounts"] as const) {
      expect(d[k]).toEqual({ added: [], removed: [], changed: [] });
    }
    const text = await run(["positions", "diff", "--book", root], io);
    expect(text.stdout).toBe("no changes\n");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("order and determinism with non-ASCII account ids (NFR-01)", () => {
  const IDS = ["ä", "Z", "a", "B", "É", "z"];

  function nonAsciiBook() {
    const root = makeBook();
    const v: PositionVersion = {
      schema: 1,
      parent: null,
      origin: importOrigin("a"),
      as_of: "2026-11-02",
      accounts: IDS.map((account) => ({ account, as_of: "2026-11-02" })),
      positions: [],
      cash: IDS.map((account) => ({ account, currency: "EUR", amount: "1" })),
    };
    return { root, s1: storeLedgered(root, v) };
  }

  it("every list is in code-unit order, not locale order", async () => {
    const { root } = nonAsciiBook();
    const { code, body } = await diffJson(root);
    expect(code).toBe(0);
    const d = body.data as unknown as DiffData;
    const codeUnit = ["B", "Z", "a", "z", "É", "ä"];
    expect(d.accounts.added.map((r) => r.account)).toEqual(codeUnit);
    expect(d.cash.added.map((r) => r.account)).toEqual(codeUnit);
  });

  it("the built bin gives the same bytes under every TZ, locale and clock, text and JSON", () => {
    const { root, s1 } = nonAsciiBook();
    const before = snapshot(root);
    const text = assertDeterministic(process.execPath, [
      bin,
      "positions",
      "diff",
      "--book",
      root,
    ]);
    const lines = text[0]?.stdout.toString().split("\n") ?? [];
    expect(lines[0]).toBe("cash added: account: B, currency: EUR, amount: 1");
    // JSON carries the envelope as_of (today's date): one fixed clock.
    assertDeterministic(
      process.execPath,
      [bin, "positions", "diff", s1.id, id16(s1), "--book", root, "--json"],
      { env: { CAPDESK_TEST_FAKE_NOW: "2026-06-15T06:00:00.000Z" } },
    );
    expect(snapshot(root)).toEqual(before);
  }, 120_000);
});
