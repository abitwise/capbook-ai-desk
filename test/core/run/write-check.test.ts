// CAP-024 T8: the manifest write check (ADR-0030 decision 7; criteria 21 to 24)
// at the core with test limits. The defaults, the pure check rows, and each
// writer refused one over a limit (nothing written: snapshot, ledger, HEAD) and
// writing at a limit. The real-constant round trip (criterion 20) is in
// test/cli/run-heap.test.ts; the CLI's exit 2 in test/cli/run-cap.test.ts.
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";
import {
  addToRun,
  finishRun,
  startRun,
} from "../../../src/core/run/commands.js";
import {
  checkManifestWrite,
  MANIFEST_FULL,
  MANIFEST_RESERVE,
  manifestText,
  readManifest,
  type Manifest,
} from "../../../src/core/run/manifest.js";
import { HOST, ledger, makeBook, NOW, snapshot } from "../../helpers/book.js";
import { AS_OF, before } from "../../helpers/compute-book.js";
import { testWrite } from "../../helpers/doctor.js";
import { crit12Book } from "../../helpers/run-book.js";

const HINT =
  "a run manifest holds one run's records; finish or abandon this run and start a new one";
const WORK =
  "the new run manifest would need more parse work than the read limit allows";
const bytesMsg = (n: number) => ({
  code: "VERSION_TOO_LARGE",
  message: `the new run manifest would be larger than ${n} bytes`,
  hint: HINT,
});
const workMsg = { code: "VERSION_TOO_LARGE", message: WORK, hint: HINT };

const ctx = (command: string) => ({
  command,
  profile: "interactive" as const,
  now: NOW,
  pid: process.pid,
  host: HOST,
});
const input = {
  asOf: AS_OF,
  workflow: "status" as const,
  dispatch: "role-load" as const,
  harness: "h",
  coreVersion: "0.0.0",
};
const ID = "0001-status";
const PROPOSAL = { kind: "policy", id: "abc", path: "runs/x/proposals/p" };

const enc = (t: string) => new TextEncoder().encode(t);
const work = (t: string) => parseWork(t, Number.MAX_SAFE_INTEGER);

/** A book with run 0001-status open; its manifest. */
function openRun(): { root: string; m: Manifest } {
  const root = makeBook();
  const r = startRun(root, ctx("run start"), input);
  if (!r.ok) throw new Error("openRun");
  const read = readManifest(root, ID);
  if (!read.ok) throw new Error("openRun read");
  return { root, m: read.manifest };
}

const finished = (m: Manifest) =>
  manifestText({ ...m, status: "finished", finished_at: NOW });
const added = (m: Manifest) =>
  manifestText({ ...m, proposals: [...m.proposals, PROPOSAL] });

/** Runs `fn`; asserts the book byte-identical with HEAD and the ledger. */
function unchanged<T>(root: string, fn: () => T): T {
  const was = snapshot(root);
  const n = ledger(root).length;
  const out = fn();
  expect(snapshot(root)).toEqual(was);
  expect(ledger(root).length).toBe(n);
  return out;
}

describe("criterion 24: the default limits", () => {
  it("reserve 15728640 and 135168000; full 16777216 and 144179200", () => {
    expect(MANIFEST_RESERVE).toEqual({
      maxBytes: 15728640,
      parseWorkBudget: 135168000,
    });
    expect(MANIFEST_FULL).toEqual({
      maxBytes: 16777216,
      parseWorkBudget: 144179200,
    });
    expect(MANIFEST_FULL.parseWorkBudget).toBe(PARSE_WORK_MAX);
  });
});

describe("the pure check", () => {
  const text = 'a: "b"\n';
  const n = enc(text).length;
  const w = work(text);
  it.each([
    ["bytes at the limit", { maxBytes: n, parseWorkBudget: w }, null],
    [
      "bytes one over",
      { maxBytes: n - 1, parseWorkBudget: w },
      bytesMsg(n - 1),
    ],
    ["work one over", { maxBytes: n, parseWorkBudget: w - 1 }, workMsg],
    ["over both", { maxBytes: n - 1, parseWorkBudget: w - 1 }, bytesMsg(n - 1)],
  ])("%s", (_name, limits, want) => {
    expect(checkManifestWrite(text, enc(text), limits)).toEqual(want);
  });
});

describe("criterion 21: run finish one byte over the full limit in force", () => {
  it("exit 2, exactly 1 VERSION_TOO_LARGE naming n-1, nothing written, the run still open", () => {
    const { root, m } = openRun();
    const n = enc(finished(m)).length;
    const r = unchanged(root, () =>
      finishRun(root, AS_OF, ctx("run finish"), ID, {
        limits: { maxBytes: n - 1, parseWorkBudget: PARSE_WORK_MAX },
      }),
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual([bytesMsg(n - 1)]);
    expect(r.data).toEqual({});
    const read = readManifest(root, ID);
    expect(read.ok && read.manifest.status).toBe("open");
  });
});

describe("criterion 22: run start one byte over the reserve limit in force", () => {
  it("exactly 1 VERSION_TOO_LARGE, no runs/ entry, no ledger entry, HEAD unchanged", () => {
    const probe = makeBook();
    startRun(probe, ctx("run start"), input);
    const read = readManifest(probe, ID);
    if (!read.ok) throw new Error("probe");
    const n = enc(manifestText(read.manifest)).length;
    const root = makeBook();
    const r = unchanged(root, () =>
      startRun(root, ctx("run start"), input, {
        limits: { maxBytes: n - 1, parseWorkBudget: PARSE_WORK_MAX },
      }),
    );
    expect(r.errors).toEqual([bytesMsg(n - 1)]);
    expect(existsSync(path.join(root, "runs", ID))).toBe(false);
  });

  it("with a damaged prices file on or before the as-of: the selection read's error only", () => {
    const root = crit12Book();
    testWrite(root, { [`prices/${before(3)}.yaml`]: "closes: [\n" });
    const r = unchanged(root, () =>
      startRun(root, ctx("run start"), input, {
        limits: { maxBytes: 1, parseWorkBudget: 1 },
      }),
    );
    expect(r.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", `prices/${before(3)}.yaml`],
    ]);
  });
});

describe("criterion 23: the parse-work message for each tier", () => {
  it("an addition (reserve bytes) and run finish (full bytes), work one over: the parse-work message", () => {
    const { root, m } = openRun();
    const wa = work(added(m));
    const ra = unchanged(root, () =>
      addToRun(root, AS_OF, ctx("test add"), ID, "proposals", PROPOSAL, {
        limits: {
          maxBytes: MANIFEST_RESERVE.maxBytes,
          parseWorkBudget: wa - 1,
        },
      }),
    );
    expect(ra.errors).toEqual([workMsg]);
    const wf = work(finished(m));
    const rf = unchanged(root, () =>
      finishRun(root, AS_OF, ctx("run finish"), ID, {
        limits: { maxBytes: MANIFEST_FULL.maxBytes, parseWorkBudget: wf - 1 },
      }),
    );
    expect(rf.errors).toEqual([workMsg]);
  });

  it("over both limits: exactly 1 error, the byte message", () => {
    const { root, m } = openRun();
    const n = enc(added(m)).length;
    const r = unchanged(root, () =>
      addToRun(root, AS_OF, ctx("test add"), ID, "proposals", PROPOSAL, {
        limits: { maxBytes: n - 1, parseWorkBudget: 1 },
      }),
    );
    expect(r.errors).toEqual([bytesMsg(n - 1)]);
  });
});

describe("criterion 24: at a limit, each writer writes", () => {
  it("addToRun and finishRun at exactly the byte limit, then exactly the work limit: 1 ledger entry each", () => {
    for (const at of ["bytes", "work"] as const) {
      const { root, m } = openRun();
      const lim = (t: string) =>
        at === "bytes"
          ? { maxBytes: enc(t).length, parseWorkBudget: PARSE_WORK_MAX }
          : { maxBytes: MANIFEST_FULL.maxBytes, parseWorkBudget: work(t) };
      const n0 = ledger(root).length;
      const a = addToRun(
        root,
        AS_OF,
        ctx("test add"),
        ID,
        "proposals",
        PROPOSAL,
        {
          limits: lim(added(m)),
        },
      );
      expect(a.errors).toEqual([]);
      expect(ledger(root).length).toBe(n0 + 1);
      const read = readManifest(root, ID);
      if (!read.ok) throw new Error("read");
      const f = finishRun(root, AS_OF, ctx("run finish"), ID, {
        limits: lim(finished(read.manifest)),
      });
      expect(f.errors).toEqual([]);
      expect(ledger(root).length).toBe(n0 + 2);
    }
  });

  it("startRun at exactly the byte limit writes", () => {
    const probe = makeBook();
    startRun(probe, ctx("run start"), input);
    const read = readManifest(probe, ID);
    if (!read.ok) throw new Error("probe");
    const n = enc(manifestText(read.manifest)).length;
    const root = makeBook();
    const r = startRun(root, ctx("run start"), input, {
      limits: { maxBytes: n, parseWorkBudget: PARSE_WORK_MAX },
    });
    expect(r.ok).toBe(true);
    expect(existsSync(path.join(root, "runs", ID, "manifest.yaml"))).toBe(true);
  });
});
