// CAP-025: one open run, `run abandon` and the finish outcome, through run() with
// DEFAULT_COMMANDS (criteria 1, 3, 4, 6 to 14, 16 to 18 and 21 to 23; ADR-0030
// decisions 10 to 14). Criteria 5, 11 (the seam), 15 and 20 are in
// cap025-seams.test.ts, criterion 19 in run-heap.test.ts. Every refusal carries the
// NFR-10 compare. Damaged manifests are written with their ledger entry.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run } from "../../src/cli/main.js";
import { abandonRun, finishRun } from "../../src/core/run/commands.js";
import {
  manifestText,
  readManifest,
  type ManifestLimits,
} from "../../src/core/run/manifest.js";
import { ledger, makeBook, NOW, snapshot, tempDir } from "../helpers/book.js";
import {
  add,
  ctx,
  FAIL_REASONS,
  failingBook,
  ID,
  MANIFEST,
  openBook,
  PACK,
  rewrite,
  setupBook,
  store,
  verdictOn,
} from "../helpers/cap025.js";
import { testWrite } from "../helpers/doctor.js";
import {
  io,
  manifestOf,
  refused,
  runJson,
  start,
} from "../helpers/run-book.js";

const codes = (ps: { code: string }[]) => ps.map((p) => p.code);
const START = ["run", "start", "--workflow", "status"];
const ROLE = [...START, "--dispatch", "role-load"];
const runOpen = {
  code: "RUN_OPEN",
  message: "a run is already open in this book",
  hint: "capdesk run abandon <id>",
};
const NOT_OPEN = {
  code: "RUN_NOT_OPEN",
  message: "the run is not open",
  field: "id",
  hint: "start a new run with capdesk run start",
};
const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const SCHEMA_FAULT = {
  code: "FILE_MODIFIED",
  message: "the run manifest does not fit the manifest schema",
  file: MANIFEST,
  hint: HINT,
};
const textOf = (root: string, file = MANIFEST) =>
  readFileSync(path.join(root, file), "utf8");
const OUTCOME = [{ artifact: PACK, verdict: "FAIL", reasons: FAIL_REASONS }];

describe("criteria 1 and 8: run start while a run is open", () => {
  it("criterion 1: exit 2, exactly RUN_OPEN naming the open run, the book unchanged", async () => {
    const root = await openBook();
    const body = await refused(root, ...ROLE);
    expect(body.errors).toEqual([runOpen]);
    expect(body.data).toEqual({ run: ID, started_at: NOW });
  });

  it("criterion 8: config auto, no --dispatch: RUN_OPEN alone; after the abandon, DISPATCH_REQUIRED alone", async () => {
    const root = makeBook("auto");
    await start(root);
    const body = await refused(root, ...START);
    expect(body.errors).toEqual([runOpen]);
    expect(body.data.run).toBe(ID);
    expect((await runJson(root, "run", "abandon", ID)).code).toBe(0);
    expect(codes((await refused(root, ...START)).errors)).toEqual([
      "DISPATCH_REQUIRED",
    ]);
  });
});

describe("criteria 3, 14 and 16: run abandon", () => {
  it("records the reason, keeps the artifact, adds 1 ledger entry with the run id, and a new run starts", async () => {
    const root = await openBook();
    store(root, ID, PACK, "status-pack", "# Status\n");
    const entries = ledger(root).length;
    const r = await runJson(
      root,
      ...["run", "abandon", ID, "--reason", "agent crashed"],
    );
    expect(r.code).toBe(0);
    expect(r.body.data).toEqual({
      run: ID,
      status: "abandoned",
      finished_at: NOW,
    });
    expect(textOf(root, PACK)).toBe("# Status\n");
    expect(ledger(root).length).toBe(entries + 1);
    expect(ledger(root).at(-1)).toMatchObject({
      command: "run abandon",
      run: ID,
      files: [{ op: "write", path: MANIFEST }],
    });
    const read = readManifest(root, ID);
    if (!read.ok) throw new Error("read");
    expect(read.manifest).toMatchObject({
      status: "abandoned",
      finished_at: NOW,
      reason: "agent crashed",
      outcome_reasons: [],
    });
    expect(read.manifest.artifacts).toHaveLength(1);
    const st = await runJson(root, "run", "status", ID);
    expect(st.code).toBe(0);
    expect(st.body.data).toMatchObject({
      status: "abandoned",
      reason: "agent crashed",
      outcome_reasons: [],
    });
    const next = await start(root);
    expect(next.code).toBe(0);
    expect(next.body.data.run).toBe("0002-status");
  });

  it("with no --reason the reason is null; text mode prints the run and its status", async () => {
    const root = await openBook();
    const r = await run(["run", "abandon", ID, "--book", root], io);
    expect(r.code).toBe(0);
    expect(r.stdout).toBe(`run: ${ID}\nstatus: abandoned\n`);
    expect(manifestOf(root, ID).reason).toBe(null);
  });

  it("criterion 9: U+202E, U+200B and U+0085 are escaped and read back exactly; NO is double-quoted", async () => {
    const reason = "a\u202Eb\u200Bc\u0085d";
    const one = await openBook();
    const r = await runJson(one, "run", "abandon", ID, "--reason", reason);
    expect(r.code).toBe(0);
    for (const cp of ["\u202E", "\u200B", "\u0085"]) {
      expect(textOf(one)).not.toContain(cp);
    }
    expect(manifestOf(one, ID).reason).toBe(reason);
    const two = await openBook();
    await runJson(two, "run", "abandon", ID, "--reason", "NO");
    expect(textOf(two)).toContain('"reason": "NO"\n');
    expect(manifestOf(two, ID).reason).toBe("NO");
  });
});

describe("criteria 4, 6, 14 and 21: the finish outcome", () => {
  it("criteria 4 and 14: the latest verdict a FAIL: exit 0, failed with its reasons, and run status gives them", async () => {
    const root = await failingBook();
    const fin = await runJson(root, "run", "finish", ID);
    expect(fin.code).toBe(0);
    expect(fin.body.data).toEqual({
      run: ID,
      status: "failed",
      finished_at: NOW,
    });
    expect(manifestOf(root, ID)).toMatchObject({
      status: "failed",
      finished_at: NOW,
      outcome_reasons: OUTCOME,
      reason: null,
    });
    const st = await runJson(root, "run", "status", ID);
    expect(st.code).toBe(0);
    expect(st.body.data).toMatchObject({
      status: "failed",
      outcome_reasons: OUTCOME,
      reason: null,
      verified_artifact: false,
    });
  });

  it("a later PASS on the pack: finished with no reasons", async () => {
    const root = await failingBook();
    add(root, ID, "verdicts", verdictOn(PACK, "PASS"));
    expect((await runJson(root, "run", "finish", ID)).body.data.status).toBe(
      "finished",
    );
    expect(manifestOf(root, ID).outcome_reasons).toEqual([]);
  });

  it("criterion 6: one artifact's bytes differ from its proposal: failed, naming only that artifact", async () => {
    const changed = "reports/strategy-digest/d.md";
    const root = await setupBook(changed);
    expect((await runJson(root, "run", "finish", "0001-setup")).code).toBe(0);
    expect(manifestOf(root, "0001-setup")).toMatchObject({
      status: "failed",
      outcome_reasons: [{ artifact: changed, verdict: null, reasons: [] }],
    });
  });

  it("criterion 21: only the items hash half matches: run status says verified_artifact true", async () => {
    const root = await setupBook();
    await runJson(root, "run", "finish", "0001-setup");
    const st = await runJson(root, "run", "status", "0001-setup");
    expect(st.code).toBe(0);
    expect(st.body.data).toMatchObject({
      status: "finished",
      verified_artifact: true,
    });
  });
});

describe("criterion 7: a pending hand edit refuses every run write", () => {
  it("start, finish and abandon give OUT_OF_BAND_PENDING; after the adopt, RUN_OPEN and a finish", async () => {
    const root = await openBook();
    testWrite(root, { "strategy.md": "# Strategy\n" });
    writeFileSync(path.join(root, "strategy.md"), "# Strategy, edited\n");
    for (const argv of [ROLE, ["run", "finish", ID], ["run", "abandon", ID]]) {
      const body = await refused(root, ...argv);
      expect(codes(body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
      expect(body.errors.map((e) => e.file)).toEqual(["strategy.md"]);
      expect(manifestOf(root, ID).status).toBe("open");
    }
    const adopt = await runJson(
      root,
      ...["ledger", "adopt", "strategy.md", "--approval", "yes, my edit"],
    );
    expect(adopt.code).toBe(0);
    expect(codes((await refused(root, ...ROLE)).errors)).toEqual(["RUN_OPEN"]);
    expect((await runJson(root, "run", "finish", ID)).code).toBe(0);
  });
});

describe("criteria 10 and 17: finish and abandon on a run that is not open", () => {
  const closed: [string, () => Promise<string>][] = [
    [
      "finished",
      async () => {
        const root = await openBook();
        await runJson(root, "run", "finish", ID);
        return root;
      },
    ],
    [
      "failed",
      async () => {
        const root = await failingBook();
        await runJson(root, "run", "finish", ID);
        return root;
      },
    ],
    [
      "abandoned",
      async () => {
        const root = await openBook();
        await runJson(root, "run", "abandon", ID, "--reason", "agent crashed");
        return root;
      },
    ],
  ];
  it.each(closed)(
    "%s: exactly RUN_NOT_OPEN, field id, the manifest and the ledger unchanged",
    async (status, make) => {
      const root = await make();
      expect(manifestOf(root, ID).status).toBe(status);
      const was = textOf(root);
      const entries = ledger(root);
      for (const argv of [
        ["run", "finish", ID],
        ["run", "abandon", ID, "--reason", "again"],
      ]) {
        const body = await refused(root, ...argv);
        expect(body.errors).toEqual([NOT_OPEN]);
        expect(body.data).toEqual({ run: ID });
        expect(textOf(root)).toBe(was);
        expect(ledger(root)).toEqual(entries);
      }
    },
  );
});

describe("criterion 11: run abandon on a run that is not there, or is damaged", () => {
  it.each(["0002-status", "../x", "0001-other", "1-status"])(
    "%s: exactly RUN_NOT_FOUND, the book unchanged",
    async (id) => {
      const root = await openBook();
      const body = await refused(root, "run", "abandon", id);
      expect(body.errors).toEqual([
        {
          code: "RUN_NOT_FOUND",
          message: "the book has no run with this id",
          field: "id",
          hint: "list the runs with capdesk run status",
        },
      ]);
      expect(body.data).toEqual({ run: id });
    },
  );

  it("a ledgered manifest that is not YAML: exactly 1 FILE_MODIFIED", async () => {
    const root = await openBook();
    testWrite(root, { [MANIFEST]: "run: [\n" });
    const body = await refused(root, "run", "abandon", ID);
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the run manifest is not valid YAML",
        file: MANIFEST,
        hint: HINT,
      },
    ]);
  });
});

/** `run finish` and `run abandon` through run(), with smaller write-check limits. */
async function limited(
  root: string,
  what: "finish" | "abandon",
  limits: ManifestLimits,
) {
  const spec: CommandSpec = {
    name: `run ${what}`,
    summary: "a closing write with test limits",
    takesAsOf: false,
    opensBook: true,
    mutates: true,
    options: {},
    positionals: { min: 0, max: 0 },
    run: (args) =>
      what === "finish"
        ? finishRun(args.book, args.asOf, ctx("run finish"), ID, { limits })
        : abandonRun(args.book, args.asOf, ctx("run abandon"), ID, null, {
            limits,
          }),
    text: () => "",
  };
  const r = await run(["run", what, "--book", root, "--json"], io, [spec]);
  return {
    code: r.code,
    body: JSON.parse(r.stdout) as {
      errors: Record<string, unknown>[];
      data: unknown;
    },
  };
}

const tooLarge = (max: number) => ({
  code: "VERSION_TOO_LARGE",
  message: `the new run manifest would be larger than ${String(max)} bytes`,
  hint: "a run manifest holds one run's records; finish or abandon this run and start a new one",
});

describe("criteria 12 and 13: the full tier of a closing write", () => {
  /** The size of the manifest `run abandon` builds from `root`'s open run. */
  function abandonedSize(root: string): number {
    const read = readManifest(root, ID);
    if (!read.ok) throw new Error("read");
    return Buffer.byteLength(
      manifestText({
        ...read.manifest,
        status: "abandoned",
        finished_at: NOW,
      }),
    );
  }

  it("criterion 12: run abandon one byte over the limit: exit 2, exactly VERSION_TOO_LARGE, the run open", async () => {
    const root = await openBook();
    const maxBytes = abandonedSize(root) - 1;
    const was = { book: snapshot(root), ledger: ledger(root) };
    const r = await limited(root, "abandon", {
      maxBytes,
      parseWorkBudget: 1e6,
    });
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([tooLarge(maxBytes)]);
    expect(r.body.data).toEqual({});
    expect({ book: snapshot(root), ledger: ledger(root) }).toEqual(was);
    expect(manifestOf(root, ID).status).toBe("open");
  });

  it("criterion 13: the failed outcome does not fit: run finish is refused and the run stays open; run abandon closes it", async () => {
    const root = await failingBook(["x".repeat(2000)]);
    // F is exactly what the abandoned manifest needs; the stored one is under it.
    const limits = { maxBytes: abandonedSize(root), parseWorkBudget: 1e6 };
    expect(Buffer.byteLength(textOf(root))).toBeLessThan(limits.maxBytes);
    const was = { book: snapshot(root), ledger: ledger(root) };
    const fin = await limited(root, "finish", limits);
    expect(fin.code).toBe(2);
    expect(fin.body.errors).toEqual([tooLarge(limits.maxBytes)]);
    expect({ book: snapshot(root), ledger: ledger(root) }).toEqual(was);
    expect(manifestOf(root, ID).status).toBe("open");
    const ab = await limited(root, "abandon", limits);
    expect(ab.code).toBe(0);
    expect(manifestOf(root, ID).status).toBe("abandoned");
    expect(ledger(root).length).toBe(was.ledger.length + 1);
    expect(ledger(root).at(-1)?.run).toBe(ID);
  });
});

describe("criterion 18: --reason is checked before the book is opened", () => {
  const usage = (message: string) => ({
    code: "FLAG_VALUE_INVALID",
    message,
    field: "reason",
    hint: "give a reason of 1 to 4096 bytes of text, or leave out --reason",
  });
  it.each([
    ["a\uD800", "the reason holds an unpaired surrogate"],
    ["x".repeat(4097), "the reason is longer than 4096 bytes"],
    // 1366 characters of 3 bytes: the limit counts UTF-8 bytes, not characters.
    ["€".repeat(1366), "the reason is longer than 4096 bytes"],
  ])("%#: exactly 1 FLAG_VALUE_INVALID with the hint", async (reason, msg) => {
    const root = await openBook();
    const body = await refused(root, "run", "abandon", ID, "--reason", reason);
    expect(body.errors).toEqual([usage(msg)]);
  });

  it("4096 bytes is accepted", async () => {
    const root = await openBook();
    const reason = "x".repeat(4096);
    const r = await runJson(root, "run", "abandon", ID, "--reason", reason);
    expect(r.code).toBe(0);
    expect(manifestOf(root, ID).reason).toBe(reason);
  });

  it.each([[["--reason", ""]], [["--reason="]]])(
    "the empty value %j: the empty-value error every string flag gets, alone and with no hint",
    async (flag) => {
      const root = await openBook();
      const body = await refused(root, "run", "abandon", ID, ...flag);
      expect(body.errors).toEqual([
        {
          code: "FLAG_VALUE_INVALID",
          message: "--reason needs a non-empty value",
          field: "reason",
        },
      ]);
    },
  );

  it("a lone surrogate in a directory that is not a book: the same single error", async () => {
    const dir = tempDir();
    const r = await runJson(dir, "run", "abandon", ID, "--reason", "\uD800");
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([
      usage("the reason holds an unpaired surrogate"),
    ]);
    expect(existsSync(path.join(dir, ".capdesk"))).toBe(false);
  });
});

describe("criterion 22: a manifest without the close fields", () => {
  it("reads as [] and null, and run finish writes both keys", async () => {
    const root = await openBook();
    rewrite(root, ID, (t) =>
      t.replace('"outcome_reasons":\n  []\n"reason": null\n', ""),
    );
    const st = await runJson(root, "run", "status", ID);
    expect(st.code).toBe(0);
    expect(st.body.data).toMatchObject({ outcome_reasons: [], reason: null });
    expect((await runJson(root, "run", "finish", ID)).code).toBe(0);
    expect(textOf(root)).toContain(
      `"finished_at": "${NOW}"\n"outcome_reasons":\n  []\n"reason": null\n`,
    );
  });

  it("finished with a non-empty outcome_reasons: exactly the schema FILE_MODIFIED", async () => {
    const root = await failingBook();
    await runJson(root, "run", "finish", ID);
    rewrite(root, ID, (t) =>
      t.replace('"status": "failed"', '"status": "finished"'),
    );
    const body = await refused(root, "run", "status", ID);
    expect(body.errors).toEqual([SCHEMA_FAULT]);
  });
});

describe("criterion 23: artifacts[].hash is required", () => {
  const HASH = /\n {4}"hash": "sha256:([0-9a-f]{64})"/;
  it.each([
    ["no hash key", () => ""],
    [
      "64 uppercase hex digits",
      () => `\n    "hash": "sha256:${"A".repeat(64)}"`,
    ],
  ])("%s: exactly the schema FILE_MODIFIED", async (_name, change) => {
    const root = await openBook();
    store(root, ID, PACK, "status-pack", "# Status\n");
    rewrite(root, ID, (t) => t.replace(HASH, change));
    const body = await refused(root, "run", "status", ID);
    expect(body.errors).toEqual([SCHEMA_FAULT]);
  });

  it("64 lowercase hex digits: exit 0", async () => {
    const root = await openBook();
    store(root, ID, PACK, "status-pack", "# Status\n");
    rewrite(root, ID, (t) =>
      t.replace(HASH, `\n    "hash": "sha256:${"a".repeat(64)}"`),
    );
    expect((await runJson(root, "run", "status", ID)).code).toBe(0);
  });
});
