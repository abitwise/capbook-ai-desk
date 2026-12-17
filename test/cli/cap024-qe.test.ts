// QE break tests for CAP-024 (run start, run finish, run status; ADR-0030
// decisions 4 to 9), through run() with DEFAULT_COMMANDS unless named. They
// cover what the engineer's files leave open: a really missing `runs/`, run
// numbers past 9999 and the list order, near-miss ids, the profile and usage
// rules on the two new id commands, step 2a on a hand-edited or hand-deleted
// manifest, the selection id on the example book (FX and a USD holding), and
// `verified_artifact` (ADR-0021 decision 6, path half). Every refusal carries the
// NFR-10 compare. Synthetic data only.
import {
  mkdirSync,
  readFileSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { addToRun } from "../../src/core/run/commands.js";
import { HOST, ledger, makeBook, NOW, snapshot } from "../helpers/book.js";
import { AS_OF, exampleBook } from "../helpers/compute-book.js";
import {
  io,
  manifestOf,
  refused,
  runJson,
  start,
} from "../helpers/run-book.js";

const MANIFEST = "runs/0001-status/manifest.yaml";
const codes = (ps: { code: string }[]) => ps.map((p) => p.code);
const NOT_FOUND = {
  code: "RUN_NOT_FOUND",
  message: "the book has no run with this id",
  field: "id",
  hint: "list the runs with capdesk run status",
};
const ctx = {
  command: "qe add",
  profile: "interactive" as const,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

/** `run start --workflow <w> --dispatch role-load`. */
const startAs = (root: string, workflow: string) =>
  runJson(
    root,
    "run",
    "start",
    "--workflow",
    workflow,
    "--dispatch",
    "role-load",
  );

describe("criterion 16 through the CLI: a runs/ that is really missing", () => {
  it("run status lists none and run start makes 0001-status", async () => {
    const root = makeBook();
    rmdirSync(path.join(root, "runs")); // init's empty folder, not ledgered
    const st = await runJson(root, "run", "status");
    expect(st.code).toBe(0);
    expect(st.body.data).toEqual({ runs: [] });
    expect(st.body.warnings).toEqual([]);
    const r = await start(root);
    expect(r.code).toBe(0);
    expect(r.body.data.run).toBe("0001-status");
    expect(manifestOf(root, "0001-status").status).toBe("open");
  });
});

describe("ADR-0030 decision 4: one number sequence over every kind", () => {
  it("status, update and setup share the sequence", async () => {
    const root = makeBook();
    const got = [];
    for (const w of ["status", "update", "setup"]) {
      const id = (await startAs(root, w)).body.data.run;
      got.push(id);
      await runJson(root, "run", "finish", String(id));
    }
    expect(got).toEqual(["0001-status", "0002-update", "0003-setup"]);
  });

  it("past 9999: the next run is 10000-<w>, listed by number, and it finishes", async () => {
    const root = makeBook();
    await start(root);
    await runJson(root, "run", "finish", "0001-status");
    mkdirSync(path.join(root, "runs/9999-status")); // an empty folder, no manifest
    const r = await start(root);
    expect(r.code).toBe(0);
    expect(r.body.data.run).toBe("10000-status");
    const st = await runJson(root, "run", "status");
    // By number, not code-unit order ("10000" < "9999" as text).
    expect(st.body.data).toEqual({
      runs: ["0001-status", "9999-status", "10000-status"],
    });
    expect((await runJson(root, "run", "finish", "10000-status")).code).toBe(0);
    expect(manifestOf(root, "10000-status").status).toBe("finished");
    // The listed empty folder has no manifest: RUN_NOT_FOUND, nothing written.
    for (const cmd of ["finish", "status"]) {
      const body = await refused(root, "run", cmd, "9999-status");
      expect(body.errors).toEqual([NOT_FOUND]);
      expect(body.data).toEqual({ run: "9999-status" });
    }
  });
});

describe("ADR-0030 decision 5: near-miss ids", () => {
  it.each([
    "0001-status\n",
    " 0001-status",
    "0001-Status",
    "0001-status/",
    "0001-status/manifest.yaml",
    "./0001-status",
    "0001-status/../0001-status",
    "00001-status",
    "0001-status-x",
  ])(
    "%j: run finish and run status give exactly RUN_NOT_FOUND, the book unchanged",
    async (id) => {
      const root = makeBook();
      await start(root);
      for (const cmd of ["finish", "status"]) {
        const body = await refused(root, "run", cmd, id);
        expect(body.errors).toEqual([NOT_FOUND]);
        expect(body.data).toEqual({ run: id });
      }
      expect(manifestOf(root, "0001-status").status).toBe("open");
    },
  );

  it("addToRun with a malformed id: RUN_NOT_FOUND, nothing written", async () => {
    const root = makeBook();
    await start(root);
    const was = snapshot(root);
    const r = addToRun(root, AS_OF, ctx, "../0001-status", "roles", {
      role: "a",
      pack: "p",
      pack_bytes: 0,
      omitted: [],
    });
    expect(r.errors).toEqual([NOT_FOUND]);
    expect(r.data).toEqual({ run: "../0001-status" });
    expect(snapshot(root)).toEqual(was);
  });
});

describe("NFR-04: --profile readonly on the id commands", () => {
  it("run finish is PROFILE_DENIED and writes 0 bytes; run status reads", async () => {
    const root = makeBook();
    await start(root);
    const body = await refused(
      root,
      "--profile",
      "readonly",
      "run",
      "finish",
      "0001-status",
    );
    expect(codes(body.errors)).toEqual(["PROFILE_DENIED"]);
    expect(manifestOf(root, "0001-status").status).toBe("open");
    const was = snapshot(root);
    const one = await runJson(
      root,
      "--profile",
      "readonly",
      "run",
      "status",
      "0001-status",
    );
    expect(one.code).toBe(0);
    expect(one.body.data.status).toBe("open");
    const all = await runJson(root, "--profile", "readonly", "run", "status");
    expect(all.code).toBe(0);
    expect(all.body.data).toEqual({ runs: ["0001-status"] });
    expect(snapshot(root)).toEqual(was);
  });
});

describe("ADR-0007 step 1 on the run commands", () => {
  it.each([
    [["run", "finish"], "ARGUMENT_MISSING"],
    [["run", "finish", "0001-status", "0002-status"], "ARGUMENT_UNEXPECTED"],
    [["run", "status", "0001-status", "0002-status"], "ARGUMENT_UNEXPECTED"],
    [
      ["run", "start", "x", "--workflow", "status", "--dispatch", "role-load"],
      "ARGUMENT_UNEXPECTED",
    ],
    [["run", "finish", "0001-status", "--as-of", AS_OF], "FLAG_NOT_APPLICABLE"],
    [["run", "status", "--as-of", AS_OF], "FLAG_NOT_APPLICABLE"],
  ])("%j: exactly 1 %s, the book unchanged", async (argv, code) => {
    const root = makeBook();
    await start(root);
    const body = await refused(root, ...argv);
    expect(codes(body.errors)).toEqual([code]);
  });

  it.each([
    [["--workflow=", "--dispatch", "role-load"], "workflow"],
    [["--workflow", "status", "--dispatch="], "dispatch"],
    [
      ["--workflow", "status", "--workflow", "../runs", "--dispatch", "spawn"],
      "workflow",
    ],
  ])(
    "run start %j: exactly 1 FLAG_VALUE_INVALID field %s, no runs/ entry",
    async (flags, field) => {
      const root = makeBook();
      const body = await refused(root, "run", "start", ...flags);
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "FLAG_VALUE_INVALID", field }),
      ]);
      expect(JSON.stringify(body.errors)).not.toContain("../runs");
    },
  );
});

describe("scope: step 2a comes first on a run manifest", () => {
  it("a hand edit of the manifest: run finish gives OUT_OF_BAND_PENDING naming it, the run still open", async () => {
    const root = makeBook();
    await start(root, "--harness", "h");
    const file = path.join(root, MANIFEST);
    expect(manifestOf(root, "0001-status").harness).toBe("h");
    // Still a valid manifest; only the ledger does not know it.
    writeFileSync(
      file,
      readFileSync(file, "utf8").replace('"harness": "h"', '"harness": "hand"'),
    );
    const body = await refused(root, "run", "finish", "0001-status");
    expect(codes(body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
    expect(body.errors.map((e) => e.file)).toEqual([MANIFEST]);
    expect(codes(body.errors)).not.toContain("RUN_NOT_FOUND");
    expect(manifestOf(root, "0001-status").status).toBe("open");
  });

  it("a hand delete of the manifest: run finish gives OUT_OF_BAND_PENDING naming it, not RUN_NOT_FOUND", async () => {
    const root = makeBook();
    await start(root);
    rmSync(path.join(root, MANIFEST));
    const body = await refused(root, "run", "finish", "0001-status");
    expect(codes(body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
    expect(body.errors.map((e) => e.file)).toEqual([MANIFEST]);
    expect(codes(body.errors)).not.toContain("RUN_NOT_FOUND");
  });

  it("a hand-placed manifest under runs/: run start gives OUT_OF_BAND_PENDING, no new run", async () => {
    const root = makeBook();
    await start(root);
    mkdirSync(path.join(root, "runs/0005-status"));
    writeFileSync(
      path.join(root, "runs/0005-status/manifest.yaml"),
      '"run": "0005-status"\n',
    );
    const body = await refused(
      root,
      "run",
      "start",
      "--workflow",
      "status",
      "--dispatch",
      "role-load",
    );
    expect(codes(body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
    expect(body.errors.map((e) => e.file)).toEqual([
      "runs/0005-status/manifest.yaml",
    ]);
  });
});

describe("criterion 12 on the example book: FX rates and a USD holding", () => {
  it("run start's prices equals compute's data.inputs.prices, and the id holds an fx entry", async () => {
    const root = exampleBook();
    const c = await runJson(root, "compute", "--as-of", AS_OF);
    expect(c.code).toBe(0);
    const want = (c.body.data.inputs as { prices: string }).prices;
    expect(want).toMatch(/^sha256:[0-9a-f]{64}$/);
    const r = await start(root);
    expect(r.code).toBe(0);
    expect(manifestOf(root, "0001-status").prices).toBe(want);
  });

  it("an as-of before every prices file: the same id as compute's (the empty selection)", async () => {
    const root = exampleBook();
    const early = "2026-01-02";
    const c = await runJson(root, "compute", "--as-of", early);
    const want = (c.body.data.inputs as { prices: string } | undefined)?.prices;
    expect(want).toMatch(/^sha256:[0-9a-f]{64}$/);
    const r = await runJson(
      root,
      "run",
      "start",
      "--workflow",
      "status",
      "--dispatch",
      "role-load",
      "--as-of",
      early,
    );
    expect(r.code).toBe(0);
    expect(manifestOf(root, "0001-status")).toMatchObject({
      as_of: early,
      prices: want,
    });
  });
});

describe("ADR-0021 decision 6, path half: verified_artifact", () => {
  const ART = "reports/status-pack/x.md";
  const verdict = (artifact: string | null, v: "PASS" | "FAIL") => ({
    gate: "status-1",
    artifact,
    items: [],
    verdict: v,
    reasons: [],
    record: "reports/compliance-verdict/v.md",
  });
  const status = async (root: string) =>
    (await runJson(root, "run", "status", "0001-status")).body.data
      .verified_artifact;

  it("true only while the latest verdict naming a stored artifact's path is PASS", async () => {
    const root = makeBook();
    await start(root);
    const add = (field: "artifacts" | "verdicts", entry: unknown) => {
      const r = addToRun(
        root,
        AS_OF,
        ctx,
        "0001-status",
        field,
        entry as never,
      );
      expect(r.ok).toBe(true);
    };
    add("verdicts", verdict(ART, "PASS")); // a verdict with no stored artifact
    expect(await status(root)).toBe(false);
    add("artifacts", {
      path: ART,
      kind: "status-pack",
      role: "a",
      supersedes: null,
      hash: `sha256:${"a".repeat(64)}`,
    });
    expect(await status(root)).toBe(true);
    const t = await run(["run", "status", "0001-status", "--book", root], io);
    expect(t.stdout).toBe(
      "run: 0001-status\nstatus: open\nverified artifact: yes\n",
    );
    add("verdicts", verdict(ART, "FAIL"));
    expect(await status(root)).toBe(false);
    add("verdicts", verdict(null, "PASS"));
    add("verdicts", verdict("reports/status-pack/other.md", "PASS"));
    expect(await status(root)).toBe(false);
    add("verdicts", verdict(ART, "PASS"));
    expect(await status(root)).toBe(true);
    const entries = ledger(root).filter((e) => e.command === "qe add");
    expect(entries).toHaveLength(6);
    expect(entries.every((e) => e.run === "0001-status")).toBe(true);
  });
});
