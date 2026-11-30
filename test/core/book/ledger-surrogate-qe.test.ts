// CAP-072 QE (cap-072-qe): parseLedger's unpaired-surrogate refusal on keys,
// nested values and line positions, the write stop, and the parseBook callers
// past config (CAP-015 readHeads, parseVersion, storeScopedVersion). Fixtures
// hold the JSON or YAML backslash escape as source text, never a raw surrogate.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  entryLine,
  makeEntry,
  parseLedger,
} from "../../../src/core/book/ledger.js";
import { readHeads } from "../../../src/core/book/versions.js";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import {
  parseVersion,
  serializeVersion,
} from "../../../src/core/positions/version.js";
import {
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../../helpers/book.js";
import { importOrigin, put, v1 } from "../../helpers/versions.js";

const B = String.fromCharCode(92);
const NOT_ENTRY = (n: number) => new Error(`ledger: line ${n} is not an entry`);
const fields = {
  at: NOW,
  command: "test write",
  profile: "interactive",
  run: null,
  files: [],
};
const ctx: WriteContext = {
  command: "test write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const E1 = makeEntry(undefined, fields);
const E2 = makeEntry(E1, fields);
const E3 = makeEntry(E2, fields);
const L1 = entryLine(E1);
const L2 = entryLine(E2);
const L3 = entryLine(E3);
/** L2 with `"run":null` replaced by `json`: still a valid entry shape. */
const withRun = (json: string) => L2.replace('"run":null', `"run":${json}`);

describe("parseLedger refuses a lone surrogate anywhere in a line", () => {
  it.each([
    ["a key of a nested object", `{"k${B}ud800":1}`],
    ["a string in a nested array", `{"k":["${B}udc00"]}`],
    ["a reversed pair (low then high)", `"${B}ude00${B}ud83d"`],
    [
      "a lone high surrogate at the end of a long string",
      `"${"y".repeat(5000)}${B}udbff"`,
    ],
  ])("refuses %s as not an entry", (_, json) => {
    const bad = withRun(json);
    expect(bad).toContain(`${B}ud`);
    expect(() => parseLedger(L1 + bad)).toThrow(NOT_ENTRY(2));
  });

  it("accepts a valid escaped pair in a nested value", () => {
    const entries = parseLedger(L1 + withRun(`"${B}ud83d${B}ude00"`));
    expect(entries).toHaveLength(2);
    expect(entries[1]?.run).toBe("\u{1f600}");
  });

  it("names the bad middle line, with good lines after it", () => {
    const bad = withRun(`{"k${B}ud800":1}`);
    expect(parseLedger(L1 + L2 + L3)).toHaveLength(3);
    expect(() => parseLedger(L1 + bad + L3)).toThrow(NOT_ENTRY(2));
  });

  it("refuses rather than skips: the message never carries the line's text", () => {
    const bad = withRun(`"secret-${B}ud800"`);
    let thrown: unknown;
    try {
      parseLedger(L1 + bad);
    } catch (e) {
      thrown = e;
    }
    expect((thrown as Error).message).toBe("ledger: line 2 is not an entry");
  });
});

describe("a refused ledger stops every core write (NFR-10)", () => {
  it("writes nothing on applyChanges, leaves no lock, and stays stopped on a retry", () => {
    const root = makeBook();
    const bad = withRun(`{"k":["${B}udc00"]}`);
    // CAP-009 class A: step 2a refuses a ledger tampered before the write, so
    // the tamper lands in the build, after step 2a, where the writer's own
    // ledger read must still throw. `before` is the book with the tamper.
    const file = path.join(root, ".capdesk/ledger.jsonl");
    const clean = readFileSync(file);
    appendFileSync(file, bad);
    const before = snapshot(root);
    const lines = ledger(root).length;
    const rev = git(root, "rev-parse", "HEAD");
    for (let i = 0; i < 2; i++) {
      writeFileSync(file, clean);
      expect(() =>
        applyChanges(root, ctx, () => {
          appendFileSync(file, bad);
          return new Map([["a.yaml", new TextEncoder().encode("1\n")]]);
        }),
      ).toThrow(/^ledger: line \d+ is not an entry$/);
      expect(snapshot(root)).toEqual(before);
    }
    expect(Object.keys(before.files)).not.toContain(".capdesk/lock");
    expect(ledger(root)).toHaveLength(lines);
    expect(git(root, "rev-parse", "HEAD")).toBe(rev);
  });
});

describe("parseBook callers past config map the refusal to FILE_MODIFIED", () => {
  it("readHeads: a lone-surrogate key in state.yaml gives one FILE_MODIFIED, no field, no file text", () => {
    const root = tempDir();
    put(
      root,
      ".capdesk/state.yaml",
      `"policy": null\n"positions": null\n? "kk${B}uD83D"\n: 1\n`,
    );
    const r = readHeads(root);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toHaveLength(1);
    const [e] = r.errors;
    expect(e.code).toBe("FILE_MODIFIED");
    expect(e.file).toBe(".capdesk/state.yaml");
    expect(e.message).toBe("the heads file is not valid YAML");
    expect(Object.hasOwn(e, "field")).toBe(false);
    for (const s of Object.values(e) as string[]) {
      expect(s.isWellFormed()).toBe(true);
      expect(s).not.toContain("kk");
    }
  });

  it("parseVersion: a lone-surrogate account escape gives the fixed FILE_MODIFIED", () => {
    const good = new TextDecoder().decode(serializeVersion(v1()).bytes);
    const ok = parseVersion(new TextEncoder().encode(good), "positions/x.yaml");
    expect(ok.ok).toBe(true);
    expect(good).toContain('"account": "A"');
    const bad = good.replaceAll('"account": "A"', `"account": "A${B}uD800"`);
    const r = parseVersion(new TextEncoder().encode(bad), "positions/x.yaml");
    expect(r).toEqual({
      ok: false,
      error: {
        code: "FILE_MODIFIED",
        message: "the stored version is not a valid position version",
        file: "positions/x.yaml",
        hint: expect.any(String) as string,
      },
    });
    // Control: the same edit without the escape still reads.
    const control = good.replaceAll('"account": "A"', '"account": "AX"');
    expect(
      parseVersion(new TextEncoder().encode(control), "positions/x.yaml").ok,
    ).toBe(true);
  });

  it("storeScopedVersion: a code-built lone-surrogate account throws the fixed TypeError and writes nothing", () => {
    const root = makeBook();
    const lone = `acct-${String.fromCharCode(0xd800)}`;
    const before = snapshot(root);
    let thrown: unknown;
    try {
      storeScopedVersion(root, ctx, {
        account: lone,
        asOf: "2026-11-01",
        positions: [],
        cash: [{ account: lone, currency: "EUR", amount: "1" }],
        origin: importOrigin(lone),
      });
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(TypeError);
    expect((thrown as Error).message).toBe(
      "storeScopedVersion: the built version does not fit position version schema 1",
    );
    expect(snapshot(root)).toEqual(before);
    expect(
      readFileSync(path.join(root, ".capdesk/state.yaml"), "utf8"),
    ).not.toContain(`${B}ud800`);
  });
});

describe("fixture guard", () => {
  it("holds no raw lone surrogate in the ledger fixtures", () => {
    for (const s of [L1, L2, L3, withRun(`"${B}ude00${B}ud83d"`)]) {
      expect(s.isWellFormed()).toBe(true);
    }
  });
});
