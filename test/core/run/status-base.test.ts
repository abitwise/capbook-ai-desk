// CAP-046: findStatusBase, the default base of `render changes` (ADR-0036 decision
// 4; criteria 10 and 20). The manifests are copies of one the core wrote, with the
// run id, status and positions under test. Synthetic data only.
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  findStatusBase,
  listRuns,
  manifestFile,
  manifestText,
  readManifest,
  type Manifest,
} from "../../../src/core/run/manifest.js";
import { makeBook } from "../../helpers/book.js";
import { ID, openBook } from "../../helpers/cap025.js";
import { testWrite } from "../../helpers/doctor.js";

const P1 = `sha256:${"1".repeat(64)}`;
const P2 = `sha256:${"2".repeat(64)}`;

type Run = [
  id: string,
  status: Manifest["status"],
  positions: string | null,
  damaged?: "damaged",
];

/** A book holding `runs`, written in one change set. */
async function bookOf(runs: readonly Run[]): Promise<string> {
  const read = readManifest(await openBook(), ID);
  if (!read.ok) throw new Error("bookOf: no template manifest");
  const root = makeBook();
  testWrite(
    root,
    Object.fromEntries(
      runs.map(([id, status, positions, damaged]) => {
        const text = manifestText({
          ...read.manifest,
          run: id,
          workflow: id.split("-")[1] as Manifest["workflow"],
          status,
          positions,
          outcome_reasons:
            status === "failed"
              ? [{ artifact: "a.md", verdict: null, reasons: [] }]
              : [],
        });
        return [
          manifestFile(id),
          damaged === undefined
            ? text
            : text.replace(`"status": "${status}"`, `"status": "x"`),
        ];
      }),
    ),
  );
  return root;
}

function baseOf(root: string) {
  const listed = listRuns(root);
  if (!listed.ok) throw new Error("baseOf: runs/ cannot be listed");
  return findStatusBase(root, listed.names);
}

describe("findStatusBase", () => {
  it("passes over failed, abandoned and open runs, a folder with no manifest, and never opens update or setup", async () => {
    const root = await bookOf([
      ["0001-status", "finished", P2],
      ["0002-status", "finished", P1],
      ["0003-status", "failed", P2],
      ["0004-status", "failed", P2],
      ["0006-update", "finished", P2, "damaged"],
      ["0007-setup", "finished", P2, "damaged"],
      ["0008-status", "abandoned", P2],
      ["0009-status", "open", P2],
    ]);
    mkdirSync(path.join(root, "runs/0005-status"));
    // The damage is real: the one reader refuses the two that are never opened.
    expect(readManifest(root, "0006-update").ok).toBe(false);
    expect(readManifest(root, "0007-setup").ok).toBe(false);
    expect(baseOf(root)).toEqual({ ok: true, base: P1 });
  });

  it("orders runs by number, not by text", async () => {
    const root = await bookOf([
      ["9999-status", "finished", P1],
      ["10000-status", "finished", P2],
    ]);
    expect(baseOf(root)).toEqual({ ok: true, base: P2 });
  });

  it("the latest finished run with positions null gives null, also above an older one with a version", async () => {
    const root = await bookOf([
      ["0001-status", "finished", P1],
      ["0002-status", "finished", null],
    ]);
    expect(baseOf(root)).toEqual({ ok: true, base: null });
  });

  it("no run, and no finished status run, give null", async () => {
    expect(baseOf(makeBook())).toEqual({ ok: true, base: null });
    const root = await bookOf([
      ["0001-update", "finished", P1],
      ["0002-status", "abandoned", P1],
    ]);
    expect(baseOf(root)).toEqual({ ok: true, base: null });
  });

  it("a damaged status manifest above the finished one is its one FILE_MODIFIED; below it, it is not reached", async () => {
    const above = await bookOf([
      ["0001-status", "finished", P1],
      ["0002-status", "abandoned", P1, "damaged"],
    ]);
    const r = baseOf(above);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]).toMatchObject({
      code: "FILE_MODIFIED",
      file: "runs/0002-status/manifest.yaml",
    });
    const below = await bookOf([
      ["0001-status", "abandoned", P1, "damaged"],
      ["0002-status", "finished", P2],
    ]);
    expect(baseOf(below)).toEqual({ ok: true, base: P2 });
  });

  it("walks 100 abandoned status runs to the finished one (wall time recorded, never asserted)", async ({
    annotate,
  }) => {
    const root = await bookOf([
      ["0001-status", "finished", P1],
      ...Array.from({ length: 100 }, (_, i): Run => [
        `${String(i + 2).padStart(4, "0")}-status`,
        "abandoned",
        P2,
      ]),
    ]);
    expect(
      readFileSync(path.join(root, "runs/0101-status/manifest.yaml"), "utf8"),
    ).toContain('"abandoned"');
    const t0 = performance.now();
    const r = baseOf(root);
    const line = `CAP-046 walk over 100 abandoned status runs: ${Math.round(performance.now() - t0)} ms`;
    console.log(line);
    void annotate(line);
    expect(r).toEqual({ ok: true, base: P1 });
  });
});
