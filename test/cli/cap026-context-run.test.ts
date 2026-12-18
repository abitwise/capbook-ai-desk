// CAP-026 T6: `context --run` stores every pack (criteria 4, 13, 14, 16 and 21;
// ADR-0030 decisions 5 to 9, ADR-0032 decision 4). node:fs is wrapped only to
// record calls while armed, as in cap145-open-run.test.ts. Synthetic data only.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({ on: false, calls: [] as string[] }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const seen = <F extends (...a: never[]) => unknown>(f: F): F =>
    ((p: unknown, ...rest: unknown[]) => {
      if (rec.on) rec.calls.push(String(p));
      return (f as unknown as (...a: unknown[]) => unknown)(p, ...rest);
    }) as unknown as F;
  const wrapped = {
    ...real,
    readdirSync: seen(real.readdirSync),
    openSync: seen(real.openSync),
    lstatSync: seen(real.lstatSync),
    readFileSync: seen(real.readFileSync),
  };
  return { ...wrapped, default: wrapped };
});

const { sha256 } = await import("../../src/core/model/hash.js");
const { manifestText, readManifest } =
  await import("../../src/core/run/manifest.js");
const { ledger, makeBook, recordHandEdit, snapshot } =
  await import("../helpers/book.js");
const { AS_OF } = await import("../helpers/compute-book.js");
const { jsonWith, ROLE, runWith, subjectBuilder } =
  await import("../helpers/context-builders.js");
const { manifestOf, runJson, start } = await import("../helpers/run-book.js");

const RUN = "0001-status";
const MANIFEST = `runs/${RUN}/manifest.yaml`;
const BUILDERS = [subjectBuilder];

const argv = (subject: string, run: string | null = RUN, role = ROLE) => [
  ...["context", role, "--workflow", "status", "--subject", subject],
  ...["--as-of", AS_OF],
  ...(run === null ? [] : ["--run", run]),
];
const store = (root: string, subject: string) =>
  jsonWith(BUILDERS, root, argv(subject));
const packPath = (id: unknown) =>
  `runs/${RUN}/packs/${ROLE}-${String(id).slice(7, 23)}.md`;
const read = (root: string, rel: string) => readFileSync(path.join(root, rel));
const packs = (root: string) =>
  readdirSync(path.join(root, "runs", RUN, "packs"));
const roles = (root: string) =>
  manifestOf(root, RUN).roles as Record<string, unknown>[];
const lastFiles = (root: string) => {
  const entry = ledger(root).at(-1) as {
    run: string;
    command: string;
    files: { op: string; path: string }[];
  };
  expect([entry.run, entry.command]).toEqual([RUN, "context"]);
  return entry.files.map((f) => `${f.op} ${f.path}`);
};

async function openRun(): Promise<string> {
  const root = makeBook();
  expect((await start(root)).body.data.run).toBe(RUN);
  return root;
}

/** Runs `context --run`; asserts exit 2, 1 error and the book byte-identical. */
async function refused(root: string, args: string[], opts = {}) {
  const was = snapshot(root);
  const r = await jsonWith(BUILDERS, root, args, opts);
  expect(r.code).toBe(2);
  expect(r.body.errors).toHaveLength(1);
  expect(snapshot(root)).toEqual(was);
  return r.body;
}

describe("criteria 4 (a) to (d) and 21: every pack is kept", () => {
  it("A; A again; B; B again; A", async () => {
    const root = await openRun();

    // (a) The first store.
    let n = ledger(root).length;
    const a = (await store(root, "a")).body;
    expect(a.errors).toEqual([]);
    expect(a.warnings).toEqual([]);
    expect(Object.keys(a.data).sort()).toEqual([
      "bytes",
      "id",
      "omitted",
      "pack",
      "path",
    ]);
    const pathA = packPath(a.data.id);
    expect(a.data.path).toBe(pathA);
    const bytesA = read(root, pathA);
    expect(bytesA.toString("utf8")).toBe(a.data.pack);
    expect(bytesA.length).toBe(a.data.bytes);
    expect(sha256(bytesA)).toBe(a.data.id);
    const entryA = {
      role: ROLE,
      pack: a.data.id,
      pack_bytes: a.data.bytes,
      omitted: a.data.omitted,
    };
    expect(roles(root)).toEqual([entryA]);
    expect(ledger(root)).toHaveLength(n + 1);
    expect(lastFiles(root)).toEqual([`write ${MANIFEST}`, `write ${pathA}`]);
    expect(a.data.pack).toContain('\n"kit_version": null\n');
    expect((await runJson(root, "run", "status", RUN)).code).toBe(0);

    // Criterion 21: the same pack again, --json and text mode.
    let was = snapshot(root);
    const again = (await store(root, "a")).body;
    expect(again.data).toEqual(a.data);
    expect(again.warnings.map((w) => w.code)).toEqual(["NO_CHANGE"]);
    const text = await runWith(BUILDERS, root, argv("a"));
    expect([text.code, text.stdout]).toEqual([0, `${pathA}\n`]);
    expect(snapshot(root)).toEqual(was);

    // (b) Another pack for the role.
    n = ledger(root).length;
    const b = (await store(root, "b")).body;
    const pathB = packPath(b.data.id);
    expect(b.data.path).toBe(pathB);
    expect(pathB).not.toBe(pathA);
    expect(read(root, pathB).toString("utf8")).toBe(b.data.pack);
    expect(read(root, pathA)).toEqual(bytesA);
    const entryB = { ...entryA, pack: b.data.id, pack_bytes: b.data.bytes };
    expect(roles(root)).toEqual([entryA, entryB]);
    expect(ledger(root)).toHaveLength(n + 1);
    expect(lastFiles(root)).toEqual([`write ${MANIFEST}`, `write ${pathB}`]);

    // (d) The role's latest pack again.
    was = snapshot(root);
    const b2 = (await store(root, "b")).body;
    expect(b2.data).toEqual(b.data);
    expect(snapshot(root)).toEqual(was);

    // (c) The first pack again: named again, its file not rewritten.
    n = ledger(root).length;
    const a2 = (await store(root, "a")).body;
    expect(a2.data).toEqual(a.data);
    expect(a2.warnings).toEqual([]);
    expect(roles(root)).toEqual([entryA, entryB, entryA]);
    expect(ledger(root)).toHaveLength(n + 1);
    expect(lastFiles(root)).toEqual([`write ${MANIFEST}`]);
    expect(read(root, pathA)).toEqual(bytesA);
    expect(packs(root).sort()).toEqual(
      [pathA, pathB].map((p) => path.basename(p)).sort(),
    );
    expect((await runJson(root, "run", "status", RUN)).code).toBe(0);
  });

  it("text mode on a first store: the path and one LF", async () => {
    const root = await openRun();
    const { body } = await jsonWith(BUILDERS, root, argv("a", null));
    const r = await runWith(BUILDERS, root, argv("a"));
    expect(r).toEqual({
      code: 0,
      stdout: `${packPath(body.data.id)}\n`,
      stderr: "",
    });
  });
});

describe("criterion 4 (e): a file already at the pack's path", () => {
  async function placed(bytes?: string) {
    const root = await openRun();
    const { body } = await jsonWith(BUILDERS, root, argv("a", null));
    const file = packPath(body.data.id);
    mkdirSync(path.join(root, path.dirname(file)));
    writeFileSync(path.join(root, file), bytes ?? String(body.data.pack));
    recordHandEdit(root, file);
    return { root, file };
  }

  it.each(["other bytes\n", "", "x".repeat(5000)])(
    "other bytes (case %#): 1 FILE_IMMUTABLE, nothing written",
    async (bytes) => {
      const { root, file } = await placed(bytes);
      const body = await refused(root, argv("a"));
      expect(body.errors[0]).toMatchObject({ code: "FILE_IMMUTABLE", file });
      expect(body.data).toEqual({});
      expect(roles(root)).toEqual([]);
    },
  );

  it("the pack's own bytes: the entry is added and the file is not in the change set", async () => {
    const { root } = await placed();
    expect((await store(root, "a")).code).toBe(0);
    expect(roles(root)).toHaveLength(1);
    expect(lastFiles(root)).toEqual([`write ${MANIFEST}`]);
  });
});

describe("criterion 13: RUN_NOT_FOUND", () => {
  const fault = {
    code: "RUN_NOT_FOUND",
    message: "the book has no run with this id",
    field: "run",
    hint: "list the runs with capdesk run status",
  };

  it("a well-formed id with no run", async () => {
    const body = await refused(await openRun(), argv("a", "0002-status"));
    expect(body.errors).toEqual([fault]);
    expect(body.data).toEqual({ run: "0002-status" });
  });

  it.each(["../x", "0001-other", "1-status"])(
    "the malformed id %s touches no path built from it",
    async (id) => {
      const root = await openRun();
      const was = snapshot(root);
      rec.calls = [];
      rec.on = true;
      let r;
      try {
        r = await jsonWith(BUILDERS, root, argv("a", id));
      } finally {
        rec.on = false;
      }
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual([fault]);
      expect(r.body.data).toEqual({ run: id });
      expect(rec.calls.length).toBeGreaterThan(0);
      const built = [path.join(root, "runs", id), `${root}/runs/${id}`];
      expect(
        rec.calls.filter((c) => built.some((b) => c.startsWith(b))),
      ).toEqual([]);
      expect(snapshot(root)).toEqual(was);
    },
  );
});

describe("criterion 14: a run that is not open, or cannot be read", () => {
  const notOpen = {
    code: "RUN_NOT_OPEN",
    message: "the run is not open",
    field: "run",
    hint: "start a new run with capdesk run start",
  };

  it("a finished run, for a known and an unknown role", async () => {
    const root = await openRun();
    expect((await runJson(root, "run", "finish", RUN)).code).toBe(0);
    for (const role of [ROLE, "nobody"]) {
      const body = await refused(root, argv("a", RUN, role));
      expect(body.errors).toEqual([notOpen]);
      expect(body.data).toEqual({ run: RUN });
    }
  });

  it("an abandoned run", async () => {
    const root = await openRun();
    const m = readManifest(root, RUN);
    if (!m.ok) throw new Error("read");
    writeFileSync(
      path.join(root, MANIFEST),
      manifestText({ ...m.manifest, status: "abandoned" }),
    );
    recordHandEdit(root, MANIFEST);
    expect((await refused(root, argv("a"))).errors).toEqual([notOpen]);
  });

  it("a manifest that is not valid YAML: the reader's 1 FILE_MODIFIED", async () => {
    const root = await openRun();
    writeFileSync(path.join(root, MANIFEST), "run: [\n");
    recordHandEdit(root, MANIFEST);
    expect((await refused(root, argv("a"))).errors[0]).toMatchObject({
      code: "FILE_MODIFIED",
      file: MANIFEST,
      message: "the run manifest is not valid YAML",
    });
  });
});

describe("criterion 16: the manifest write check", () => {
  it("over the byte limit: 1 VERSION_TOO_LARGE, no pack; at a limit above it, stored", async () => {
    const root = await openRun();
    const maxBytes = read(root, MANIFEST).length + 10;
    const body = await refused(root, argv("a"), {
      limits: { maxBytes, parseWorkBudget: 135168000 },
    });
    expect(body.errors).toEqual([
      {
        code: "VERSION_TOO_LARGE",
        message: `the new run manifest would be larger than ${String(maxBytes)} bytes`,
        hint: "a run manifest holds one run's records; finish or abandon this run and start a new one",
      },
    ]);
    expect(body.data).toEqual({});
    const ok = await jsonWith(BUILDERS, root, argv("a"), {
      limits: { maxBytes: maxBytes + 1000, parseWorkBudget: 135168000 },
    });
    expect(ok.code).toBe(0);
  });
});
