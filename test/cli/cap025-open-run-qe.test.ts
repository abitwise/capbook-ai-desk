// CAP-025 QE for S25-1 (ADR-0030 decision 12, Architect note cf9c8234): how `run
// start` finds the open run when run folders with no manifest lie above it, in the
// cases the seam tests leave open: run numbers of different widths, the other
// workflows, a run closed as failed, a manifest from before CAP-025, and the fault
// kinds. Every refusal compares the whole book and HEAD (NFR-10). Synthetic data.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeBook, NOW } from "../helpers/book.js";
import {
  failingBook,
  ID,
  openBook,
  plantOpenRun,
  rewrite,
} from "../helpers/cap025.js";
import { testWrite } from "../helpers/doctor.js";
import { manifestOf, refused, runJson, start } from "../helpers/run-book.js";

const START = ["run", "start", "--workflow", "status"];
const ROLE = [...START, "--dispatch", "role-load"];

/** Run folders made by hand, with no manifest. */
function empty(root: string, ...names: string[]): void {
  for (const n of names) {
    mkdirSync(path.join(root, "runs", n), { recursive: true });
  }
}

/** `run start` is refused with exactly RUN_OPEN naming `id`, the book unchanged. */
async function expectOpen(root: string, id: string, argv = ROLE) {
  const body = await refused(root, ...argv);
  expect(body.errors.map((e) => e.code)).toEqual(["RUN_OPEN"]);
  expect(body.data).toEqual({ run: id, started_at: NOW });
}

describe("S25-1: the open run under run folders with no manifest", () => {
  it("numbers of different widths are walked by number, not as text", async () => {
    const root = await openBook();
    empty(root, "9999-status", "10000-status", "10001-update");
    await expectOpen(root, ID);
    plantOpenRun(root, "9999-status");
    await runJson(root, "run", "finish", "9999-status");
    plantOpenRun(root, "10000-status");
    await expectOpen(root, "10000-status");
  });

  it("an open setup run under an empty status folder", async () => {
    const root = makeBook();
    const r = await runJson(
      root,
      ...["run", "start", "--workflow", "setup", "--dispatch", "role-load"],
    );
    expect(r.code).toBe(0);
    empty(root, "0002-status");
    await expectOpen(root, "0001-setup");
  });

  it("dispatch auto with no --dispatch: RUN_OPEN alone, no DISPATCH_REQUIRED", async () => {
    const root = makeBook("auto");
    await start(root);
    empty(root, "0002-status");
    await expectOpen(root, ID, START);
  });

  it("an open manifest without the close keys is found too", async () => {
    const root = await openBook();
    rewrite(root, ID, (t) =>
      t.replace('"outcome_reasons":\n  []\n"reason": null\n', ""),
    );
    empty(root, "0002-status");
    await expectOpen(root, ID);
  });

  it("a failed run under an empty folder is closed: the start exits 0 as 0003-status", async () => {
    const root = await failingBook();
    await runJson(root, "run", "finish", ID);
    expect(manifestOf(root, ID).status).toBe("failed");
    empty(root, "0002-status");
    const r = await start(root);
    expect(r.code).toBe(0);
    expect(r.body.data.run).toBe("0003-status");
  });

  it.each([
    ["not YAML", "run: [\n", "the run manifest is not valid YAML"],
    [
      "outside the schema",
      '"run": "0002-status"\n',
      "the run manifest does not fit the manifest schema",
    ],
    [
      "not UTF-8",
      new Uint8Array([0x61, 0xff]),
      "the run manifest is not valid UTF-8",
    ],
  ])(
    "a 0002 manifest that is %s, between an open 0001 and an empty 0003: its one fault",
    async (_name, bytes, message) => {
      const root = await openBook();
      testWrite(root, { "runs/0002-status/manifest.yaml": bytes });
      empty(root, "0003-status");
      const body = await refused(root, ...ROLE);
      expect(body.errors).toEqual([
        expect.objectContaining({
          code: "FILE_MODIFIED",
          file: "runs/0002-status/manifest.yaml",
          message,
        }),
      ]);
      expect(body.data).toEqual({});
    },
  );

  it("finish and abandon of the empty folder's id are RUN_NOT_FOUND; the run under it can be finished", async () => {
    const root = await openBook();
    empty(root, "0002-status");
    for (const what of ["finish", "abandon"]) {
      const body = await refused(root, "run", what, "0002-status");
      expect(body.errors.map((e) => e.code)).toEqual(["RUN_NOT_FOUND"]);
    }
    expect((await runJson(root, "run", "finish", ID)).code).toBe(0);
    expect((await start(root)).body.data.run).toBe("0003-status");
  });
});
