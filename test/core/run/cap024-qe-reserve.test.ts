// QE break test for CAP-024 (ADR-0030 decision 7): addToRun's default tier is
// the reserve, shown in a light file. The engineer's light files show the
// defaults of startRun (reserve) and finishRun (full) through the CLI; addToRun's
// default is shown only in the heavy file (criterion 20). parseWork is wrapped as
// in test/cli/run-cap.test.ts: a manifest text holding the marker harness and
// `"status": "open"` gets the count `stub.open`; every other text, the reader's
// included, gets the real count.
import { describe, expect, it, vi } from "vitest";
import { addToRun } from "../../../src/core/run/commands.js";
import { readManifest } from "../../../src/core/run/manifest.js";
import { HOST, ledger, makeBook, NOW, snapshot } from "../../helpers/book.js";
import { AS_OF } from "../../helpers/compute-book.js";
import { start } from "../../helpers/run-book.js";

const stub = vi.hoisted(() => ({ open: undefined as number | undefined }));

vi.mock("../../../src/core/model/yaml.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/model/yaml.js")>();
  return {
    ...real,
    parseWork: (text: string, budget?: number) =>
      stub.open !== undefined &&
      text.includes("ZZRUNWORK") &&
      text.includes('"status": "open"')
        ? stub.open
        : real.parseWork(text, budget),
  };
});

const ctx = {
  command: "qe add",
  profile: "interactive" as const,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const PROPOSAL = { kind: "policy", id: "abc", path: "runs/x/proposals/p" };

describe("addToRun with no limits given uses the reserve parse-work limit (135168000)", () => {
  it("one over: exactly 1 VERSION_TOO_LARGE with the parse-work message, nothing written; at the limit: written", async () => {
    stub.open = undefined;
    const root = makeBook();
    expect((await start(root, "--harness", "ZZRUNWORK")).code).toBe(0);

    stub.open = 135168001;
    const was = snapshot(root);
    const over = addToRun(
      root,
      AS_OF,
      ctx,
      "0001-status",
      "proposals",
      PROPOSAL,
    );
    expect(over.ok).toBe(false);
    expect(over.errors).toEqual([
      {
        code: "VERSION_TOO_LARGE",
        message:
          "the new run manifest would need more parse work than the read limit allows",
        hint: "a run manifest holds one run's records; finish or abandon this run and start a new one",
      },
    ]);
    expect(over.data).toEqual({});
    expect(snapshot(root)).toEqual(was);

    stub.open = 135168000;
    const n = ledger(root).length;
    const at = addToRun(root, AS_OF, ctx, "0001-status", "proposals", PROPOSAL);
    expect(at.ok).toBe(true);
    expect(ledger(root).length).toBe(n + 1);
    stub.open = undefined;
    const read = readManifest(root, "0001-status");
    expect(read.ok && read.manifest.proposals).toEqual([PROPOSAL]);
  });
});
