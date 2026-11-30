// CAP-008 T2 (ADR-0004 gf-arch24 item 3, rules a to f; ADR-0001 gf-arch37):
// checkChain on ledger bytes built in memory with ledger.ts and approval.ts.
// Lines with an unpaired surrogate escape are typed as ASCII JSON text, and
// their link hash is computed over that ASCII text, never through sha256 of a
// lone-surrogate string.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildApproval } from "../../../src/core/book/approval.js";
import { checkChain, replay } from "../../../src/core/book/chain.js";
import {
  entryLine,
  GENESIS_PREV,
  makeEntry,
  type LedgerEntry,
  type LedgerFile,
} from "../../../src/core/book/ledger.js";
import { canonicalJson } from "../../../src/core/model/canonical.js";

const BS = String.fromCharCode(92);
const LONE = `${BS}ud800`; // the 6-character JSON escape of U+D800
const H = "a".repeat(64);
const enc = (s: string) => new TextEncoder().encode(s);
const hex = (s: string) => createHash("sha256").update(s).digest("hex");

function file(p: string): LedgerFile {
  return { op: "write", path: p, sha256: H };
}

function entry(
  last: LedgerEntry | undefined,
  files: LedgerFile[],
  extra: Partial<Pick<LedgerEntry, "approval" | "command">> = {},
): LedgerEntry {
  return makeEntry(last, {
    at: "2026-11-28T12:00:00.000Z",
    command: extra.command ?? "test",
    profile: "interactive",
    run: null,
    files,
    ...(extra.approval === undefined ? {} : { approval: extra.approval }),
  });
}

/** Three good entries: init-like, a.txt, b.txt. */
function three(): LedgerEntry[] {
  const e1 = entry(undefined, [file(".capdesk/config.yaml"), file("x.yaml")]);
  const e2 = entry(e1, [file("a.txt")]);
  const e3 = entry(e2, [file("b.txt")]);
  return [e1, e2, e3];
}

const text = (entries: LedgerEntry[]) => entries.map(entryLine).join("");

/** The entry with its hash recomputed from canonical JSON of the rest. */
function rehash(e: Record<string, unknown>): Record<string, unknown> {
  const { hash: _drop, ...body } = e;
  void _drop;
  return { ...body, hash: hex(canonicalJson(body)) };
}

/** Line 3 replaced by `line` (no LF), over the first two good entries. */
function withLine3(line: string): Uint8Array {
  const [e1, e2] = three();
  return enc(`${text([e1 as LedgerEntry, e2 as LedgerEntry])}${line}\n`);
}

/** The ASCII canonical JSON of entry 3's body with one raw JSON text spliced in. */
function asciiLine3(build: (prev: string) => string): string {
  const [, e2] = three();
  const body = build((e2 as LedgerEntry).hash);
  // body is canonical ASCII JSON without the hash; splice the hash key in order.
  const hash = hex(body);
  const at = body.indexOf(',"prev":');
  return `${body.slice(0, at)},"hash":"${hash}"${body.slice(at)}`;
}

describe("checkChain rules a to e (CAP-008 T2)", () => {
  it("accepts a good 3-line ledger and replays its paths", () => {
    const result = checkChain(enc(text(three())), null);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.entries).toHaveLength(3);
    expect([...replay(result.entries).keys()].sort()).toEqual([
      ".capdesk/config.yaml",
      "a.txt",
      "b.txt",
      "x.yaml",
    ]);
  });

  it("fails a 0-byte ledger at line 1 (rule a)", () => {
    expect(checkChain(new Uint8Array(0), null)).toEqual({ ok: false, line: 1 });
  });

  it("fails line 1 with seq 2 or with another prev (rules a and d)", () => {
    const [e1] = three();
    for (const change of [{ seq: 2 }, { prev: "b".repeat(64) }]) {
      const bad = rehash({ ...(e1 as LedgerEntry), ...change });
      expect(checkChain(enc(`${canonicalJson(bad)}\n`), null)).toEqual({
        ok: false,
        line: 1,
      });
    }
  });

  it("fails at line k when one character in line k changed, k = 1, 2, 3", () => {
    const lines = text(three()).split("\n");
    for (const k of [1, 2, 3]) {
      const copy = [...lines];
      copy[k - 1] = (copy[k - 1] as string).replace('"test"', '"tesu"');
      expect(checkChain(enc(copy.join("\n")), null)).toEqual({
        ok: false,
        line: k,
      });
    }
  });

  it("fails at line 3 when the last hex digit of line 3's hash changed", () => {
    const [e1, e2, e3] = three() as [LedgerEntry, LedgerEntry, LedgerEntry];
    const last = e3.hash.at(-1) === "0" ? "1" : "0";
    const bad = { ...e3, hash: `${e3.hash.slice(0, -1)}${last}` };
    expect(checkChain(enc(text([e1, e2, bad])), null)).toEqual({
      ok: false,
      line: 3,
    });
  });

  it("fails a torn line 3, a blank line before line 2, and invalid UTF-8 in line 2", () => {
    const full = text(three());
    expect(checkChain(enc(full.slice(0, -20)), null)).toEqual({
      ok: false,
      line: 3,
    });
    const lines = full.split("\n");
    expect(
      checkChain(enc([lines[0], "", ...lines.slice(1)].join("\n")), null),
    ).toEqual({ ok: false, line: 2 });
    const bytes = enc(full);
    const at = bytes.indexOf(0x0a) + 5;
    const broken = new Uint8Array(bytes);
    broken[at] = 0xff;
    expect(checkChain(broken, null)).toEqual({ ok: false, line: 2 });
  });

  it("fails an added key, reordered keys and a space after a colon, each with the hash recomputed (rule c)", () => {
    const [, , e3] = three();
    const added = canonicalJson(rehash({ ...(e3 as LedgerEntry), x: 1 }));
    const canonical = canonicalJson(e3);
    const parsed = JSON.parse(canonical) as Record<string, unknown>;
    const reordered = JSON.stringify(
      Object.fromEntries(Object.entries(parsed).reverse()),
    );
    const spaced = canonical.replace('"command":', '"command": ');
    for (const line of [added, reordered, spaced]) {
      expect(checkChain(withLine3(line), null)).toEqual({ ok: false, line: 3 });
    }
  });

  it("fails forged paths with the hash recomputed (rule e)", () => {
    const [, e2] = three();
    for (const p of [
      "../outside.txt",
      "/etc/passwd",
      ".GIT/config",
      "a/./b.txt",
      ".capdesk/lock.break",
    ]) {
      const forged = entry(e2, [file(p)]);
      expect(checkChain(withLine3(canonicalJson(forged)), null)).toEqual({
        ok: false,
        line: 3,
      });
    }
  });

  it("fails lines holding an unpaired surrogate escape in a path, the command and a key, without throwing (gf-arch37)", () => {
    const lines = [
      asciiLine3(
        (prev) =>
          `{"at":"t","command":"test","files":[{"op":"write","path":"a${LONE}","sha256":"${H}"}],"prev":"${prev}","profile":"interactive","run":null,"seq":3}`,
      ),
      asciiLine3(
        (prev) =>
          `{"at":"t","command":"t${LONE}","files":[{"op":"write","path":"b.txt","sha256":"${H}"}],"prev":"${prev}","profile":"interactive","run":null,"seq":3}`,
      ),
      asciiLine3(
        (prev) =>
          `{"at":"t","command":"test","files":[{"op":"write","path":"b.txt","sha256":"${H}"}],"prev":"${prev}","profile":"interactive","run":null,"seq":3,"z${LONE}":1}`,
      ),
    ];
    for (const line of lines) {
      expect(checkChain(withLine3(line), null)).toEqual({ ok: false, line: 3 });
    }
  });

  it("accepts the ASCII splice helper on a well-formed line (the gf-arch37 control)", () => {
    const line = asciiLine3(
      (prev) =>
        `{"at":"t","command":"test","files":[{"op":"write","path":"b.txt","sha256":"${H}"}],"prev":"${prev}","profile":"interactive","run":null,"seq":3}`,
    );
    expect(checkChain(withLine3(line), null).ok).toBe(true);
  });

  it("accepts an approval from buildApproval holding an astral emoji", () => {
    const [e1, e2] = three();
    const approval = buildApproval(
      `yes ${String.fromCodePoint(0x1f600)}`,
      [
        { kind: "positions", id: "b" },
        { kind: "instruments", id: "a" },
      ],
      "chat",
    );
    const e3 = entry(e2, [file("b.txt")], { approval });
    expect(
      checkChain(enc(text([e1 as LedgerEntry, e2 as LedgerEntry, e3])), null)
        .ok,
    ).toBe(true);
  });

  it("fails a misshapen approval with the hash recomputed (ADR-0012 shape)", () => {
    const [, e2] = three();
    const good = buildApproval("yes", [{ kind: "positions", id: "a" }], "chat");
    const e3 = entry(e2, [file("b.txt")], { approval: good });
    const variants: unknown[] = [
      { ...good, mode: "terminal" },
      { ...good, items: [{ kind: "other", id: "a" }] },
      {
        ...good,
        items: [
          { kind: "positions", id: "a" },
          { kind: "instruments", id: "a" },
        ],
      },
      { ...good, extra: "x" },
      { ...good, items: [{ kind: "positions", id: "a", x: 1 }] },
      { ...good, instruction: 1 },
    ];
    for (const approval of variants) {
      const line = canonicalJson(rehash({ ...e3, approval }));
      expect(checkChain(withLine3(line), null)).toEqual({ ok: false, line: 3 });
    }
    const lone = asciiLine3(
      (prev) =>
        `{"approval":{"instruction":"y${LONE}","items":[],"mode":"chat"},"at":"t","command":"test","files":[{"op":"write","path":"b.txt","sha256":"${H}"}],"prev":"${prev}","profile":"interactive","run":null,"seq":3}`,
    );
    expect(checkChain(withLine3(lone), null)).toEqual({ ok: false, line: 3 });
  });

  it("fails files that are empty, unsorted, duplicated or with an extra item key", () => {
    const [, e2] = three();
    const base = entry(e2, [file("b.txt")]);
    const variants: unknown[] = [
      [],
      [file("c.txt"), file("b.txt")],
      [file("b.txt"), file("b.txt")],
      [{ ...file("b.txt"), x: 1 }],
      [{ op: "write", path: "b.txt", sha256: null }],
      [{ op: "delete", path: "b.txt", sha256: H }],
      [{ op: "write", path: "b.txt", sha256: "A".repeat(64) }],
    ];
    for (const files of variants) {
      const line = canonicalJson(rehash({ ...base, files }));
      expect(checkChain(withLine3(line), null)).toEqual({ ok: false, line: 3 });
    }
  });

  it("fails wrong types for seq, run, at and a non-object line", () => {
    const [, e2] = three();
    const base = entry(e2, [file("b.txt")]);
    for (const change of [{ run: 1 }, { at: null }, { profile: 3 }]) {
      const line = canonicalJson(rehash({ ...base, ...change }));
      expect(checkChain(withLine3(line), null)).toEqual({ ok: false, line: 3 });
    }
    for (const line of ["[]", "null", '"x"', "{"]) {
      expect(checkChain(withLine3(line), null)).toEqual({ ok: false, line: 3 });
    }
  });

  it("accepts a delete item and replays it as a delete state", () => {
    const [e1, e2] = three();
    const e3 = entry(e2, [{ op: "delete", path: "a.txt", sha256: null }]);
    const result = checkChain(
      enc(text([e1 as LedgerEntry, e2 as LedgerEntry, e3])),
      null,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(replay(result.entries).get("a.txt")).toEqual({
      op: "delete",
      sha256: null,
    });
  });
});

describe("checkChain rule f, the HEAD prefix (CAP-008 T2)", () => {
  const lines = () =>
    text(three())
      .split("\n")
      .slice(0, 3)
      .map((l) => `${l}\n`);

  it("HEAD 3 lines and disk 2 gives line 3", () => {
    const l = lines();
    expect(checkChain(enc(l.slice(0, 2).join("")), enc(l.join("")))).toEqual({
      ok: false,
      line: 3,
    });
  });

  it("HEAD 2 lines and disk 3 is ok", () => {
    const l = lines();
    expect(checkChain(enc(l.join("")), enc(l.slice(0, 2).join(""))).ok).toBe(
      true,
    );
  });

  it("HEAD line 2 differing gives line 2", () => {
    const l = lines();
    const head = [l[0], (l[1] as string).replace('"test"', '"tesu"'), l[2]];
    expect(checkChain(enc(l.join("")), enc(head.join("")))).toEqual({
      ok: false,
      line: 2,
    });
  });

  it("headBytes null is ok, and an empty HEAD ledger is ok", () => {
    const l = lines();
    expect(checkChain(enc(l.join("")), null).ok).toBe(true);
    expect(checkChain(enc(l.join("")), new Uint8Array(0)).ok).toBe(true);
  });

  it("gives the smaller of the disk rule and the HEAD rule", () => {
    const l = lines();
    const disk = [l[0], l[1], (l[2] as string).replace('"test"', '"tesu"')];
    const head = [l[0], (l[1] as string).replace('"test"', '"tesu"'), l[2]];
    expect(checkChain(enc(disk.join("")), enc(head.join("")))).toEqual({
      ok: false,
      line: 2,
    });
  });

  it("uses GENESIS_PREV for line 1", () => {
    expect(three()[0]?.prev).toBe(GENESIS_PREV);
  });
});

// ADR-0002 and ADR-0004 gf-arch54 (Architect note e1ded031, tests c to e): rule
// c through the escape pass. The good line is entryLine's, the member escaped;
// the bad line holds the member raw, and its hash is still that of the
// canonical body, so only rule c fails. These go red if the pass drops a range
// or the u flag. Members are built from their code point (CAP-055).
describe("rule c through the escape pass (gf-arch54)", () => {
  const cases: [
    string,
    number,
    string,
    (raw: string) => Partial<Pick<LedgerEntry, "approval" | "command">>,
  ][] = [
    [
      "(c) U+00AD in command",
      0xad,
      `${BS}u00ad`,
      (raw) => ({ command: `test${raw}write` }),
    ],
    [
      "(d) U+E0001 in command",
      0xe0001,
      `${BS}udb40${BS}udc01`,
      (raw) => ({ command: `test${raw}write` }),
    ],
    [
      "(e) U+2028 in an approval instruction",
      0x2028,
      `${BS}u2028`,
      (raw) => ({
        approval: buildApproval(
          `yes${raw}go`,
          [{ kind: "positions", id: "a" }],
          "chat",
        ),
      }),
    ],
  ];
  for (const [label, cp, escaped, extra] of cases) {
    it(`${label}: escaped gives no finding; raw gives CHAIN_BROKEN at line 3 only`, () => {
      const raw = String.fromCodePoint(cp);
      const [e1, e2] = three();
      const e3 = entry(e2, [file("b.txt")], extra(raw));
      const good = entryLine(e3).slice(0, -1);
      expect(good).toContain(escaped);
      expect(good).not.toContain(raw);
      const ok = checkChain(withLine3(good), null);
      expect(ok.ok).toBe(true);
      expect(text([e1 as LedgerEntry, e2 as LedgerEntry, e3])).toBe(
        `${text([e1 as LedgerEntry, e2 as LedgerEntry])}${good}\n`,
      );
      const bad = good.replace(escaped, raw);
      expect(bad).not.toBe(good);
      // The same value, so rule d (the hash of the canonical body) still holds.
      expect(JSON.parse(bad)).toEqual(JSON.parse(good));
      expect(checkChain(withLine3(bad), null)).toEqual({ ok: false, line: 3 });
      // A fourth good line after it does not move the finding.
      const e4 = entry(e3, [file("c.txt")]);
      expect(
        checkChain(
          enc(`${text([e1, e2] as LedgerEntry[])}${bad}\n${entryLine(e4)}`),
          null,
        ),
      ).toEqual({ ok: false, line: 3 });
    });
  }
});
