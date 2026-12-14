// CAP-145 T2: the shared open-run check (criteria 2 and 3; ADR-0013, ADR-0030
// decisions 5, 6 and 13; NFR-10, NFR-14). Called at library level: no command
// calls it in this ticket. node:fs is wrapped as in run-seams.test.ts: listings,
// opens and lstats are recorded while armed, and pass through otherwise.
import { readFileSync, writeFileSync } from "node:fs";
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

const { CODES } = await import("../../../src/core/codes.js");
const { manifestText, readManifest, readOpenRun } =
  await import("../../../src/core/run/manifest.js");
const { ledger, makeBook, recordHandEdit, snapshot } =
  await import("../../helpers/book.js");
const { runJson, start } = await import("../../helpers/run-book.js");

const ID = "0001-status";
const MANIFEST = `runs/${ID}/manifest.yaml`;

/** The check's result, with the book (files, ledger, HEAD) byte-identical. */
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

describe("the open-run check: RUN_NOT_FOUND (criterion 2)", () => {
  it("a well-formed id with no manifest: 1 RUN_NOT_FOUND with the caller's field", async () => {
    const root = await openRunBook();
    expect(checked(root, "0002-status", "run")).toEqual(
      notFound("0002-status", "run"),
    );
    expect(checked(root, "0002-status", "id")).toEqual(
      notFound("0002-status", "id"),
    );
  });

  it.each(["../x", "0001-other", "1-status"])(
    "the malformed id %j: 1 RUN_NOT_FOUND, and no listing, open or lstat at all",
    async (id) => {
      const root = await openRunBook();
      for (const field of ["run", "id"] as const) {
        expect(checked(root, id, field, true)).toEqual(notFound(id, field));
        expect(rec.calls).toEqual([]);
      }
    },
  );
});

describe("the open-run check: RUN_NOT_OPEN and the reader's faults (criterion 3)", () => {
  it("a run finished with run finish: 1 RUN_NOT_OPEN, the id only in data, exit 2 in the registry", async () => {
    const root = await openRunBook();
    const fin = await runJson(root, "run", "finish", ID);
    expect(fin.code).toBe(0);
    for (const field of ["run", "id"] as const) {
      const result = checked(root, ID, field);
      expect(result).toEqual(notOpen(field));
      if (result.ok) throw new Error("open");
      expect(result.errors[0].message).not.toContain(ID);
      expect(result.errors[0].hint).not.toContain(ID);
    }
    expect(CODES.RUN_NOT_OPEN).toEqual({ kind: "error", exit: 2 });
  });

  it("a manifest with status abandoned, ledgered: 1 RUN_NOT_OPEN", async () => {
    const root = await openRunBook();
    const read = readManifest(root, ID);
    if (!read.ok) throw new Error("read");
    writeFileSync(
      path.join(root, MANIFEST),
      manifestText({ ...read.manifest, status: "abandoned" }),
    );
    recordHandEdit(root, MANIFEST);
    expect(checked(root, ID, "run")).toEqual(notOpen("run"));
    expect(checked(root, ID, "id")).toEqual(notOpen("id"));
  });

  it("an open run whose manifest is not valid YAML, ledgered: the reader's 1 FILE_MODIFIED, no RUN_NOT_OPEN", async () => {
    const root = await openRunBook();
    writeFileSync(path.join(root, MANIFEST), "run: [\n");
    recordHandEdit(root, MANIFEST);
    const entries = ledger(root).length;
    const result = checked(root, ID, "run");
    expect(result).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          file: MANIFEST,
          message: "the run manifest is not valid YAML",
          hint: expect.any(String) as string,
        },
      ],
    });
    expect(result).toEqual(readManifest(root, ID));
    expect(ledger(root).length).toBe(entries);
  });

  it("the open run unchanged: ok, and the manifest readManifest returns", async () => {
    const root = await openRunBook();
    const result = checked(root, ID, "run");
    const read = readManifest(root, ID);
    if (!read.ok) throw new Error("read");
    expect(result).toEqual({ ok: true, manifest: read.manifest });
    expect(checked(root, ID, "id")).toEqual(result);
  });
});
