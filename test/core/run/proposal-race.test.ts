// CAP-050 criterion 13 (CAP-025 code review 8e8f32d5, I1): a run closed after a dry
// run with `--run` has started, and before it takes the book lock. The lock seam is
// the one of cap025-race-qe.test.ts. The open-run check sits inside the locked build,
// so the dry run sees the close: with readManifest in its place, or with the check
// before the lock, these tests are red. Synthetic data only.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const race = vi.hoisted(() => ({
  lock: "",
  first: undefined as (() => void) | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    openSync: ((p: string, flags: unknown, ...rest: unknown[]) => {
      if (String(p) === race.lock && flags === "wx") {
        const other = race.first;
        race.first = undefined;
        other?.();
      }
      return (real.openSync as (...a: unknown[]) => number)(p, flags, ...rest);
    }) as RealFs["openSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { abandonRun, finishRun } =
  await import("../../../src/core/run/commands.js");
const { snapshot, tempDir } = await import("../../helpers/book.js");
const { ctx, failingBook, FAIL_REASONS, ID, MANIFEST, PACK } =
  await import("../../helpers/cap025.js");
const { AS_OF } = await import("../../helpers/compute-book.js");
const { cash, csv } = await import("../../helpers/import-book.js");
const { gapFree, listText } = await import("../../helpers/instruments.js");
const { policyText } = await import("../../helpers/policy.js");
const { manifestOf, runJson } = await import("../../helpers/run-book.js");

beforeEach(() => {
  race.lock = "";
  race.first = undefined;
});

const CLOSES = {
  "run abandon": (root: string) =>
    abandonRun(root, AS_OF, ctx("run abandon"), ID, "lost"),
  "run finish": (root: string) => finishRun(root, AS_OF, ctx("run finish"), ID),
};
const CLOSED = {
  "run abandon": { status: "abandoned", reason: "lost", outcome_reasons: [] },
  "run finish": {
    status: "failed",
    reason: null,
    outcome_reasons: [
      { artifact: PACK, verdict: "FAIL", reasons: FAIL_REASONS },
    ],
  },
};
const FORMS: [string[], string, string[]][] = [
  [["policy", "set"], policyText(), []],
  [["instruments", "set"], listText([gapFree("A")]), []],
  [
    ["positions", "import"],
    csv(cash("A", "5.00")),
    ["--account", "A", "--as-of", AS_OF],
  ],
];

describe.each(FORMS)("%j --dry-run --run", (command, text, flags) => {
  const dryRun = (root: string) => {
    const file = path.join(tempDir(), "input");
    writeFileSync(file, text);
    return runJson(root, ...command, file, ...flags, "--dry-run", "--run", ID);
  };

  it("records when nothing closes the run", async () => {
    const root = await failingBook();
    expect((await dryRun(root)).body.errors).toEqual([]);
    expect(manifestOf(root, ID).proposals).toHaveLength(1);
  });

  it.each(["run abandon", "run finish"] as const)(
    "after a %s just before the lock: 1 RUN_NOT_OPEN, the book as the close wrote it",
    async (close) => {
      const root = await failingBook();
      let closed: { book: unknown; manifest: string } | undefined;
      race.lock = path.join(root, ".capdesk/lock");
      race.first = () => {
        expect(CLOSES[close](root).ok).toBe(true);
        closed = {
          book: snapshot(root),
          manifest: readFileSync(path.join(root, MANIFEST), "utf8"),
        };
      };
      const r = await dryRun(root);
      expect(closed).toBeDefined();
      expect(r.code).toBe(2);
      expect(r.body.errors).toHaveLength(1);
      expect(r.body.errors[0]).toMatchObject({
        code: "RUN_NOT_OPEN",
        field: "run",
      });
      expect(r.body.data).toEqual({ run: ID });
      expect(readFileSync(path.join(root, MANIFEST), "utf8")).toBe(
        closed?.manifest,
      );
      expect(manifestOf(root, ID)).toMatchObject(CLOSED[close]);
      expect(existsSync(path.join(root, "runs", ID, "proposals"))).toBe(false);
      // Every file, the ledger included, and HEAD.
      expect(snapshot(root)).toEqual(closed?.book);
    },
  );
});
