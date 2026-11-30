// Group 4 in the guarded writer and the ledger `approval` field (CAP-012 T4, T5;
// ADR-0012, ADR-0026 gf-arch13): the approval check runs after the config check
// and before the build, and the record sits under the entry hash.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ApprovalInput,
  ApprovalItem,
} from "../../../src/core/book/approval.js";
import { bareSha256, makeEntry } from "../../../src/core/book/ledger.js";
import {
  applyChanges,
  type Build,
  type ChangeSet,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { canonicalJson } from "../../../src/core/model/canonical.js";
import { stringifyBook } from "../../../src/core/model/yaml.js";
import {
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";

const children: { kill(): void }[] = [];
afterEach(() => {
  for (const child of children.splice(0)) child.kill();
});

const ctx: WriteContext = {
  command: "test gated",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const bytes = (s: string) => new TextEncoder().encode(s);
const twoFiles: Build = () =>
  new Map([
    ["policy.yaml", bytes("a: 1\n")],
    ["instruments.yaml", bytes("[]\n")],
  ]);

/** Items named from the change set, deliberately unsorted. */
const items = (changes: ChangeSet): ApprovalItem[] => [
  {
    kind: "policy",
    id: `sha256:${bareSha256(changes.get("policy.yaml") ?? new Uint8Array())}`,
  },
  {
    kind: "instruments",
    id: `sha256:${bareSha256(changes.get("instruments.yaml") ?? new Uint8Array())}`,
  },
];

function gated(input: ApprovalInput | undefined): WriteContext {
  return { ...ctx, approval: { input, items } };
}

function holdLock(root: string): void {
  const child = spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"]);
  children.push(child);
  writeFileSync(
    path.join(root, ".capdesk/lock"),
    `{"host":"${HOST}","pid":${String(child.pid)}}\n`,
  );
}

describe("ledger approval field (T4)", () => {
  const approval = {
    instruction: "yes, set that policy",
    items: [{ kind: "policy" as const, id: `sha256:${"a".repeat(64)}` }],
    mode: "chat" as const,
  };
  const fields = {
    at: NOW,
    command: "test gated",
    profile: "interactive",
    run: null,
    files: [],
  };

  it("hashes the approval: hash equals sha256 of the entry without hash", () => {
    const entry = makeEntry(undefined, { ...fields, approval });
    expect(entry.approval).toEqual(approval);
    const { hash, ...body } = entry;
    expect(hash).toBe(bareSha256(canonicalJson(body)));
  });

  it("one changed character of the instruction changes the recomputed hash", () => {
    const entry = makeEntry(undefined, { ...fields, approval });
    const { hash, ...body } = entry;
    const tampered = {
      ...body,
      approval: { ...approval, instruction: "yes, set that polic!" },
    };
    expect(bareSha256(canonicalJson(tampered))).not.toBe(hash);
  });

  it("leaves no approval key on an entry made without one", () => {
    const entry = makeEntry(undefined, fields);
    expect(Object.hasOwn(entry, "approval")).toBe(false);
  });
});

describe("group 4 in applyChanges (T5)", () => {
  it("a gated ctx with no input: APPROVAL_REQUIRED, the build never runs, book unchanged", () => {
    const root = makeBook();
    const before = snapshot(root);
    const build = vi.fn(twoFiles);
    const result = applyChanges(root, gated(undefined), build);
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "APPROVAL_REQUIRED" }],
    });
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(build).not.toHaveBeenCalled();
    expect(snapshot(root)).toEqual(before);
  });

  it("an invalid config and no approval: only the config error", () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, ".capdesk/config.yaml"),
      stringifyBook({
        schema: 1,
        approval_mode: "chat",
        dispatch: "auto",
        git: { autocommit: true },
        extra: 1,
      }),
    );
    // CAP-009 class A: the hand edit is recorded, so step 2a passes and the
    // config check under test runs.
    recordHandEdit(root, ".capdesk/config.yaml");
    const before = snapshot(root);
    const result = applyChanges(root, gated(undefined), twoFiles);
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "CONFIG_INVALID", field: "extra" }],
    });
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(snapshot(root)).toEqual(before);
  });

  it("a held lock: BOOK_LOCKED and no APPROVAL_REQUIRED", () => {
    const root = makeBook();
    holdLock(root);
    const result = applyChanges(root, gated(undefined), twoFiles);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["BOOK_LOCKED"]);
  });

  it("readonly: PROFILE_DENIED and no APPROVAL_REQUIRED", () => {
    const root = makeBook();
    const result = applyChanges(
      root,
      { ...gated(undefined), profile: "readonly" },
      twoFiles,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["PROFILE_DENIED"]);
  });

  it("a success records the instruction verbatim, the sorted items and mode chat", () => {
    const root = makeBook();
    const instruction = "  yes, set that policy\r\n";
    const result = applyChanges(root, gated({ text: instruction }), twoFiles);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const expected = {
      instruction,
      items: [
        { kind: "instruments", id: `sha256:${bareSha256("[]\n")}` },
        { kind: "policy", id: `sha256:${bareSha256("a: 1\n")}` },
      ],
      mode: "chat",
    };
    expect(result.entry.approval).toEqual(expected);
    const stored = ledger(root).at(-1);
    expect(stored?.approval).toEqual(expected);
    const { hash, ...body } = stored ?? {};
    expect(hash).toBe(bareSha256(canonicalJson(body)));
  });

  it("an unusable instruction refuses before the build", () => {
    const root = makeBook();
    const before = snapshot(root);
    const build = vi.fn(twoFiles);
    const result = applyChanges(root, gated({ text: " " }), build);
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "APPROVAL_REQUIRED", field: "approval" }],
    });
    expect(build).not.toHaveBeenCalled();
    expect(snapshot(root)).toEqual(before);
  });

  it("an ungated ctx writes an entry with no approval key", () => {
    const root = makeBook();
    const result = applyChanges(root, ctx, twoFiles);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.hasOwn(result.entry, "approval")).toBe(false);
    expect(Object.hasOwn(ledger(root).at(-1) ?? {}, "approval")).toBe(false);
  });
});
