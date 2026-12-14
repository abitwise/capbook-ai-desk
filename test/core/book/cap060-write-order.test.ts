// CAP-060 N2 (criteria 6 and 7): writeChangeSet writes the IMMUTABLE paths
// (ADR-0006 content-addressed versions) first, then the rest, so a fault on the
// version write leaves the head pointer and every mutable file as they were.
// The ledger entry's `files` stay in code-unit order, so its bytes do not change
// (NFR-01): LINE_I and LINE_III were captured on the base f71365a0, before the
// fix, from these same inputs and clock. Mode 0555 faults: the suite never runs
// as root (test/helpers/no-root.ts).
import {
  chmodSync,
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { setPolicy } from "../../../src/core/policy/commands.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  commitCount,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
} from "../../helpers/book.js";
import { basePolicy, policyText } from "../../helpers/policy.js";
import { importOrigin } from "../../helpers/versions.js";

const ctx: WriteContext = {
  command: "test store",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const STATE = ".capdesk/state.yaml";

/** Captured on the base f71365a0 (no fix) for case (i): the store of A at 2026-11-02 after V1. */
const LINE_I =
  '{"at":"2026-11-28T12:00:00.000Z","command":"test store","files":[{"op":"write","path":".capdesk/state.yaml","sha256":"7b5b4d22ba25ea5cdd295a806339f6eeec605f9f8ba75399c446e7cd165153da"},{"op":"write","path":"positions/0002-77c14dac4199c2ff.yaml","sha256":"77c14dac4199c2ffcf5dd52020cd7bac5c4ce09fcb35dad5601f666fd5809d57"}],"hash":"8f11b853f5324b8bc5f0321f226b1063db83b0f37063020288dc4069688516d3","prev":"da0d20379615008c36aaa1d909d98533fff99b1a5a6425921ac081d20b478341","profile":"interactive","run":null,"seq":3}';
/** Captured on the base f71365a0 (no fix) for case (iii): the second policy set. */
const LINE_III =
  '{"approval":{"instruction":"set","items":[{"id":"sha256:8f593a66cc569964d356e578fb6742a88d68b687857250141850e4d8468779f5","kind":"policy"}],"mode":"chat"},"at":"2026-11-28T12:00:00.000Z","command":"test store","files":[{"op":"write","path":".capdesk/state.yaml","sha256":"0bdcd38069b5371fef488db641e46ef06f71820f4675ba8fb8e7ecf27443f29d"},{"op":"write","path":"policy.yaml","sha256":"8f593a66cc569964d356e578fb6742a88d68b687857250141850e4d8468779f5"},{"op":"write","path":"policy/0002-8f593a66cc569964.yaml","sha256":"8f593a66cc569964d356e578fb6742a88d68b687857250141850e4d8468779f5"}],"hash":"17d2e49c6d1ebce31ecadbed14e591a83cd37fd175996fd89e2ba1466c59fdd5","prev":"00aa773d06f676c8b656060734d6de2513dcac803e499a957614c9eec9be7cfc","profile":"interactive","run":null,"seq":3}';

const locked: string[] = [];
function readOnly(dir: string): void {
  chmodSync(dir, 0o555);
  locked.push(dir);
}
afterEach(() => {
  for (const dir of locked.splice(0)) chmodSync(dir, 0o755);
});

function change(asOf: string, quantity: string): ScopedChange {
  return {
    account: "A",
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
    origin: importOrigin("A"),
  };
}

/** Head V1: one stored positions version. */
function bookWithV1(): string {
  const root = makeBook();
  expect(storeScopedVersion(root, ctx, change("2026-11-01", "12.5")).ok).toBe(
    true,
  );
  return root;
}

const lastLine = (root: string): string => {
  const lines = readFileSync(path.join(root, ".capdesk/ledger.jsonl"), "utf8")
    .split("\n")
    .filter((l) => l !== "");
  return lines.at(-1) ?? "";
};

const ledgerFiles = (root: string): string[] =>
  (ledger(root).at(-1) as { files: { path: string }[] }).files.map(
    (f) => f.path,
  );

/** No temp file left anywhere in the book outside .git. */
function temps(root: string): string[] {
  return readdirSync(root, { recursive: true, encoding: "utf8" }).filter(
    (p) => !p.startsWith(".git/") && p.endsWith(".capdesk-tmp"),
  );
}

describe("CAP-060 N2 criterion 6: a fault on the version write leaves the head alone", () => {
  it("positions/ at 0555: EACCES thrown, state.yaml and the snapshot unchanged; at 0755 the same store lands", () => {
    const root = bookWithV1();
    const state = readFileSync(path.join(root, STATE));
    const before = snapshot(root);
    const lines = ledger(root).length;
    readOnly(path.join(root, "positions"));
    expect(() =>
      storeScopedVersion(root, ctx, change("2026-11-02", "13")),
    ).toThrow(expect.objectContaining({ code: "EACCES" }));
    expect(readFileSync(path.join(root, STATE)).equals(state)).toBe(true);
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
    expect(temps(root)).toEqual([]);

    chmodSync(path.join(root, "positions"), 0o755);
    const r = storeScopedVersion(root, ctx, change("2026-11-02", "13"));
    expect(r.ok).toBe(true);
    if (!r.ok || r.id === undefined) throw new Error("store failed");
    expect(readFileSync(path.join(root, STATE), "utf8")).toContain(r.id);
    expect(ledger(root)).toHaveLength(lines + 1);
    expect(commitCount(root)).toBe(before.commits + 1);
  });
});

describe("CAP-060 N2 criterion 7: write order and ledger bytes", () => {
  it("(i) the store's shape: with a fault nothing else moves; without, files in code-unit order and the base's ledger line", () => {
    const root = bookWithV1();
    const before = snapshot(root);
    readOnly(path.join(root, "positions"));
    expect(() =>
      storeScopedVersion(root, ctx, change("2026-11-02", "13")),
    ).toThrow();
    expect(snapshot(root)).toEqual(before);

    chmodSync(path.join(root, "positions"), 0o755);
    const r = storeScopedVersion(root, ctx, change("2026-11-02", "13"));
    expect(r.ok).toBe(true);
    const files = ledgerFiles(root);
    expect(files).toHaveLength(2);
    expect(files[0]).toBe(STATE);
    expect(files[1]).toMatch(/^positions\/0002-[0-9a-f]{16}\.yaml$/);
    expect(lastLine(root)).toBe(LINE_I);
  });

  it("(ii) a.txt and a policy version by a test command: with a fault a.txt stays absent; without, a.txt first", () => {
    const root = makeBook();
    const version = "policy/0001-0123456789abcdef.yaml";
    const changes = new Map([
      ["a.txt", new TextEncoder().encode("a\n")],
      [version, new TextEncoder().encode("v: 1\n")],
    ]);
    const before = snapshot(root);
    readOnly(path.join(root, "policy"));
    expect(() => applyChanges(root, ctx, () => changes)).toThrow();
    expect(existsSync(path.join(root, "a.txt"))).toBe(false);
    expect(snapshot(root)).toEqual(before);

    chmodSync(path.join(root, "policy"), 0o755);
    expect(applyChanges(root, ctx, () => changes).ok).toBe(true);
    expect(ledgerFiles(root)).toEqual(["a.txt", version]);
  });

  it("(iii) policy set's shape: with a fault state.yaml and policy.yaml unchanged; without, the base's ledger line", () => {
    const root = makeBook();
    const input = path.join(root, ".capdesk", "scratch", "p.yaml");
    const set = () =>
      setPolicy(root, "2026-11-29", ctx, { text: "set" }, "p.yaml", input, {
        dryRun: false,
      });
    writeFileSync(input, policyText());
    expect(set().ok).toBe(true);
    const next = basePolicy();
    next.sleeves = [
      { id: "growth", target: 0.6 },
      { id: "income", target: 0.4 },
    ];
    writeFileSync(input, policyText(next));
    const state = readFileSync(path.join(root, STATE));
    const policy = readFileSync(path.join(root, "policy.yaml"));
    const before = snapshot(root);
    readOnly(path.join(root, "policy"));
    expect(set).toThrow();
    expect(readFileSync(path.join(root, STATE)).equals(state)).toBe(true);
    expect(readFileSync(path.join(root, "policy.yaml")).equals(policy)).toBe(
      true,
    );
    expect(snapshot(root)).toEqual(before);

    chmodSync(path.join(root, "policy"), 0o755);
    expect(set().ok).toBe(true);
    const files = ledgerFiles(root);
    expect(files.slice(0, 2)).toEqual([STATE, "policy.yaml"]);
    expect(files[2]).toMatch(/^policy\/0002-[0-9a-f]{16}\.yaml$/);
    expect(lastLine(root)).toBe(LINE_III);
  });
});
