// CAP-025 at the node:fs seam: criterion 5 (run finish opens no stored artifact),
// the seam half of criterion 11, criterion 15 (an unlistable `runs/`) and criterion
// 20 (RUN_OPEN reads the latest run only). node:fs is wrapped as in
// run-seams.test.ts: the step 2a scan lists and opens the book too, so its own
// calls are measured on a solo scan, and a command's calls are compared with them.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  on: false,
  listed: [] as string[],
  opened: [] as string[],
  /** One listing changed, after `pass` unchanged listings of `path`. */
  listing: undefined as
    | { path: string; pass: number; errno: string }
    | { path: string; pass: number; extra: string }
    | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const { join } = await import("node:path");
  const wrapped = {
    ...real,
    readdirSync: ((p: string, ...rest: unknown[]) => {
      const key = String(p);
      if (rec.on) rec.listed.push(key);
      const names = (real.readdirSync as (...a: unknown[]) => unknown)(
        p,
        ...rest,
      );
      const f = rec.listing;
      if (f === undefined || f.path !== key) return names;
      if (f.pass > 0) {
        f.pass -= 1;
        return names;
      }
      if ("errno" in f) {
        throw Object.assign(new Error(`forged ${f.errno} '${key}'`), {
          code: f.errno,
        });
      }
      return [...(names as string[]), f.extra];
    }) as RealFs["readdirSync"],
    openSync: ((p: string, ...rest: unknown[]) => {
      if (rec.on) rec.opened.push(String(p));
      return (real.openSync as (...a: unknown[]) => number)(p, ...rest);
    }) as RealFs["openSync"],
    // The injected name has an lstat too: the kind of `runs/` itself.
    lstatSync: ((p: string, ...rest: unknown[]) => {
      const f = rec.listing;
      const at =
        f !== undefined && "extra" in f && String(p) === join(f.path, f.extra)
          ? f.path
          : p;
      return (real.lstatSync as (...a: unknown[]) => unknown)(at, ...rest);
    }) as RealFs["lstatSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { outOfBandScan } = await import("../../src/core/book/doctor.js");
const { makeBook, NOW, snapshot } = await import("../helpers/book.js");
const { ID, openBook, plantOpenRun, SETUP, setupBook } =
  await import("../helpers/cap025.js");
const { testWrite } = await import("../helpers/doctor.js");
const { manifestOf, refused, runJson, start } =
  await import("../helpers/run-book.js");

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const START = [
  "run",
  "start",
  "--workflow",
  "status",
  "--dispatch",
  "role-load",
];
const manifest = (id: string) => `runs/${id}/manifest.yaml`;

beforeEach(() => {
  rec.on = false;
  rec.listing = undefined;
});

/** The listings and opens of `fn`. */
async function recorded<T>(fn: () => T | Promise<T>) {
  rec.listed = [];
  rec.opened = [];
  rec.on = true;
  try {
    const out = await fn();
    return { out, listed: [...rec.listed], opened: [...rec.opened] };
  } finally {
    rec.on = false;
  }
}

/** `xs` minus `scan`'s calls, one for one: the command's own calls. */
function beyond(xs: string[], scan: string[]): string[] {
  const left = [...scan];
  return xs.filter((x) => {
    const i = left.indexOf(x);
    if (i === -1) return true;
    left.splice(i, 1);
    return false;
  });
}

/** The command's own book listings and opens under `dirs`, book-relative. */
async function ownCalls(root: string, dirs: string[], ...argv: string[]) {
  const scan = await recorded(() => outOfBandScan(root));
  const cmd = await recorded(() => runJson(root, ...argv));
  const rel = (xs: string[]) =>
    xs
      .map((x) => path.relative(root, x))
      .filter((x) => dirs.some((d) => x === d || x.startsWith(`${d}/`)));
  return {
    ...cmd.out,
    listed: rel(beyond(cmd.listed, scan.listed)),
    opened: rel(beyond(cmd.opened, scan.opened)),
  };
}

type Change = { errno: string } | { extra: string };
/** Changes the command's own listing of `runs/`, once the scan's have passed. */
async function armRuns(root: string, change: Change) {
  const key = path.join(root, "runs");
  const scan = await recorded(() => outOfBandScan(root));
  const pass = scan.listed.filter((p) => p === key).length;
  rec.listing = { path: key, pass, ...change };
}

describe("criterion 5: a setup run whose only verdict is on the proposals", () => {
  it("run finish gives finished, and opens no book content but the manifest", async () => {
    const root = await setupBook();
    const id = "0001-setup";
    const m = manifestOf(root, id) as {
      artifacts: { hash: string }[];
      verdicts: { items: { id: string }[] }[];
    };
    expect(m.artifacts).toHaveLength(3);
    expect(m.artifacts.map((a) => a.hash)).toEqual(
      m.verdicts[0]?.items.map((i) => i.id.split("@")[1]),
    );
    const r = await ownCalls(
      root,
      ["runs", "reports", ...SETUP.map(([file]) => file)],
      ...["run", "finish", id],
    );
    expect(r.code).toBe(0);
    expect(r.body.data.status).toBe("finished");
    const temp = new RegExp(
      `^runs/${id}/\\.manifest\\.yaml\\.\\d+\\.capdesk-tmp$`,
    );
    expect(r.opened.filter((p) => !temp.test(p))).toEqual([manifest(id)]);
    expect(manifestOf(root, id)).toMatchObject({
      status: "finished",
      outcome_reasons: [],
    });
  });
});

describe("criterion 11: a malformed id touches no path built from it", () => {
  it.each(["../x", "0001-other", "1-status"])(
    "run abandon %s: RUN_NOT_FOUND, 0 opens and 0 listings beyond the scan's",
    async (id) => {
      const root = await openBook();
      const was = snapshot(root);
      const r = await ownCalls(root, ["runs", "x"], "run", "abandon", id);
      expect(r.code).toBe(2);
      expect(r.body.errors.map((e) => e.code)).toEqual(["RUN_NOT_FOUND"]);
      expect(r.listed).toEqual([]);
      expect(r.opened).toEqual([]);
      expect(snapshot(root)).toEqual(was);
    },
  );
});

describe("criterion 15: runs/ cannot be listed", () => {
  it("EIO: exactly 1 FILE_MODIFIED file runs, no RUN_OPEN, the book unchanged", async () => {
    const want = {
      code: "FILE_MODIFIED",
      message: "the directory cannot be listed (EIO)",
      file: "runs",
      hint: HINT,
    };
    const root = await openBook();
    await runJson(root, "run", "finish", ID);
    const was = snapshot(root);
    await armRuns(root, { errno: "EIO" });
    const r = await runJson(root, ...START);
    rec.listing = undefined;
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([want]);
    expect(snapshot(root)).toEqual(was);
  });

  it("decision 12: the listing comes before DISPATCH_REQUIRED", async () => {
    const root = makeBook("auto");
    await armRuns(root, { errno: "EIO" });
    const r = await runJson(root, ...START.slice(0, 4));
    expect(r.body.errors.map((e) => e.file)).toEqual(["runs"]);
  });
});

describe("criterion 20: RUN_OPEN reads the latest run only", () => {
  /** 0001-status and 0002-status, both open. */
  async function twoOpen(): Promise<string> {
    const root = await openBook();
    plantOpenRun(root, "0002-status");
    return root;
  }
  const BAD = "run: [\n";
  // The one listing of `runs/`, then the parents the reader lists to find its file.
  const LISTED = ["runs", "runs", "runs/0002-status"];

  it("two open runs: RUN_OPEN names 0002, with 1 manifest read", async () => {
    const root = await twoOpen();
    const was = snapshot(root);
    const r = await ownCalls(root, ["runs"], ...START);
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => e.code)).toEqual(["RUN_OPEN"]);
    expect(r.body.data.run).toBe("0002-status");
    expect(r.listed).toEqual(LISTED);
    expect(r.opened).toEqual([manifest("0002-status")]);
    expect(snapshot(root)).toEqual(was);
  });

  it("0002 finished and 0001 damaged: exit 0, 0003-status, the same listings", async () => {
    const root = await twoOpen();
    await runJson(root, "run", "finish", "0002-status");
    testWrite(root, { [manifest("0001-status")]: BAD });
    const r = await ownCalls(root, ["runs"], ...START);
    expect(r.code).toBe(0);
    expect(r.body.data.run).toBe("0003-status");
    expect(r.listed).toEqual(LISTED);
  });

  it("0002 damaged: exactly its FILE_MODIFIED, no RUN_OPEN, the book unchanged", async () => {
    const root = await twoOpen();
    testWrite(root, { [manifest("0002-status")]: BAD });
    const body = await refused(root, ...START);
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the run manifest is not valid YAML",
        file: manifest("0002-status"),
        hint: HINT,
      },
    ]);
    expect(body.data).toEqual({});
  });

  it("an injected 0003-x beside an open 0002-status is skipped: RUN_OPEN names 0002", async () => {
    const root = await twoOpen();
    await armRuns(root, { extra: "0003-x" });
    const r = await runJson(root, ...START);
    expect(r.body.errors.map((e) => e.code)).toEqual(["RUN_OPEN"]);
    expect(r.body.data.run).toBe("0002-status");
  });

  it("control: the injected name is listed, so after the finish the next run is 0004", async () => {
    const root = await twoOpen();
    await runJson(root, "run", "finish", "0002-status");
    await armRuns(root, { extra: "0003-x" });
    expect((await start(root)).body.data.run).toBe("0004-status");
  });

  /** Makes each folder by hand, empty, as `mkdir` or a stopped write leaves it. */
  const folders = (root: string, ...names: string[]) => {
    for (const n of names) {
      mkdirSync(path.join(root, "runs", n), { recursive: true });
    }
  };

  it.each([
    [["0002-status"]],
    [["0001-update"]],
    [["9999-status"]],
    [["0002-status", "0003-setup", "0004-update", "0005-status", "0007-x"]],
    [["0002-status/proposals"]],
  ])(
    "S25-1: an open 0001-status under %j with no manifest: RUN_OPEN names 0001, 1 manifest read",
    async (names) => {
      const root = await openBook();
      folders(root, ...names);
      const was = snapshot(root);
      const r = await ownCalls(root, ["runs"], ...START);
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual([
        {
          code: "RUN_OPEN",
          message: "a run is already open in this book",
          hint: "capdesk run abandon <id>",
        },
      ]);
      expect(r.body.data).toEqual({ run: ID, started_at: NOW });
      expect(r.opened).toEqual([manifest(ID)]);
      expect(snapshot(root)).toEqual(was);
    },
  );

  it("S25-1: a finished 0001 under empty 0002 and 0003: exit 0, 0004-status", async () => {
    const root = await openBook();
    await runJson(root, "run", "finish", ID);
    folders(root, "0002-status", "0003-status");
    expect((await start(root)).body.data.run).toBe("0004-status");
  });

  it("S25-1: only empty folders 0001 and 0002: exit 0, 0003-status, no manifest read", async () => {
    const root = makeBook();
    folders(root, "0001-status", "0002-status");
    const r = await ownCalls(root, ["runs"], ...START);
    expect(r.code).toBe(0);
    expect(r.body.data.run).toBe("0003-status");
    expect(r.opened.filter((p) => p.endsWith("/manifest.yaml"))).toEqual([]);
  });

  it("S25-1: an open 0002-status above an empty 0001-status: RUN_OPEN names 0002", async () => {
    const root = makeBook();
    folders(root, "0001-status");
    expect((await start(root)).body.data.run).toBe("0002-status");
    const body = await refused(root, ...START);
    expect(body.errors.map((e) => e.code)).toEqual(["RUN_OPEN"]);
    expect(body.data.run).toBe("0002-status");
  });

  it("S25-1: a directory at 0002-status/manifest.yaml over an open 0001: exactly its FILE_MODIFIED", async () => {
    const root = await openBook();
    folders(root, "0002-status/manifest.yaml");
    const body = await refused(root, ...START);
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the run manifest is not a regular file",
        file: manifest("0002-status"),
        hint: HINT,
      },
    ]);
  });

  it("S25-1: a damaged 0002 under an empty 0003: exactly its FILE_MODIFIED, the open 0001 not read", async () => {
    const root = await twoOpen();
    testWrite(root, { [manifest("0002-status")]: BAD });
    folders(root, "0003-status");
    const was = snapshot(root);
    const r = await ownCalls(root, ["runs"], ...START);
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", manifest("0002-status")],
    ]);
    expect(r.opened).toEqual([manifest("0002-status")]);
    expect(snapshot(root)).toEqual(was);
  });

  it("decision 12's residual: a closed 0002 under an empty 0003 ends the search, the older open 0001 not read", async () => {
    const root = await twoOpen();
    await runJson(root, "run", "finish", "0002-status");
    folders(root, "0003-status");
    const r = await ownCalls(root, ["runs"], ...START);
    expect(r.code).toBe(0);
    expect(r.body.data.run).toBe("0004-status");
    expect(r.opened.filter((p) => p.endsWith("/manifest.yaml"))).toEqual([
      manifest("0002-status"),
    ]);
  });

  it("S25-1: after the abandon of the run under an empty folder, run start goes on", async () => {
    const root = await openBook();
    folders(root, "0002-status");
    expect((await runJson(root, "run", "abandon", ID)).code).toBe(0);
    expect((await start(root)).body.data.run).toBe("0003-status");
  });

  it("a latest run folder with no manifest names no run: run start goes on", async () => {
    const root = await openBook();
    await runJson(root, "run", "finish", ID);
    mkdirSync(path.join(root, "runs/0002-status"));
    expect((await start(root)).body.data.run).toBe("0003-status");
  });
});
