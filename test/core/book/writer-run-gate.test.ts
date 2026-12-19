// CAP-051, the core half: the two run checks of a gated write in the guarded writer
// (ADR-0021 decision 5, ADR-0026 gf-arch13). Group 2, the run state, is before the
// head check and the approval; group 6, the verdicts, is after the build. Every
// refusal leaves the book byte-identical and no lock behind. node:fs is wrapped
// only to fail one listing of runs/, after the scan's own listings.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ApprovalItem,
  ApprovalItemKind,
} from "../../../src/core/book/approval.js";
import type { ChangeSet, WriteContext } from "../../../src/core/book/writer.js";
import type { Errors } from "../../../src/core/result.js";

type RealFs = typeof import("node:fs");

const listing = vi.hoisted(() => ({
  path: "",
  seen: 0,
  /** Good listings of `path` before every later one fails; undefined: none fails. */
  pass: undefined as number | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    readdirSync: ((p: string, ...rest: unknown[]) => {
      if (String(p) === listing.path) {
        listing.seen += 1;
        if (listing.pass !== undefined && listing.seen > listing.pass) {
          throw Object.assign(new Error("forged"), { code: "EIO" });
        }
      }
      return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
    }) as RealFs["readdirSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { outOfBandScan } = await import("../../../src/core/book/doctor.js");
const { adoptPaths, applyChanges, applyChangesOrUnchanged, NO_CHANGE } =
  await import("../../../src/core/book/writer.js");
const { abandonRun, finishRun } =
  await import("../../../src/core/run/commands.js");
const { stringifyBook } = await import("../../../src/core/model/yaml.js");
const { HOST, ledger, makeBook, NOW, recordHandEdit, snapshot } =
  await import("../../helpers/book.js");
const { add, ctx, failingBook, hashOf, ID, MANIFEST, openBook, verdictOn } =
  await import("../../helpers/cap025.js");
const { AS_OF } = await import("../../helpers/compute-book.js");
const { testWrite } = await import("../../helpers/doctor.js");

beforeEach(() => {
  listing.path = "";
  listing.seen = 0;
  listing.pass = undefined;
});

const FILE = "notes/a.txt";
const TEXT = "a: 1\n";
const HASH = hashOf(TEXT);
const ITEM: ApprovalItem = { kind: "policy", id: HASH };
const enc = (s: string) => new TextEncoder().encode(s);
const oneFile = (): ChangeSet => new Map([[FILE, enc(TEXT)]]);

/** A gated write's context; `approval` null leaves the instruction out. */
function gated(
  run: string | null,
  items: ApprovalItem[] = [ITEM],
  approval: string | null = "yes",
): WriteContext {
  return {
    ...ctx("test gated"),
    run,
    approval: {
      input: approval === null ? undefined : { text: approval },
      items: () => items,
    },
  };
}

/** Runs a write that must be refused: one or more errors, the book unchanged. */
function refused(root: string, c: WriteContext, build = oneFile) {
  const before = snapshot(root);
  const built = vi.fn(build);
  const r = applyChanges(root, c, built);
  expect(snapshot(root)).toEqual(before);
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  if (r.ok) throw new Error("refused: the write passed");
  return {
    codes: r.errors.map((e) => e.code),
    errors: r.errors,
    data: r.data,
    builds: built.mock.calls.length,
  };
}

const verdict = (
  root: string,
  v: "PASS" | "FAIL",
  items: { kind: string; id: string }[] = [ITEM],
  artifact: string | null = null,
) => add(root, ID, "verdicts", verdictOn(artifact, v, [], items));

const none = (item: ApprovalItem = ITEM) => ({
  run: ID,
  items: [{ ...item, verdict: "none" }],
});

describe("group 6: VERDICT_REQUIRED", () => {
  it("no verdict: exactly 1 error, its text, and the item with latest verdict none", async () => {
    const root = await openBook();
    const r = refused(root, gated(ID));
    expect(r.errors).toEqual([
      {
        code: "VERDICT_REQUIRED",
        message:
          "this write needs a PASS verdict in the run on every item it approves",
        hint: "record the change with --dry-run --run <id>, have Compliance review that proposal, then apply the same file",
      },
    ]);
    expect(r.data).toEqual(none());
    expect(r.builds).toBe(1);
  });

  it.each([
    ["PASS", ["PASS"], true],
    ["FAIL", ["FAIL"], false],
    ["PASS then FAIL", ["PASS", "FAIL"], false],
    ["FAIL then PASS", ["FAIL", "PASS"], true],
  ] as const)(
    "%s: the last verdict decides",
    async (_name, verdicts, passes) => {
      const root = await openBook();
      for (const v of verdicts) verdict(root, v);
      if (!passes) {
        const r = refused(root, gated(ID));
        expect(r.codes).toEqual(["VERDICT_REQUIRED"]);
        expect(r.data).toEqual({
          run: ID,
          items: [{ ...ITEM, verdict: "FAIL" }],
        });
        return;
      }
      expect(applyChanges(root, gated(ID), oneFile).ok).toBe(true);
      expect(ledger(root).at(-1)).toMatchObject({
        run: ID,
        approval: { instruction: "yes", items: [ITEM] },
      });
    },
  );

  it.each([
    ["the same hash under another kind", "positions", HASH],
    ["another hash", "policy", hashOf("a: 2\n")],
    ["the bare hex with no sha256: prefix", "policy", HASH.slice(7)],
  ])("a PASS on %s covers nothing", async (_name, kind, id) => {
    const root = await openBook();
    verdict(root, "PASS", [{ kind, id }]);
    const r = refused(root, gated(ID));
    expect(r.codes).toEqual(["VERDICT_REQUIRED"]);
    expect(r.data).toEqual(none());
  });

  it("an item is matched by its content hash, not its path, even with an @ in the path", async () => {
    const root = await openBook();
    verdict(root, "PASS", [
      { kind: "artifact", id: `runs/x/proposals/p@${HASH}` },
    ]);
    const item = { kind: "artifact", id: `reports/a@b.md@${HASH}` } as const;
    expect(applyChanges(root, gated(ID, [item]), oneFile).ok).toBe(true);
  });

  it("a verdict that names only the artifact path covers nothing (S25-2)", async () => {
    const root = await openBook();
    const item = { kind: "artifact", id: `${FILE}@${HASH}` } as const;
    verdict(root, "PASS", [], FILE);
    const r = refused(root, gated(ID, [item]));
    expect(r.codes).toEqual(["VERDICT_REQUIRED"]);
    expect(r.data).toEqual(none(item));
  });

  it("two items: 1 error listing both in the approval's order; a PASS on each in two verdicts writes", async () => {
    const root = await openBook();
    const second: ApprovalItem = { kind: "mapping", id: `m.yaml@${HASH}` };
    verdict(root, "PASS");
    const r = refused(root, gated(ID, [ITEM, second]));
    expect(r.codes).toEqual(["VERDICT_REQUIRED"]);
    expect(r.data).toEqual({
      run: ID,
      items: [
        { ...second, verdict: "none" },
        { ...ITEM, verdict: "PASS" },
      ],
    });
    verdict(root, "PASS", [second]);
    expect(applyChanges(root, gated(ID, [ITEM, second]), oneFile).ok).toBe(
      true,
    );
  });

  it("an unchanged build ends in group 5 with NO_CHANGE and no verdict", async () => {
    const root = await openBook();
    const before = snapshot(root);
    const r = applyChangesOrUnchanged(root, gated(ID), () => ({
      unchanged: NO_CHANGE,
    }));
    expect(r).toEqual({ ok: true, entry: null, warnings: [NO_CHANGE] });
    expect(snapshot(root)).toEqual(before);
  });
});

describe("group 2: --run names no open run", () => {
  it.each(["../x", "0001-status/..", "0002-status", ""])(
    "the id %j: RUN_NOT_FOUND before the build",
    async (id) => {
      const root = await openBook();
      const r = refused(root, gated(id));
      expect(r.errors).toMatchObject([{ code: "RUN_NOT_FOUND", field: "run" }]);
      expect(r.data).toEqual({ run: id });
      expect(r.builds).toBe(0);
    },
  );

  const finish = (root: string) =>
    finishRun(root, AS_OF, ctx("run finish"), ID);
  const abandon = (root: string) =>
    abandonRun(root, AS_OF, ctx("run abandon"), ID, null);
  it.each([
    ["finished", openBook, finish],
    ["failed", failingBook, finish],
    ["abandoned", openBook, abandon],
  ] as const)(
    "a %s run: RUN_NOT_OPEN before the build, its PASS unused",
    async (status, book, close) => {
      const root = await book();
      verdict(root, "PASS");
      expect(close(root).data["status"]).toBe(status);
      const r = refused(root, gated(ID));
      expect(r.errors).toMatchObject([{ code: "RUN_NOT_OPEN", field: "run" }]);
      expect(r.data).toEqual({ run: ID });
      expect(r.builds).toBe(0);
    },
  );
});

describe("group 2: RUN_FLAG_REQUIRED", () => {
  it("a run is open and no run id: exactly 1 error, its text, and the open run", async () => {
    const root = await openBook();
    const r = refused(root, gated(null));
    expect(r.errors).toEqual([
      {
        code: "RUN_FLAG_REQUIRED",
        message: "a run is open, so this write needs --run",
        field: "run",
        hint: "pass `--run <id>`, or `capdesk run abandon <id>`",
      },
    ]);
    expect(r.data).toEqual({ run: ID });
    expect(r.builds).toBe(0);
  });

  it.each(["0002-status", "0001-update", "9999-status"])(
    "an empty folder runs/%s hides no open run, and makes none (S25-1)",
    async (folder) => {
      const root = await openBook();
      mkdirSync(path.join(root, "runs", folder));
      const r = refused(root, gated(null));
      expect(r.codes).toEqual(["RUN_FLAG_REQUIRED"]);
      expect(r.data).toEqual({ run: ID });
      finishRun(root, AS_OF, ctx("run finish"), ID);
      expect(applyChanges(root, gated(null), oneFile).ok).toBe(true);
    },
  );

  it("no run at all: written with no verdict and run null", () => {
    const root = makeBook();
    expect(applyChanges(root, gated(null), oneFile).ok).toBe(true);
    expect(ledger(root).at(-1)).toMatchObject({ run: null });
  });

  it.each([null, ID])(
    "a ledgered latest manifest that does not parse, run id %j: its 1 FILE_MODIFIED, never no run",
    async (run) => {
      const root = await openBook();
      testWrite(root, { [MANIFEST]: "not a manifest\n" });
      const r = refused(root, gated(run));
      expect(r.errors).toMatchObject([
        { code: "FILE_MODIFIED", file: MANIFEST },
      ]);
      expect(r.builds).toBe(0);
    },
  );

  it("a runs/ that cannot be listed: its 1 FILE_MODIFIED, never no run", async () => {
    const root = await openBook();
    listing.path = path.join(root, "runs");
    outOfBandScan(root);
    listing.pass = listing.seen;
    listing.seen = 0;
    const r = applyChanges(root, gated(null), oneFile);
    listing.path = "";
    expect(r).toMatchObject({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          file: "runs",
          message: "the directory cannot be listed (EIO)",
        },
      ],
    });
    expect(existsSync(path.join(root, FILE))).toBe(false);
  });
});

describe("the order of the checks (ADR-0026 gf-arch13)", () => {
  const MOVED: Errors = [{ code: "HEAD_MOVED", message: "moved" }];

  it("the run state beats HEAD_MOVED and APPROVAL_REQUIRED; each of those beats VERDICT_REQUIRED", async () => {
    const root = await openBook();
    const moved = { headCheck: () => MOVED };
    for (const [run, code] of [
      [null, "RUN_FLAG_REQUIRED"],
      ["0002-status", "RUN_NOT_FOUND"],
    ] as const) {
      const c = gated(run, [ITEM], null);
      expect(refused(root, { ...c, ...moved }).codes).toEqual([code]);
    }
    expect(refused(root, { ...gated(ID), ...moved }).codes).toEqual([
      "HEAD_MOVED",
    ]);
    expect(refused(root, gated(ID, [ITEM], null)).codes).toEqual([
      "APPROVAL_REQUIRED",
    ]);
  });

  it("a pending hand edit beats the run state", async () => {
    const root = await openBook();
    writeFileSync(path.join(root, MANIFEST), "edited\n");
    const r = refused(root, gated(null));
    expect(r.codes).toEqual(["FILE_MODIFIED"]);
    expect(r.data).toBeUndefined();
  });

  it("a config fault beats the run state", async () => {
    const root = await openBook();
    writeFileSync(
      path.join(root, ".capdesk/config.yaml"),
      stringifyBook({ schema: 1, extra: 1 }),
    );
    recordHandEdit(root, ".capdesk/config.yaml");
    const { codes } = refused(root, gated(null));
    expect(new Set(codes)).toEqual(new Set(["CONFIG_INVALID"]));
  });

  it("the change set's own faults (group 5) beat VERDICT_REQUIRED", async () => {
    const root = await openBook();
    const stored = "policy/0001-aaaaaaaaaaaaaaaa.yaml";
    testWrite(root, { [stored]: "old\n" });
    for (const [file, code] of [
      ["../out.txt", "PATH_REFUSED"],
      [stored, "FILE_IMMUTABLE"],
    ] as const) {
      const r = refused(root, gated(ID), () => new Map([[file, enc(TEXT)]]));
      expect(r.codes).toEqual([code]);
      expect(r.data).toBeUndefined();
    }
  });
});

describe("the writes the checks leave alone", () => {
  it("an ungated write, with and without a run id", async () => {
    const root = await openBook();
    for (const run of [null, ID]) {
      const c = { ...ctx("test write"), run };
      const file = `notes/${String(run)}.txt`;
      const r = applyChanges(root, c, () => new Map([[file, enc(TEXT)]]));
      expect(r.ok).toBe(true);
      expect(ledger(root).at(-1)).toMatchObject({ run });
    }
  });

  it("ledger adopt with a run open: written, run null (ADR-0024 decision 4)", async () => {
    const root = await openBook();
    testWrite(root, { "strategy.md": "# Strategy\n" });
    writeFileSync(path.join(root, "strategy.md"), "# Strategy\n\nedited\n");
    const r = adoptPaths(
      root,
      {
        command: "ledger adopt",
        profile: "interactive",
        run: null,
        now: NOW,
        pid: process.pid,
        host: HOST,
        approval: { input: { text: "yes" }, items: () => [] },
      },
      ["strategy.md"],
    );
    expect(r.ok).toBe(true);
    expect(ledger(root).at(-1)).toMatchObject({
      command: "ledger adopt",
      run: null,
    });
  });
});

/** Every kind an approval can name goes through the same check. */
it.each([
  "artifact",
  "instruments",
  "mapping",
  "policy",
  "positions",
] satisfies ApprovalItemKind[])("a %s item needs its PASS", async (kind) => {
  const root = await openBook();
  const item = { kind, id: HASH };
  expect(refused(root, gated(ID, [item])).data).toEqual(none(item));
  verdict(root, "PASS", [item]);
  expect(applyChanges(root, gated(ID, [item]), oneFile).ok).toBe(true);
});
