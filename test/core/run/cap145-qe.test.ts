// CAP-145 QE (cap145-qe): the edges of criteria 2, 3 and 4 that the engineer's
// tests do not reach. The open-run check (readOpenRun) on more malformed ids, a
// run directory with no manifest, the status `failed`, a manifest outside the
// schema, and one read of the manifest; the S24-1 self-check on every writer
// (startRun, addToRun on each list, finishRun), before the write check, and with
// the lock released after it. Library level, as criteria 2 to 4 are. node:fs is
// wrapped as in cap145-open-run.test.ts: calls are recorded only while armed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({ on: false, calls: [] as string[] }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const seen = <F extends (...a: never[]) => unknown>(name: string, f: F): F =>
    ((p: unknown, ...rest: unknown[]) => {
      if (rec.on) rec.calls.push(`${name} ${String(p)}`);
      return (f as unknown as (...a: unknown[]) => unknown)(p, ...rest);
    }) as unknown as F;
  const wrapped = {
    ...real,
    readdirSync: seen("readdir", real.readdirSync),
    openSync: seen("open", real.openSync),
    lstatSync: seen("lstat", real.lstatSync),
  };
  return { ...wrapped, default: wrapped };
});

const { manifestText, readManifest, readOpenRun } =
  await import("../../../src/core/run/manifest.js");
const { addToRun, finishRun, startRun } =
  await import("../../../src/core/run/commands.js");
const { existsSync, readdirSync } = await import("node:fs");
const { HOST, ledger, makeBook, NOW, recordHandEdit, snapshot } =
  await import("../../helpers/book.js");
const { AS_OF } = await import("../../helpers/compute-book.js");
const { start } = await import("../../helpers/run-book.js");

const ID = "0001-status";
const MANIFEST = `runs/${ID}/manifest.yaml`;
const ctx = {
  command: "test add",
  profile: "interactive" as const,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const REFUSED = {
  code: "INTERNAL_ERROR",
  message: "the core built a run manifest that its own reader would refuse",
};

/** The check's result; the book (files, dirs, ledger, HEAD) byte-identical. */
function checked(root: string, id: string, field: "run" | "id", arm = false) {
  const was = snapshot(root);
  const ledgerWas = readFileSync(path.join(root, ".capdesk/ledger.jsonl"));
  rec.calls = [];
  rec.on = arm;
  let result;
  try {
    result = readOpenRun(root, id, field);
  } finally {
    rec.on = false;
  }
  expect(snapshot(root)).toEqual(was);
  expect(readFileSync(path.join(root, ".capdesk/ledger.jsonl"))).toEqual(
    ledgerWas,
  );
  return result;
}

const notFound = (id: string, field: "run" | "id") => ({
  ok: false,
  errors: [
    {
      code: "RUN_NOT_FOUND",
      message: "the book has no run with this id",
      field,
      hint: "list the runs with capdesk run status",
    },
  ],
  data: { run: id },
});

const notOpen = (field: "run" | "id") => ({
  ok: false,
  errors: [
    {
      code: "RUN_NOT_OPEN",
      message: "the run is not open",
      field,
      hint: "start a new run with capdesk run start",
    },
  ],
  data: { run: ID },
});

async function openRunBook(): Promise<string> {
  const root = makeBook();
  const r = await start(root);
  expect(r.body.data.run).toBe(ID);
  return root;
}

/** Rewrites the open run's manifest with `change`, through manifestText, ledgered. */
const status = (s: string) => (t: string) =>
  t.replace(/^"status": .*$/m, `"status": "${s}"`);
function rewrite(root: string, change: (text: string) => string) {
  const read = readManifest(root, ID);
  if (!read.ok) throw new Error("read");
  const before = manifestText(read.manifest);
  const after = change(before);
  expect(after).not.toBe(before);
  writeFileSync(path.join(root, MANIFEST), after);
  recordHandEdit(root, MANIFEST);
}

describe("cap145-qe: the open-run check, RUN_NOT_FOUND edges (criterion 2)", () => {
  it.each([
    "",
    "0001-status\n",
    "0001-status/",
    "./0001-status",
    "/0001-status",
    "0001-status\u0000",
    "\uD800",
    "0001-STATUS",
    "0001-status ",
    "abcd-status",
  ])("the malformed id %j: 1 RUN_NOT_FOUND, no fs call at all", async (id) => {
    const root = await openRunBook();
    for (const field of ["run", "id"] as const) {
      const result = checked(root, id, field, true);
      expect(result).toEqual(notFound(id, field));
      expect(rec.calls).toEqual([]);
    }
  });

  it("a well-formed id of another workflow (0001-setup): 1 RUN_NOT_FOUND", async () => {
    const root = await openRunBook();
    expect(checked(root, "0001-setup", "run")).toEqual(
      notFound("0001-setup", "run"),
    );
  });

  it("a run directory that holds no manifest: 1 RUN_NOT_FOUND with the caller's field", async () => {
    const root = await openRunBook();
    mkdirSync(path.join(root, "runs", "0002-status"));
    expect(checked(root, "0002-status", "run")).toEqual(
      notFound("0002-status", "run"),
    );
    expect(checked(root, "0002-status", "id")).toEqual(
      notFound("0002-status", "id"),
    );
  });

  it("the message and hint hold no id text (NFR-14)", async () => {
    const root = await openRunBook();
    const id = "9999-update";
    const result = checked(root, id, "run");
    if (result.ok) throw new Error("ok");
    expect(result.errors[0].message).not.toContain(id);
    expect(result.errors[0].hint).not.toContain(id);
  });
});

describe("cap145-qe: the open-run check, RUN_NOT_OPEN and the reader (criterion 3)", () => {
  it("a manifest with status failed, ledgered: 1 RUN_NOT_OPEN for each field", async () => {
    const root = await openRunBook();
    rewrite(root, (t) =>
      status("failed")(t).replace(
        '"outcome_reasons":\n  []\n',
        '"outcome_reasons":\n  - "artifact": "a.md"\n    "verdict": null\n    "reasons":\n      []\n',
      ),
    );
    expect(readManifest(root, ID).ok).toBe(true);
    expect(checked(root, ID, "run")).toEqual(notOpen("run"));
    expect(checked(root, ID, "id")).toEqual(notOpen("id"));
  });

  it("a status outside the schema (closed): the reader's 1 FILE_MODIFIED, no RUN_NOT_OPEN", async () => {
    const root = await openRunBook();
    rewrite(root, status("closed"));
    const result = checked(root, ID, "run");
    expect(result).toEqual(readManifest(root, ID));
    if (result.ok) throw new Error("ok");
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject({
      code: "FILE_MODIFIED",
      file: MANIFEST,
      message: "the run manifest does not fit the manifest schema",
    });
    expect(result).not.toHaveProperty("data");
  });

  it("a finished manifest that is also outside the schema: FILE_MODIFIED wins over RUN_NOT_OPEN", async () => {
    const root = await openRunBook();
    rewrite(root, (t) => status("finished")(t).replace(/^"model":/m, '"mdl":'));
    const result = checked(root, ID, "id");
    if (result.ok) throw new Error("ok");
    expect(result.errors.map((e) => e.code)).toEqual(["FILE_MODIFIED"]);
  });

  it("the manifest is opened once, open or not open (one reader, never twice)", async () => {
    const root = await openRunBook();
    const opens = () =>
      rec.calls.filter(
        (c) =>
          c.startsWith("open ") &&
          c.endsWith(path.join("runs", ID, "manifest.yaml")),
      ).length;
    expect(checked(root, ID, "run", true).ok).toBe(true);
    expect(opens()).toBe(1);
    rewrite(root, status("abandoned"));
    expect(checked(root, ID, "run", true)).toEqual(notOpen("run"));
    expect(opens()).toBe(1);
  });
});

/** The book state a refused write must leave unchanged (NFR-10). */
function bookState(root: string) {
  return {
    snap: snapshot(root),
    ledger: readFileSync(path.join(root, ".capdesk/ledger.jsonl")),
    runs: readdirSync(path.join(root, "runs")).sort(),
  };
}

function expectRefusedUnchanged(
  root: string,
  was: ReturnType<typeof bookState>,
  r: { ok: boolean; errors: unknown[]; data: unknown },
) {
  expect(r.ok).toBe(false);
  expect(r.errors).toEqual([REFUSED]);
  expect(r.data).toEqual({});
  expect(bookState(root)).toEqual(was);
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
}

/** A valid artifact hash, so each artifact row tests only the fault it names. */
const HASH = `sha256:${"a".repeat(64)}`;
const role = { role: "r", pack: "p", pack_bytes: 0, omitted: [] as string[] };

describe("cap145-qe: the S24-1 self-check on every writer (criterion 4, scope)", () => {
  it.each([
    ["roles", "a low lone surrogate (U+DC00)", { ...role, role: "\uDC00" }],
    ["roles", "a reversed pair", { ...role, pack: "\uDC00\uD800" }],
    [
      "roles",
      "a lone surrogate inside omitted[]",
      { ...role, omitted: ["ok", "x\uD800"] },
    ],
    ["roles", "a negative pack_bytes", { ...role, pack_bytes: -1 }],
    ["roles", "a fractional pack_bytes", { ...role, pack_bytes: 1.5 }],
    ["roles", "an empty role", { ...role, role: "" }],
    [
      "artifacts",
      "a missing supersedes",
      { path: "a.md", kind: "k", role: "r", hash: HASH },
    ],
    [
      "artifacts",
      "a lone surrogate path",
      { path: "\uD800", kind: "k", role: "r", supersedes: null, hash: HASH },
    ],
    [
      "proposals",
      "a mapping proposal without source",
      { kind: "mapping", id: "m1", path: "p" },
    ],
    [
      "proposals",
      "an extra key",
      { kind: "trade", id: "t1", path: "p", extra: true },
    ],
    [
      "verdicts",
      "a gate outside the form",
      {
        gate: "Gate_1",
        artifact: null,
        items: [],
        verdict: "PASS",
        reasons: [],
        record: "r",
      },
    ],
    [
      "verdicts",
      "a verdict outside the enum",
      {
        gate: "g",
        artifact: null,
        items: [],
        verdict: "MAYBE",
        reasons: [],
        record: "r",
      },
    ],
    [
      "verdicts",
      "a lone surrogate in reasons[]",
      {
        gate: "g",
        artifact: null,
        items: [],
        verdict: "FAIL",
        reasons: ["\uD800"],
        record: "r",
      },
    ],
    [
      "verdicts",
      "an extra key in items[]",
      {
        gate: "g",
        artifact: null,
        items: [{ kind: "k", id: "i", x: 1 }],
        verdict: "PASS",
        reasons: [],
        record: "r",
      },
    ],
  ] as const)(
    "addToRun %s with %s: 1 INTERNAL_ERROR, nothing written",
    async (field, _what, entry) => {
      const root = await openRunBook();
      const was = bookState(root);
      const r = addToRun(root, AS_OF, ctx, ID, field, entry as never);
      expectRefusedUnchanged(root, was, r);
      expect(readManifest(root, ID).ok).toBe(true);
    },
  );

  it("well-formed astral text (a surrogate pair) passes and reads back unchanged", async () => {
    const root = await openRunBook();
    const entries = ledger(root).length;
    const r = addToRun(root, AS_OF, ctx, ID, "roles", {
      ...role,
      role: "😀",
      omitted: ["\u{10FFFF}"],
    });
    expect(r.ok).toBe(true);
    expect(ledger(root).length).toBe(entries + 1);
    const read = readManifest(root, ID);
    if (!read.ok) throw new Error("read");
    expect(read.manifest.roles).toEqual([
      { ...role, role: "😀", omitted: ["\u{10FFFF}"] },
    ]);
  });

  it("the lock is released after a refusal: the next good addition writes", async () => {
    const root = await openRunBook();
    const entries = ledger(root).length;
    const bad = addToRun(root, AS_OF, ctx, ID, "roles", {
      ...role,
      role: "\uD800",
    });
    expect(bad.errors).toEqual([REFUSED]);
    const good = addToRun(root, AS_OF, ctx, ID, "roles", role);
    expect(good.ok).toBe(true);
    expect(ledger(root).length).toBe(entries + 1);
  });

  it("the self-check comes before the write check: a too-large refused entry is INTERNAL_ERROR, not VERSION_TOO_LARGE", async () => {
    const root = await openRunBook();
    const limits = { maxBytes: 16, parseWorkBudget: 16 };
    const was = bookState(root);
    const big = { ...role, role: `${"x".repeat(4096)}\uD800` };
    const r = addToRun(root, AS_OF, ctx, ID, "roles", big, { limits });
    expectRefusedUnchanged(root, was, r);
    // Control: the same limits refuse a valid entry with the write check.
    const ok = addToRun(root, AS_OF, ctx, ID, "roles", role, { limits });
    expect(ok.errors.map((e) => e.code)).toEqual(["VERSION_TOO_LARGE"]);
  });

  it.each([
    ["a harness with a lone surrogate", { harness: "h\uD800" }],
    ["an empty core version", { coreVersion: "" }],
    ["an as-of that is not a date", { asOf: "2026-02-30" }],
  ] as const)(
    "startRun (library) with %s: 1 INTERNAL_ERROR, no runs/ entry",
    (_what, change) => {
      const root = makeBook();
      const was = bookState(root);
      const r = startRun(root, ctx, {
        asOf: AS_OF,
        workflow: "status",
        dispatch: "role-load",
        harness: null,
        coreVersion: "0.0.0-test",
        ...change,
      });
      expectRefusedUnchanged(root, was, r);
    },
  );

  it("finishRun with a finished_at holding a lone surrogate: 1 INTERNAL_ERROR, the run stays open", async () => {
    const root = await openRunBook();
    const was = bookState(root);
    const r = finishRun(root, AS_OF, { ...ctx, now: "\uD800" }, ID);
    expectRefusedUnchanged(root, was, r);
    expect(checked(root, ID, "id").ok).toBe(true);
  });
});
