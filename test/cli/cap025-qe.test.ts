// CAP-025 QE: cases the ticket's own tests leave open, through run(). The times of
// a run are told apart here (the author's fixtures use one time for all), a close
// changes only the close fields, the hostile reasons round-trip, a failed commit
// leaves a run state that the next command answers, and a run closed before CAP-025
// reads and stays closed. Synthetic data only; every fixture file is ledgered.
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { readManifest, type Manifest } from "../../src/core/run/manifest.js";
import { ledger, makeBook, NOW } from "../helpers/book.js";
import {
  add,
  failingBook,
  hashOf,
  ID,
  MANIFEST,
  openBook,
  PACK,
  plantOpenRun,
  rewrite,
  store,
  verdictOn,
} from "../helpers/cap025.js";
import { failingHook } from "../helpers/doctor.js";
import {
  io,
  manifestOf,
  refused,
  runJson,
  start,
  type Envelope,
} from "../helpers/run-book.js";

const LATER = "2026-11-30T08:09:10.000Z";

/** `capdesk <argv> --book <root> --json` at LATER, two days after the run started. */
async function later(root: string, ...argv: string[]) {
  const r = await run([...argv, "--book", root, "--json"], {
    ...io,
    now: new Date(LATER),
  });
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

function manifest(root: string, id = ID): Manifest {
  const read = readManifest(root, id);
  if (!read.ok) throw new Error(`manifest: ${read.errors[0].message}`);
  return read.manifest;
}

describe("the times of a run", () => {
  it("RUN_OPEN gives the open run's started_at, not the time of the refused start", async () => {
    const root = await openBook();
    const r = await later(
      root,
      ...["run", "start", "--workflow", "status", "--dispatch", "role-load"],
    );
    expect(r.code).toBe(2);
    expect(r.body.data).toEqual({ run: ID, started_at: NOW });
  });

  it.each([
    ["finish", "finished"],
    ["abandon", "abandoned"],
  ])(
    "run %s sets finished_at to its own time and keeps started_at",
    async (what, status) => {
      const root = await openBook();
      const r = await later(root, "run", what, ID);
      expect(r.body.data).toEqual({ run: ID, status, finished_at: LATER });
      expect(manifest(root)).toMatchObject({
        started_at: NOW,
        finished_at: LATER,
      });
    },
  );
});

describe("a close changes only the close fields", () => {
  it.each([
    ["finish", "failed", null],
    ["abandon", "abandoned", "stop"],
  ])(
    "run %s keeps every other key and entry of the manifest",
    async (what, status, reason) => {
      const root = await failingBook();
      add(root, ID, "roles", {
        role: "portfolio-analyst",
        pack: "p",
        pack_bytes: 7,
        omitted: ["x"],
      });
      add(root, ID, "proposals", {
        kind: "policy",
        id: "p1",
        path: "runs/0001-status/proposals/p1",
      });
      const was = manifest(root);
      const flag = reason === null ? [] : ["--reason", reason];
      expect((await later(root, "run", what, ID, ...flag)).code).toBe(0);
      const now = manifest(root);
      expect(now).toEqual({
        ...was,
        status,
        finished_at: LATER,
        reason,
        outcome_reasons: now.outcome_reasons,
      });
      expect(now.outcome_reasons).toHaveLength(status === "failed" ? 1 : 0);
    },
  );
});

describe("text mode", () => {
  it("run finish of a finished run (the case E-4b replaced): exit 2, RUN_NOT_OPEN on stderr, nothing on stdout", async () => {
    const root = await openBook();
    await runJson(root, "run", "finish", ID);
    const was = manifest(root);
    const r = await run(["run", "finish", ID, "--book", root], io);
    expect(r).toEqual({
      code: 2,
      stdout: "",
      stderr:
        "capdesk: RUN_NOT_OPEN: the run is not open (field: id)\n  hint: start a new run with capdesk run start\n",
    });
    expect(manifest(root)).toEqual(was);
  });

  it("run finish of a failing run prints status: failed and exits 0", async () => {
    const root = await failingBook();
    const r = await run(["run", "finish", ID, "--book", root], io);
    expect(r).toEqual({
      code: 0,
      stdout: `run: ${ID}\nstatus: failed\n`,
      stderr: "",
    });
  });
});

describe("run start after a closed run", () => {
  it("a failed run is closed: the next start exits 0", async () => {
    const root = await failingBook();
    await runJson(root, "run", "finish", ID);
    expect(manifestOf(root, ID).status).toBe("failed");
    const r = await start(root);
    expect(r.code).toBe(0);
    expect(r.body.data.run).toBe("0002-status");
  });

  it("decision 12 residual: an open run under a closed newer one can still be finished by id", async () => {
    const root = await openBook();
    plantOpenRun(root, "0002-status");
    await runJson(root, "run", "abandon", "0002-status");
    const r = await runJson(root, "run", "finish", ID);
    expect(r.code).toBe(0);
    expect(manifestOf(root, ID).status).toBe("finished");
    expect(manifestOf(root, "0002-status").status).toBe("abandoned");
  });
});

describe("the latest verdict, through run finish", () => {
  const HASH = hashOf("# Status\n");
  const item = (id: string) => [{ kind: "artifact", id }];

  it("a later verdict on another artifact that also lists this one's hash is this one's latest", async () => {
    const root = await openBook();
    store(root, ID, PACK, "status-pack", "# Status\n");
    add(root, ID, "verdicts", verdictOn(PACK, "PASS"));
    add(
      root,
      ID,
      "verdicts",
      verdictOn("reports/other.md", "FAIL", ["late"], item(`x@${HASH}`)),
    );
    await runJson(root, "run", "finish", ID);
    expect(manifest(root)).toMatchObject({
      status: "failed",
      outcome_reasons: [{ artifact: PACK, verdict: "FAIL", reasons: ["late"] }],
    });
  });

  it.each([
    ["the hash not after the last @", `${HASH}@sha256:${"0".repeat(64)}`],
    ["the hash with no @", HASH],
    ["the bare hex", `x@${HASH.slice(7)}`],
  ])("an item id with %s covers nothing", async (_name, id) => {
    const root = await openBook();
    store(root, ID, PACK, "status-pack", "# Status\n");
    add(root, ID, "verdicts", verdictOn(null, "PASS", [], item(id)));
    await runJson(root, "run", "finish", ID);
    expect(manifest(root).outcome_reasons).toEqual([
      { artifact: PACK, verdict: null, reasons: [] },
    ]);
  });

  it("a FAIL with no reasons is still a failed run, with its empty list", async () => {
    const root = await failingBook([]);
    await runJson(root, "run", "finish", ID);
    expect(manifest(root)).toMatchObject({
      status: "failed",
      outcome_reasons: [{ artifact: PACK, verdict: "FAIL", reasons: [] }],
    });
  });

  it("verified_artifact is true when one artifact of two has a PASS", async () => {
    const root = await failingBook();
    store(root, ID, "reports/profile/p.md", "profile", "# P\n");
    add(root, ID, "verdicts", verdictOn("reports/profile/p.md", "PASS"));
    const st = await runJson(root, "run", "status", ID);
    expect(st.body.data.verified_artifact).toBe(true);
    await runJson(root, "run", "finish", ID);
    expect(manifestOf(root, ID).status).toBe("failed");
  });
});

describe("--reason values", () => {
  it.each([
    ["a break-out from the quotes", '"\nstatus: open\n"outcome_reasons": [x]'],
    ["spaces around", "  two spaces around  "],
    ["one space", " "],
    ["CR, LF, tab and NUL", "line\r\nbreak\tand\u0000nul"],
    ["escapes and quotes", "\\u202E \\ 'single' \"double\" # not a comment"],
    ["null", "null"],
    ["document marks", "---\n...\n"],
    ["separators and a CSI", "\uFEFF\u2028\u2029\u009B31m\u001B[31m"],
    ["4096 bytes of surrogate pairs", "\u{1F600}".repeat(1024)],
  ])("%s: kept exactly, and no other key changes", async (_name, reason) => {
    const root = await openBook();
    const was = manifest(root);
    // The = form: a value that starts with -- is refused after a space.
    const r = await runJson(root, "run", "abandon", ID, `--reason=${reason}`);
    expect(r.code).toBe(0);
    expect(manifest(root)).toEqual({
      ...was,
      status: "abandoned",
      finished_at: NOW,
      reason,
    });
  });

  it("--reason=--x is a reason; a repeated flag keeps the last value", async () => {
    const one = await openBook();
    await runJson(one, "run", "abandon", ID, "--reason=--x");
    expect(manifestOf(one, ID).reason).toBe("--x");
    const two = await openBook();
    await runJson(
      two,
      ...["run", "abandon", ID, "--reason", "a", "--reason", "b"],
    );
    expect(manifestOf(two, ID).reason).toBe("b");
  });

  it("a reason with both faults gets the surrogate message alone (decision 14 order)", async () => {
    const root = await openBook();
    const body = await refused(
      root,
      ...["run", "abandon", ID, "--reason", `${"x".repeat(4097)}\uD800`],
    );
    expect(body.errors.map((e) => e.message)).toEqual([
      "the reason holds an unpaired surrogate",
    ]);
  });

  it("run abandon takes one id; run finish takes no --reason", async () => {
    const root = await openBook();
    const two = await refused(root, "run", "abandon", ID, "0002-status");
    expect(two.errors.map((e) => e.code)).toEqual(["ARGUMENT_UNEXPECTED"]);
    const fin = await refused(root, "run", "finish", ID, "--reason", "x");
    expect(fin.errors.map((e) => e.code)).toEqual(["FLAG_UNKNOWN"]);
  });
});

describe("a commit that fails part-way", () => {
  it.each([
    ["finish", "finished"],
    ["abandon", "abandoned"],
  ])(
    "run %s: GIT_FAILED; the run is closed, a retry is RUN_NOT_OPEN, and the next start commits both",
    async (what, status) => {
      const root = await openBook();
      const entries = ledger(root).length;
      const hook = failingHook(root);
      const r = await runJson(root, "run", what, ID);
      expect(r.code).toBe(1);
      expect(r.body.errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
      expect(r.body.data).toEqual({});
      expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
      expect(manifestOf(root, ID).status).toBe(status);
      const again = await refused(root, "run", what, ID);
      expect(again.errors.map((e) => e.code)).toEqual(["RUN_NOT_OPEN"]);
      expect(ledger(root)).toHaveLength(entries + 1);
      rmSync(hook);
      expect((await start(root)).body.data.run).toBe("0002-status");
      const doctor = await run(["doctor", "--book", root, "--json"], io);
      expect(doctor.code).toBe(0);
    },
  );

  it("run start: GIT_FAILED leaves the run open, so a retry is RUN_OPEN naming it, and it can be abandoned", async () => {
    const root = makeBook();
    const hook = failingHook(root);
    expect((await start(root)).code).toBe(1);
    const again = await refused(
      root,
      ...["run", "start", "--workflow", "setup", "--dispatch", "spawn"],
    );
    expect(again.errors.map((e) => e.code)).toEqual(["RUN_OPEN"]);
    expect(again.data.run).toBe(ID);
    rmSync(hook);
    expect((await runJson(root, "run", "abandon", ID)).code).toBe(0);
  });
});

describe("manifests from before CAP-025, and edited ones", () => {
  const CLOSE_KEYS = '"outcome_reasons":\n  []\n"reason": null\n';

  it("a finished run without the close keys reads, stays closed, and lets the next run start", async () => {
    const root = await openBook();
    rewrite(root, ID, (t) =>
      t
        .replace(CLOSE_KEYS, "")
        .replace('"status": "open"', '"status": "finished"')
        .replace('"finished_at": null', `"finished_at": "${NOW}"`),
    );
    const st = await runJson(root, "run", "status", ID);
    expect(st.body.data).toMatchObject({
      status: "finished",
      outcome_reasons: [],
      reason: null,
    });
    for (const what of ["finish", "abandon"]) {
      const body = await refused(root, "run", what, ID);
      expect(body.errors.map((e) => e.code)).toEqual(["RUN_NOT_OPEN"]);
    }
    expect(readFileSync(path.join(root, MANIFEST), "utf8")).not.toContain(
      "outcome_reasons",
    );
    expect((await start(root)).body.data.run).toBe("0002-status");
  });

  it.each<[string, (t: string) => string]>([
    [
      "65 hex digits in a hash",
      (t) => t.replace(/("hash": "sha256:[0-9a-f]{64})"/, '$10"'),
    ],
    [
      "text before sha256: in a hash",
      (t) => t.replace('"hash": "sha256:', '"hash": "xsha256:'),
    ],
    [
      "outcome_reasons: null",
      (t) =>
        t.replace('"outcome_reasons":\n  []\n', '"outcome_reasons": null\n'),
    ],
    [
      "an empty artifact in outcome_reasons",
      (t) =>
        t
          .replace('"status": "open"', '"status": "failed"')
          .replace(
            '"outcome_reasons":\n  []\n',
            '"outcome_reasons":\n  - "artifact": ""\n    "verdict": null\n    "reasons":\n      []\n',
          ),
    ],
    [
      "another run's id",
      (t) => t.replace('"run": "0001-status"', '"run": "0002-status"'),
    ],
  ])(
    "%s, ledgered: start, finish, abandon and status give the one schema fault",
    async (_name, change) => {
      const root = await openBook();
      store(root, ID, PACK, "status-pack", "# Status\n");
      rewrite(root, ID, change);
      for (const argv of [
        ["start", "--workflow", "status", "--dispatch", "role-load"],
        ["finish", ID],
        ["abandon", ID],
        ["status", ID],
      ]) {
        const body = await refused(root, "run", ...argv);
        expect(body.errors).toEqual([
          expect.objectContaining({
            code: "FILE_MODIFIED",
            file: MANIFEST,
            message: "the run manifest does not fit the manifest schema",
          }),
        ]);
      }
    },
  );
});
