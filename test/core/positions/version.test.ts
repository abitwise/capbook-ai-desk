// CAP-015 T3: position version schema 1, serialisation and the pure scoped build
// (ADR-0006, ADR-0014, ADR-0018 origin; ADR-0006 gf-arch25 account ids).
// Criteria 1, 5 and 6 in pure form; criterion 7 at the serialiser.
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  buildScoped,
  parseVersion,
  serializeVersion,
  type PositionRow,
  type PositionVersion,
  type ScopedChange,
} from "../../../src/core/positions/version.js";
import { parseBook, stringifyBook } from "../../../src/core/model/yaml.js";
import { IMPORT_FILE, importOrigin, v1 } from "../../helpers/versions.js";

const V1_ID = `sha256:${"9".repeat(64)}`;
const enc = (s: string) => new TextEncoder().encode(s);
const text = (b: Uint8Array) => new TextDecoder().decode(b);

function changeA(over: Partial<ScopedChange> = {}): ScopedChange {
  return {
    account: "A",
    asOf: "2026-11-03",
    positions: [
      {
        account: "A",
        instrument: "ETF-WORLD",
        quantity: "13",
        cost_basis: "1300.00",
        currency: "EUR",
      },
    ],
    cash: [{ account: "A", currency: "EUR", amount: "1.00" }],
    origin: importOrigin("A"),
    ...over,
  };
}

/** A's current rows in V1, as a change with the given as-of. */
function sameAsA(asOf: string, quantity = "12.5"): ScopedChange {
  return changeA({
    asOf,
    positions: [
      {
        account: "A",
        instrument: "ETF-WORLD",
        quantity,
        cost_basis: "1234.56",
        currency: "EUR",
      },
    ],
    cash: [{ account: "A", currency: "EUR", amount: "500.00" }],
  });
}

describe("serializeVersion", () => {
  it("writes the schema key order, quotes every string and ends with one newline", () => {
    const { bytes, id } = serializeVersion(v1());
    expect(text(bytes)).toBe(
      [
        '"schema": 1',
        '"parent": null',
        '"origin":',
        '  "kind": "import"',
        '  "account": "B"',
        `  "file": "${IMPORT_FILE}"`,
        '  "format": "csv"',
        '  "source": "generic"',
        '"as_of": "2026-11-02"',
        '"accounts":',
        '  - "account": "A"',
        '    "as_of": "2026-11-01"',
        '  - "account": "B"',
        '    "as_of": "2026-11-02"',
        '"positions":',
        '  - "account": "A"',
        '    "instrument": "ETF-WORLD"',
        '    "quantity": "12.5"',
        '    "cost_basis": "1234.56"',
        '    "currency": "EUR"',
        '  - "account": "B"',
        '    "instrument": "BOND-EU"',
        '    "quantity": "3"',
        '    "cost_basis": "300.00"',
        '    "currency": "EUR"',
        '"cash":',
        '  - "account": "A"',
        '    "currency": "EUR"',
        '    "amount": "500.00"',
        '  - "account": "B"',
        '    "currency": "USD"',
        '    "amount": "10"',
        "",
      ].join("\n"),
    );
    expect(id).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it("writes a manual origin in its key order, ignoring the caller's key order", () => {
    const v = v1();
    v.origin = {
      format: "trades",
      file: IMPORT_FILE,
      accounts: ["A", "B"],
      kind: "manual",
    };
    const out = text(serializeVersion(v).bytes);
    expect(out).toContain(
      `"origin":\n  "kind": "manual"\n  "accounts":\n    - "A"\n    - "B"\n  "file": "${IMPORT_FILE}"\n  "format": "trades"\n`,
    );
  });

  it("property: any input order of rows and accounts gives the same bytes (NFR-01)", () => {
    const base = v1();
    const accounts = ["A", "B", "a", "Z9"];
    base.accounts = accounts.map((account) => ({
      account,
      as_of: "2026-11-01",
    }));
    base.positions = accounts.flatMap((account) =>
      ["ETF-1", "ETF-2", "B.X"].map((instrument) => ({
        account,
        instrument,
        quantity: "1",
        cost_basis: "2",
        currency: "EUR",
      })),
    );
    base.cash = accounts.flatMap((account) =>
      ["EUR", "USD"].map((currency) => ({ account, currency, amount: "3" })),
    );
    const expected = serializeVersion(base).bytes;
    fc.assert(
      fc.property(
        fc.shuffledSubarray(base.positions, {
          minLength: base.positions.length,
        }),
        fc.shuffledSubarray(base.cash, { minLength: base.cash.length }),
        fc.shuffledSubarray(base.accounts, { minLength: base.accounts.length }),
        (positions, cash, accs) => {
          const got = serializeVersion({
            ...base,
            positions,
            cash,
            accounts: accs,
          });
          expect(got.bytes).toEqual(expected);
        },
      ),
    );
  });

  it("c7: account ids NO and U+202E/U+200B/U+0085 round-trip, none raw, NO double-quoted (golden)", () => {
    const odd = `X${String.fromCodePoint(0x202e, 0x200b, 0x85)}Y`;
    const v: PositionVersion = {
      schema: 1,
      parent: null,
      origin: importOrigin("NO"),
      as_of: "2026-11-01",
      accounts: [
        { account: "NO", as_of: "2026-11-01" },
        { account: odd, as_of: "2026-11-01" },
      ],
      positions: [
        {
          account: odd,
          instrument: "ETF-WORLD",
          quantity: "1",
          cost_basis: "1",
          currency: "EUR",
        },
      ],
      cash: [{ account: "NO", currency: "NOK", amount: "5" }],
    };
    const { bytes } = serializeVersion(v);
    const out = text(bytes);
    for (const cp of [0x202e, 0x200b, 0x85])
      expect(out.includes(String.fromCodePoint(cp))).toBe(false);
    expect(out).toContain('"account": "NO"');
    expect(out).not.toMatch(/"account": NO\b/);
    const parsed = parseBook(out);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const back = parsed.value as PositionVersion;
    expect(back.accounts.map((a) => a.account)).toEqual(["NO", odd]);
    expect(back.positions[0]?.account).toBe(odd);
    expect(back.origin).toMatchObject({ account: "NO" });
    const golden = readFileSync(
      new URL("../../fixtures/positions/version-escape.yaml", import.meta.url),
    );
    expect(Buffer.from(bytes).equals(golden)).toBe(true);
    expect(parseVersion(bytes, "positions/x.yaml")).toEqual({
      ok: true,
      version: back,
    });
  });

  it("writes a lone surrogate in an account id as an ASCII YAML escape, and the read refuses it (CAP-072, ADR-0001 gf-arch37)", () => {
    const lone = String.fromCharCode(0xd800);
    const v = v1();
    v.accounts[0] = { account: lone, as_of: "2026-11-01" };
    v.positions = v.positions.filter((p) => p.account !== "A");
    v.cash = v.cash.filter((c) => c.account !== "A");
    const { bytes, id } = serializeVersion(v);
    const out = text(bytes);
    expect(out).toContain(`"account": "${String.fromCharCode(92)}ud800"`);
    expect(out).toMatch(/^[\x20-\x7e\n]*$/);
    expect(id).toMatch(/^sha256:[0-9a-f]{64}$/);
    const back = parseVersion(bytes, "positions/x.yaml");
    expect(back.ok).toBe(false);
    if (back.ok) return;
    expect(back.error.code).toBe("FILE_MODIFIED");
    expect(back.error.file).toBe("positions/x.yaml");
    expect(Object.hasOwn(back.error, "field")).toBe(false);
  });
});

describe("parseVersion", () => {
  const FILE = "positions/0001-0000000000000000.yaml";

  it("parses serialised bytes back to the same version", () => {
    const v = v1();
    expect(parseVersion(serializeVersion(v).bytes, FILE)).toEqual({
      ok: true,
      version: v,
    });
  });

  const bad = (mutate: (v: Record<string, unknown>) => void) => {
    const v = structuredClone(v1()) as unknown as Record<string, unknown>;
    mutate(v);
    return stringifyBook(v);
  };

  it.each([
    ["not UTF-8", Buffer.from([0xff, 0x0a])],
    ["not YAML", enc("schema: [\n")],
    ["a list", enc("- 1\n")],
    ["schema 2", enc(bad((v) => (v.schema = 2)))],
    ["an unknown top key", enc(bad((v) => (v.extra = 1)))],
    ["a missing key", enc(bad((v) => delete v.cash))],
    ["a bad parent", enc(bad((v) => (v.parent = "abc")))],
    ["a bad as_of", enc(bad((v) => (v.as_of = "2026-13-01")))],
    [
      "a number quantity",
      enc(
        bad((v) => {
          (v.positions as Record<string, unknown>[])[0]!.quantity = 12.5;
        }),
      ),
    ],
    [
      "a decimal comma",
      enc(
        bad((v) => {
          (v.positions as Record<string, unknown>[])[0]!.quantity = "12,5";
        }),
      ),
    ],
    [
      "a lower-case currency",
      enc(
        bad((v) => {
          (v.cash as Record<string, unknown>[])[0]!.currency = "eur";
        }),
      ),
    ],
    [
      "an empty account",
      enc(
        bad((v) => {
          (v.accounts as Record<string, unknown>[])[0]!.account = "";
        }),
      ),
    ],
    [
      "an unknown row key",
      enc(
        bad((v) => {
          (v.cash as Record<string, unknown>[])[0]!.note = "x";
        }),
      ),
    ],
    ["an unknown origin kind", enc(bad((v) => (v.origin = { kind: "init" })))],
    [
      "a duplicate account entry",
      enc(
        bad((v) => {
          (v.accounts as unknown[]).push({ account: "A", as_of: "2026-11-01" });
        }),
      ),
    ],
    [
      "a duplicate position key",
      enc(
        bad((v) => {
          const rows = v.positions as Record<string, unknown>[];
          rows.push({ ...rows[0]!, quantity: "1" });
        }),
      ),
    ],
    [
      "a duplicate cash key",
      enc(
        bad((v) => {
          const rows = v.cash as Record<string, unknown>[];
          rows.push({ ...rows[0]!, amount: "1" });
        }),
      ),
    ],
    [
      "a row for an account with no accounts entry",
      enc(
        bad((v) => {
          (v.cash as unknown[]).push({
            account: "C",
            currency: "EUR",
            amount: "1",
          });
        }),
      ),
    ],
  ])(
    "R1: an intact file holding %s gives one FILE_MODIFIED naming it",
    (_, bytes) => {
      const r = parseVersion(bytes, FILE);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.error.code).toBe("FILE_MODIFIED");
      expect(r.error.file).toBe(FILE);
      expect(Object.hasOwn(r.error, "field")).toBe(false);
      expect(r.error.message).toMatch(/^[\x20-\x7e]+$/);
    },
  );
});

describe("buildScoped", () => {
  it("c1 pure: B's rows and accounts entry carry forward; parent is the head id", () => {
    const head = v1();
    const r = buildScoped(head, V1_ID, changeA());
    expect(r.kind).toBe("version");
    if (r.kind !== "version") return;
    const v = r.version;
    expect(v.parent).toBe(V1_ID);
    expect(v.as_of).toBe("2026-11-03");
    expect(v.origin).toEqual(importOrigin("A"));
    const isB = (x: { account: string }) => x.account === "B";
    expect(v.positions.filter(isB)).toEqual(head.positions.filter(isB));
    expect(v.cash.filter(isB)).toEqual(head.cash.filter(isB));
    expect(v.accounts.filter(isB)).toEqual(head.accounts.filter(isB));
    expect(v.accounts.find((a) => a.account === "A")).toEqual({
      account: "A",
      as_of: "2026-11-03",
    });
    expect(v.positions.filter((x) => x.account === "A")).toEqual(
      changeA().positions,
    );
    // B's serialised lines appear byte for byte in both files.
    const oldText = text(serializeVersion(head).bytes);
    const newText = text(serializeVersion(v).bytes);
    const bLines = [
      '  - "account": "B"\n    "as_of": "2026-11-02"\n',
      '  - "account": "B"\n    "instrument": "BOND-EU"\n    "quantity": "3"\n    "cost_basis": "300.00"\n    "currency": "EUR"\n',
      '  - "account": "B"\n    "currency": "USD"\n    "amount": "10"\n',
    ];
    for (const line of bLines) {
      expect(oldText).toContain(line);
      expect(newText).toContain(line);
    }
    // The head is not mutated.
    expect(head).toEqual(v1());
  });

  it("a change for a new account adds it and carries every other account", () => {
    const r = buildScoped(
      v1(),
      V1_ID,
      changeA({
        account: "C",
        positions: [],
        cash: [{ account: "C", currency: "EUR", amount: "1" }],
        origin: importOrigin("C"),
      }),
    );
    expect(r.kind).toBe("version");
    if (r.kind !== "version") return;
    expect(r.version.accounts.map((a) => a.account)).toEqual(["A", "B", "C"]);
    expect(r.version.positions).toEqual(v1().positions);
  });

  it("an empty change removes the account's rows but keeps its accounts entry", () => {
    const r = buildScoped(v1(), V1_ID, changeA({ positions: [], cash: [] }));
    expect(r.kind).toBe("version");
    if (r.kind !== "version") return;
    expect(r.version.positions.map((p) => p.account)).toEqual(["B"]);
    expect(r.version.accounts).toHaveLength(2);
  });

  it("the first version (no head) has parent null and one accounts entry", () => {
    const r = buildScoped(null, null, changeA());
    expect(r.kind).toBe("version");
    if (r.kind !== "version") return;
    expect(r.version).toEqual({
      schema: 1,
      parent: null,
      origin: importOrigin("A"),
      as_of: "2026-11-03",
      accounts: [{ account: "A", as_of: "2026-11-03" }],
      positions: changeA().positions,
      cash: changeA().cash,
    });
  });

  it("c5: the same rows with the same as-of give unchanged, in any row order", () => {
    expect(buildScoped(v1(), V1_ID, sameAsA("2026-11-01"))).toEqual({
      kind: "unchanged",
    });
    const two = v1();
    const extra: PositionRow = {
      account: "A",
      instrument: "AAA",
      quantity: "1",
      cost_basis: "1",
      currency: "EUR",
    };
    two.positions.push(extra);
    const change = sameAsA("2026-11-01");
    change.positions = [extra, ...change.positions];
    expect(buildScoped(two, V1_ID, change)).toEqual({ kind: "unchanged" });
  });

  it('c5: a quantity "12.50" against the head\'s "12.5" builds a new version', () => {
    const r = buildScoped(v1(), V1_ID, sameAsA("2026-11-01", "12.50"));
    expect(r.kind).toBe("version");
  });

  it("c5: a cash row added or removed is a change", () => {
    const more = sameAsA("2026-11-01");
    more.cash = [...more.cash, { account: "A", currency: "USD", amount: "0" }];
    expect(buildScoped(v1(), V1_ID, more).kind).toBe("version");
    const less = sameAsA("2026-11-01");
    less.cash = [];
    expect(buildScoped(v1(), V1_ID, less).kind).toBe("version");
  });

  it("the same rows with a later as-of give a new version (ADR-0014)", () => {
    const r = buildScoped(v1(), V1_ID, sameAsA("2026-11-02"));
    expect(r.kind).toBe("version");
    if (r.kind !== "version") return;
    expect(r.version.accounts[0]).toEqual({
      account: "A",
      as_of: "2026-11-02",
    });
  });

  it("c6 pure: an as-of earlier than A's head as-of gives AS_OF_BEFORE_HEAD", () => {
    const r = buildScoped(v1(), V1_ID, sameAsA("2026-10-31", "99"));
    expect(r).toEqual({
      kind: "refused",
      error: {
        code: "AS_OF_BEFORE_HEAD",
        message: "the as-of is earlier than the account's current as-of",
        field: "as-of",
        hint: "pass an as-of on or after the account's current as-of",
      },
    });
  });

  it("an as-of earlier than another account's as-of is accepted", () => {
    // B's as_of is 2026-11-02; A's is 2026-11-01.
    expect(buildScoped(v1(), V1_ID, changeA({ asOf: "2026-11-01" })).kind).toBe(
      "version",
    );
  });

  it("throws on a row for another account, or a head without its id", () => {
    const wrong = changeA();
    wrong.cash = [{ account: "B", currency: "EUR", amount: "1" }];
    expect(() => buildScoped(v1(), V1_ID, wrong)).toThrow(TypeError);
    expect(() => buildScoped(v1(), null, changeA())).toThrow(TypeError);
    expect(() => buildScoped(null, V1_ID, changeA())).toThrow(TypeError);
  });
});
