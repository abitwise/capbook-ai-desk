// CAP-094 QE (cap-094-qe): the order of storeScopedVersion's P4 check, pinned
// with spies on a small book (criterion 4 and the Tech Lead floor: "after the
// byte check, before nextNumber, the self-parse and any write"). The counter
// that store.ts imports is wrapped so that a built version holding ZZORDER
// counts one point over PARSE_WORK_MAX; parseBook keeps its own, unwrapped
// count. On that refusal nextNumber is never called, parseVersion runs only for
// the head (no self-parse), the counter sees the built text once, and the book
// is unchanged. A control without the marker stores, so the spies see the
// calls they count. Messages are literals, never the src constants.
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import { git, HOST, ledger, NOW, snapshot } from "../../helpers/book.js";
import { bookV1 } from "../../helpers/positions-book.js";

const spy = vi.hoisted(() => ({
  work: [] as string[],
  next: 0,
  parsed: [] as string[],
}));

vi.mock("../../../src/core/model/yaml.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/model/yaml.js")>();
  return {
    ...real,
    parseWork: (text: string, budget?: number) => {
      spy.work.push(text.includes("ZZORDER") ? "marked" : "plain");
      return text.includes("ZZORDER")
        ? real.PARSE_WORK_MAX + 1
        : real.parseWork(text, budget);
    },
  };
});

vi.mock("../../../src/core/book/versions.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/book/versions.js")>();
  return {
    ...real,
    nextNumber: (...a: Parameters<typeof real.nextNumber>) => {
      spy.next++;
      return real.nextNumber(...a);
    },
  };
});

vi.mock("../../../src/core/positions/version.js", async (importOriginal) => {
  const real =
    await importOriginal<
      typeof import("../../../src/core/positions/version.js")
    >();
  return {
    ...real,
    parseVersion: (...a: Parameters<typeof real.parseVersion>) => {
      spy.parsed.push(a[1]);
      return real.parseVersion(...a);
    },
  };
});

const ctx: WriteContext = {
  command: "test parse work order",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const FILE = "sha256:" + "1".repeat(64);
const change = (account: string): ScopedChange => ({
  account,
  asOf: "2026-11-03",
  positions: [],
  cash: [{ account, currency: "EUR", amount: "1" }],
  origin: { kind: "import", account, file: FILE, format: "csv", source: "x" },
});

/** Forget the calls the book setup made. */
function resetSpies(): void {
  spy.work = [];
  spy.next = 0;
  spy.parsed = [];
}

describe("CAP-094 QE: storeScopedVersion's P4 check runs before nextNumber, the self-parse and any write", () => {
  it("a built version over the budget: 1 VERSION_TOO_LARGE, 0 nextNumber, no self-parse, book unchanged", () => {
    const { root, s1 } = bookV1();
    const before = { snap: snapshot(root), entries: ledger(root).length };
    resetSpies();
    const r = storeScopedVersion(root, ctx, change("ZZORDER"));
    expect(r).toStrictEqual({
      ok: false,
      errors: [
        {
          code: "VERSION_TOO_LARGE",
          message:
            "the new version would need more parse work than the read limit allows",
          hint: "a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)",
        },
      ],
      warnings: [],
    });
    expect(JSON.stringify(r)).not.toContain("ZZORDER");
    expect(spy.work).toEqual(["marked"]);
    expect(spy.next).toBe(0);
    expect(spy.parsed).toEqual([s1.file]);
    expect({ snap: snapshot(root), entries: ledger(root).length }).toEqual(
      before,
    );
    expect(git(root, "status", "--porcelain")).toBe("");
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  });

  it("control: a built version under the budget is counted once, numbered once, self-parsed once and stored", () => {
    const { root, s1 } = bookV1();
    resetSpies();
    const r = storeScopedVersion(root, ctx, change("b"));
    if (!r.ok || r.file === undefined) throw new Error("control: not stored");
    expect(spy.work).toEqual(["plain"]);
    expect(spy.next).toBe(1);
    expect(spy.parsed).toEqual([s1.file, r.file]);
  });
});
