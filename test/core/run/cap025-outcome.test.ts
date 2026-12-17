// CAP-025 T1, T2 and T4 at the core: the latest verdict and the finish outcome as
// pure functions (ADR-0030 decisions 10 and 11), the schema rows of the new keys
// (criteria 22 and 23) and the S24-1 self-check on `run abandon` (decision 15).
import { describe, expect, it } from "vitest";
import {
  abandonRun,
  latestVerdict,
  outcomeReasons,
} from "../../../src/core/run/commands.js";
import { readManifest } from "../../../src/core/run/manifest.js";
import { ledger, snapshot } from "../../helpers/book.js";
import { AS_OF } from "../../helpers/compute-book.js";
import {
  add,
  ctx,
  hashOf,
  ID,
  MANIFEST,
  openBook,
  PACK,
  rewrite,
  verdictOn,
} from "../../helpers/cap025.js";

const art = (path: string, kind: string, text = path) => ({
  path,
  kind,
  role: "r",
  supersedes: null,
  hash: hashOf(text),
});
const item = (path: string, text = path, kind = "artifact") => ({
  kind,
  id: `${path}@${hashOf(text)}`,
});

describe("latestVerdict (decision 11)", () => {
  const a = art("a.md", "status-pack");
  const pass = verdictOn("a.md", "PASS");
  const fail = verdictOn("a.md", "FAIL", ["no"]);
  const byHash = verdictOn(null, "PASS", [], [item("other@name.md", "a.md")]);

  it.each([
    ["none", [], undefined],
    ["PASS then FAIL", [pass, fail], fail],
    ["FAIL then PASS", [fail, pass], pass],
    ["an artifact item with the hash, at another path", [byHash], byHash],
    ["a FAIL by path, then a PASS by hash", [fail, byHash], byHash],
    ["a PASS by hash, then a FAIL by path", [byHash, fail], fail],
    [
      "another artifact's later verdict does not count",
      [pass, verdictOn("b.md", "FAIL", ["b"])],
      pass,
    ],
    [
      "the hash on an item of another kind does not count",
      [verdictOn(null, "PASS", [], [item("a.md", "a.md", "policy")])],
      undefined,
    ],
    [
      "the path alone in an item, with another hash, does not count",
      [verdictOn(null, "PASS", [], [item("a.md", "other bytes")])],
      undefined,
    ],
  ])("%s", (_name, verdicts, want) => {
    expect(latestVerdict({ verdicts }, a)).toBe(want);
  });
});

describe("outcomeReasons (decision 10)", () => {
  it("no artifact, and only a compliance-verdict artifact: no reason", () => {
    expect(outcomeReasons({ artifacts: [], verdicts: [] })).toEqual([]);
    expect(
      outcomeReasons({
        artifacts: [art("v.md", "compliance-verdict")],
        verdicts: [],
      }),
    ).toEqual([]);
  });

  it("only the last entry of a kind is a head", () => {
    const artifacts = [art("a.md", "status-pack"), art("b.md", "status-pack")];
    const fail = verdictOn("a.md", "FAIL", ["old"]);
    expect(
      outcomeReasons({
        artifacts,
        verdicts: [fail, verdictOn("b.md", "PASS")],
      }),
    ).toEqual([]);
    expect(
      outcomeReasons({
        artifacts,
        verdicts: [fail, verdictOn("a.md", "PASS")],
      }),
    ).toEqual([{ artifact: "b.md", verdict: null, reasons: [] }]);
  });

  it("heads without a PASS, in artifacts[] order, reasons unchanged", () => {
    expect(
      outcomeReasons({
        artifacts: [
          art("z.md", "strategy"),
          art("m.md", "profile"),
          art("a.md", "strategy-digest"),
        ],
        verdicts: [
          verdictOn("a.md", "FAIL", ["2", "1", "2"]),
          verdictOn("m.md", "PASS"),
        ],
      }),
    ).toEqual([
      { artifact: "z.md", verdict: null, reasons: [] },
      { artifact: "a.md", verdict: "FAIL", reasons: ["2", "1", "2"] },
    ]);
  });
});

describe("the schema of the close fields (decision 10)", () => {
  const REASONS =
    '"outcome_reasons":\n  - "artifact": "a.md"\n    "verdict": null\n    "reasons":\n      []\n';
  const status = (s: string) => (t: string) =>
    t.replace('"status": "open"', `"status": "${s}"`);
  const withReasons = (t: string) =>
    t.replace('"outcome_reasons":\n  []\n', REASONS);
  const withReason = (t: string) =>
    t.replace('"reason": null', '"reason": "r"');
  const ok = async (change: (t: string) => string) => {
    const root = await openBook();
    rewrite(root, ID, change);
    return readManifest(root, ID);
  };
  const FAULT = {
    ok: false,
    errors: [
      {
        code: "FILE_MODIFIED",
        file: MANIFEST,
        message: "the run manifest does not fit the manifest schema",
      },
    ],
  };

  it.each([
    ["failed with no reasons", status("failed")],
    ["open with reasons", withReasons],
    [
      "finished with reasons",
      (t: string) => withReasons(status("finished")(t)),
    ],
    ["open with a reason", withReason],
    [
      "finished with a reason",
      (t: string) => withReason(status("finished")(t)),
    ],
    [
      "a PASS in outcome_reasons",
      (t: string) =>
        withReasons(status("failed")(t)).replace(
          '"verdict": null',
          '"verdict": "PASS"',
        ),
    ],
    [
      "an extra key in outcome_reasons",
      (t: string) =>
        withReasons(status("failed")(t)).replace(
          '    "verdict": null\n',
          '    "verdict": null\n    "x": 1\n',
        ),
    ],
  ])("%s: 1 FILE_MODIFIED", async (_name, change) => {
    expect(await ok(change)).toMatchObject(FAULT);
  });

  it.each([
    ["failed with reasons", (t: string) => withReasons(status("failed")(t))],
    [
      "abandoned with a reason",
      (t: string) => withReason(status("abandoned")(t)),
    ],
    ["abandoned without one", status("abandoned")],
  ])("%s: reads", async (_name, change) => {
    expect((await ok(change)).ok).toBe(true);
  });
});

describe("S24-1: run abandon goes through the writer self-check (decision 15)", () => {
  it("abandonRun (library) with a lone surrogate: 1 INTERNAL_ERROR, the book byte-identical", async () => {
    const root = await openBook();
    add(root, ID, "artifacts", art(PACK, "status-pack"));
    const was = snapshot(root);
    const entries = ledger(root);
    const r = abandonRun(root, AS_OF, ctx("run abandon"), ID, "x\uD800");
    expect(r.errors).toEqual([
      {
        code: "INTERNAL_ERROR",
        message:
          "the core built a run manifest that its own reader would refuse",
      },
    ]);
    expect(r.data).toEqual({});
    expect(snapshot(root)).toEqual(was);
    expect(ledger(root)).toEqual(entries);
  });
});
