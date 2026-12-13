// CAP-024 T8: the manifest write check's default limits reach the CLI, and the
// CLI exits 2 (criteria 21 to 23 through run()). parseWork is wrapped as in
// instruments-set-qe.test.ts: a text holding the marker harness gets the count
// `stub.count` when it is the manifest `run start` builds (status open) or
// `run finish` builds (status finished); every other text gets the real count.
// The reader is not affected: parseBook calls the module's own parseWork.
import { describe, expect, it, vi } from "vitest";
import { makeBook } from "../helpers/book.js";
import { manifestOf, refused, runJson, start } from "../helpers/run-book.js";

const stub = vi.hoisted(() => ({
  open: undefined as number | undefined,
  finished: undefined as number | undefined,
}));

vi.mock("../../src/core/model/yaml.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../src/core/model/yaml.js")>();
  return {
    ...real,
    parseWork: (text: string, budget?: number) => {
      if (text.includes("ZZRUNWORK")) {
        if (stub.open !== undefined && text.includes('"status": "open"'))
          return stub.open;
        if (
          stub.finished !== undefined &&
          text.includes('"status": "finished"')
        )
          return stub.finished;
      }
      return real.parseWork(text, budget);
    },
  };
});

const HINT =
  "a run manifest holds one run's records; finish or abandon this run and start a new one";
const WORK = {
  code: "VERSION_TOO_LARGE",
  message:
    "the new run manifest would need more parse work than the read limit allows",
  hint: HINT,
};

describe("run start at the reserve parse-work limit (135168000)", () => {
  it("at the limit exits 0; one over exits 2 with the single parse-work error and writes nothing", async () => {
    stub.finished = undefined;
    stub.open = 135168000;
    const ok = makeBook();
    expect((await start(ok, "--harness", "ZZRUNWORK")).code).toBe(0);
    stub.open = 135168001;
    const root = makeBook();
    const body = await refused(
      root,
      "run",
      "start",
      "--workflow",
      "status",
      "--dispatch",
      "role-load",
      "--harness",
      "ZZRUNWORK",
    );
    expect(body.errors).toEqual([WORK]);
    expect(body.data).toEqual({});
    stub.open = undefined;
  });
});

describe("run finish at the full parse-work limit (144179200)", () => {
  it("one over exits 2 with the single parse-work error, the run still open; at the limit exits 0", async () => {
    stub.open = undefined;
    const root = makeBook();
    expect((await start(root, "--harness", "ZZRUNWORK")).code).toBe(0);
    stub.finished = 144179201;
    const body = await refused(root, "run", "finish", "0001-status");
    expect(body.errors).toEqual([WORK]);
    expect(manifestOf(root, "0001-status").status).toBe("open");
    stub.finished = 144179200;
    const fin = await runJson(root, "run", "finish", "0001-status");
    expect(fin.code).toBe(0);
    expect(manifestOf(root, "0001-status").status).toBe("finished");
    stub.finished = undefined;
  });
});
