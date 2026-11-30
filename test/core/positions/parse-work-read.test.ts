// CAP-094 criteria 3 and 6: a hand-placed canonical cash-only position version
// of about 16 MiB is over the P4 parse-work budget (about 1546.8 units of 1408),
// so its read refuses it with one FILE_MODIFIED before yaml parses it (ADR-0001
// "YAML pass order" step 1, "YAML parse work (P4)"; ADR-0026 gf-arch25 R1). The
// fixture is built at test time in a child (heap 4096 MiB, kill timer), so the
// worker never builds a 16 MiB document. yaml's Parser.prototype.parse, the one
// yaml entry that receives the text (parseBook's first-error parse and yaml's
// own parseDocument both call it; parseWork uses the Lexer only; CAP-103 A-2),
// is wrapped in a call counter (the timing-free proof of "before parsing"); the
// wrapper also refuses to parse any text over 1 MiB, so this file never parses
// the 16 MiB version in the worker, even on a base without the count. Messages
// are pinned as literals, never the src constants. Wall time is never asserted.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { Parser } from "yaml";
import { readVersion } from "../../../src/core/book/versions.js";
import type { WriteContext } from "../../../src/core/book/writer.js";
import {
  PARSE_WORK_MAX,
  parseBook,
  parseWork,
} from "../../../src/core/model/yaml.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import { parseVersion } from "../../../src/core/positions/version.js";
import { git, HOST, makeBook, NOW, snapshot } from "../../helpers/book.js";
import { storeLedgered, V1 } from "../../helpers/positions-book.js";
import { importOrigin } from "../../helpers/versions.js";

const spy = { calls: 0, large: 0, marked: 0 };

// The original, captured before the spy replaces it; called with .apply(this).
// eslint-disable-next-line @typescript-eslint/unbound-method
const parse = Parser.prototype.parse;
vi.spyOn(Parser.prototype, "parse").mockImplementation(function (
  this: Parser,
  ...a: Parameters<Parser["parse"]>
) {
  spy.calls++;
  const [text] = a;
  if (text.includes("ZZMARK")) spy.marked++;
  if (text.length > 1 << 20) {
    spy.large++;
    throw new Error(
      `parse-work-read: yaml's Parser reached on a text of ${String(text.length)} characters (P4 must refuse it first)`,
    );
  }
  return parse.apply(this, a);
});

const MARK = "ZZMARK";
const LIMIT = 16777216;
const HINT_MODIFIED =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const P4_STORED =
  "the stored version needs more parse work than the limit allows";
const P4_REASON = "the file needs more parse work than the limit allows";

const ctx: WriteContext = {
  command: "test parse work read",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const DIST = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;

// The builder: a canonical cash-only version (one-character accounts b..z after
// one ZZMARK account, three-letter currencies, amount "1", every row distinct)
// at the largest row count of at most 16777216 bytes, stored through the guarded
// writer (one ledger entry, one commit) and set as the positions head.
const BUILDER = `
const [{ serializeVersion }, { applyChanges }, { stateYaml, STATE_YAML }] = await Promise.all([
  import(${JSON.stringify(DIST("core/positions/version.js"))}),
  import(${JSON.stringify(DIST("core/book/writer.js"))}),
  import(${JSON.stringify(DIST("core/book/versions.js"))})]);
const { root, bound, mark, ctx } = JSON.parse(process.argv[1]);
const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CURRENCIES = [];
for (const a of L) for (const b of L) for (const c of L) CURRENCIES.push(a + b + c);
const per = CURRENCIES.length;
const accounts = [mark, ..."bcdefghijklmnopqrstuvwxyz"];
const FILE = "sha256:" + "1".repeat(64);
const version = (n) => {
  const cash = [];
  for (let i = 0; i < n; i++) cash.push({ account: accounts[Math.floor(i / per)],
    currency: CURRENCIES[i % per], amount: "1" });
  const used = accounts.slice(0, Math.ceil(n / per));
  return { schema: 1, parent: null, as_of: "2026-11-02",
    origin: { kind: "import", account: "b", file: FILE, format: "csv", source: "x" },
    accounts: used.map((a) => ({ account: a, as_of: "2026-11-02" })),
    positions: [], cash };
};
const size = (n) => serializeVersion(version(n)).bytes.length;
// Past the ZZMARK account every row has the same bytes; each new account adds acct.
const s0 = size(per + 1);
const row = size(per + 2) - s0;
const acct = size(2 * per + 1) - size(2 * per) - row;
const model = (n) => s0 + (n - per - 1) * row + (Math.ceil(n / per) - 2) * acct;
let n = per + 1 + Math.floor((bound - s0) / row);
while (model(n) > bound) n--;
let out = serializeVersion(version(n));
while (out.bytes.length > bound) { n--; out = serializeVersion(version(n)); }
if (Math.ceil(n / per) > accounts.length) throw new Error("too few accounts");
const file = "positions/0001-" + out.id.slice(7, 23) + ".yaml";
const r = applyChanges(root, ctx, () => new Map([[file, out.bytes],
  [STATE_YAML, new TextEncoder().encode(stateYaml({ policy: null, positions: out.id }))]]));
if (!r.ok) throw new Error("builder: " + r.errors[0].code);
process.stdout.write(JSON.stringify({ id: out.id, file, rows: n, bytes: out.bytes.length }));
`;

function build(root: string): {
  id: string;
  file: string;
  rows: number;
  bytes: number;
} {
  const out = execFileSync(
    process.execPath,
    [
      "--max-old-space-size=4096",
      "--input-type=module",
      "-e",
      BUILDER,
      JSON.stringify({ root, bound: LIMIT, mark: MARK, ctx }),
    ],
    {
      encoding: "utf8",
      timeout: 240_000,
      killSignal: "SIGKILL",
      maxBuffer: 1 << 20,
    },
  );
  return JSON.parse(out) as {
    id: string;
    file: string;
    rows: number;
    bytes: number;
  };
}

describe("criteria 3 and 6: a hand-placed 16 MiB cash version is refused before parseDocument", () => {
  it("readVersion+parseVersion, parseBook and storeScopedVersion refuse it with one fixed error", ({
    annotate,
  }) => {
    const root = makeBook();
    const built = build(root);
    void annotate(
      `fixture: ${String(built.rows)} cash rows, ${String(built.bytes)} bytes`,
    );
    expect(built.bytes).toBeLessThanOrEqual(LIMIT);
    expect(built.bytes).toBeGreaterThan(16_000_000);
    const bytes = readFileSync(path.join(root, built.file));
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain(MARK);
    expect(git(root, "status", "--porcelain")).toBe("");
    spy.calls = 0;
    spy.large = 0;
    spy.marked = 0;

    const error = {
      code: "FILE_MODIFIED",
      message: P4_STORED,
      file: built.file,
      hint: HINT_MODIFIED,
    };

    // (a) the reader
    const read = readVersion(root, "positions", built.id, "positions");
    if (!read.ok) throw new Error(`readVersion: ${read.errors[0].code}`);
    expect(read.file).toBe(built.file);
    const parsed = parseVersion(read.bytes, read.file);
    expect(parsed).toStrictEqual({ ok: false, error });
    if (parsed.ok) throw new Error("unreachable");
    expect(Object.keys(parsed.error).sort()).toEqual([
      "code",
      "file",
      "hint",
      "message",
    ]);

    // (b) parseBook itself: the fixed reason and no line key
    const r = parseBook(text);
    expect(r).toStrictEqual({ ok: false, reason: P4_REASON });
    expect("line" in r).toBe(false);
    // (d, reader) the version's read and parseBook never reached yaml's Parser
    expect(spy.calls).toBe(0);

    // (c) the store path on that head: the same one error, nothing written
    const before = snapshot(root);
    const stored = storeScopedVersion(root, ctx, {
      account: "b",
      asOf: "2026-11-03",
      positions: [],
      cash: [{ account: "b", currency: "EUR", amount: "2" }],
      origin: importOrigin("b"),
    });
    expect(stored).toStrictEqual({ ok: false, errors: [error], warnings: [] });
    expect(snapshot(root)).toEqual(before);
    expect(git(root, "rev-parse", "HEAD").trim()).toBe(before.head);
    expect(git(root, "status", "--porcelain")).toBe("");
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);

    // (d, store) the store path parses the small state.yaml and config.yaml, but
    // yaml's Parser never saw the version: no call on a text over 1 MiB, none on
    // a text holding the ZZMARK account.
    expect(spy.large).toBe(0);
    expect(spy.marked).toBe(0);

    // The fixture is over the budget (about 1546.8 units of 1408).
    const count = parseWork(text);
    expect(count).toBeGreaterThan(PARSE_WORK_MAX);
    void annotate(`parse work: ${String(count)} > ${String(PARSE_WORK_MAX)}`);

    // criterion 6: no file text in any result
    for (const result of [parsed, r, stored]) {
      expect(JSON.stringify(result)).not.toContain(MARK);
    }
  }, 300_000);

  it("control: a small stored version reads ok, and the counter sees yaml's Parser", () => {
    const root = makeBook();
    const s1 = storeLedgered(root, V1());
    spy.calls = 0;
    const read = readVersion(root, "positions", s1.id, "positions");
    if (!read.ok) throw new Error(`readVersion: ${read.errors[0].code}`);
    expect(parseVersion(read.bytes, read.file).ok).toBe(true);
    expect(spy.calls).toBeGreaterThanOrEqual(1);
  });
});
