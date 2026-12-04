// CAP-122 criterion 1: buildScoped refuses an import origin whose account is not
// the change account (ADR-0021 rule 7, CAP-015 Security/NFR I3), before any other
// result, with a fixed message that holds no book text (CAP-015 C3). The book is
// made by init and written through the real writer and git.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import {
  buildScoped,
  type PositionVersion,
  type ScopedChange,
} from "../../../src/core/positions/version.js";
import { HOST, makeBook, NOW, snapshot } from "../../helpers/book.js";
import { IMPORT_FILE, importOrigin, v1 } from "../../helpers/versions.js";

const MESSAGE = "buildScoped: the import origin names another account";
const ID_A = "ACCT-MARKER-AAAA";
const ID_B = "ACCT-MARKER-BBBB";
const SOURCE = "SOURCE-MARKER-GENERIC";
const FILE = `sha256:${"ab".repeat(32)}`;

const ctx: WriteContext = {
  command: "test import origin",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

function change(
  account: string,
  asOf: string,
  origin: ScopedChange["origin"],
): ScopedChange {
  return {
    account,
    asOf,
    positions: [
      {
        account,
        instrument: "ETF-WORLD",
        quantity: "12.5",
        cost_basis: "1234.56",
        currency: "EUR",
      },
    ],
    cash: [{ account, currency: "EUR", amount: "500.00" }],
    origin,
  };
}

const mismatched = (other: string): ScopedChange["origin"] => ({
  kind: "import",
  account: other,
  file: FILE,
  format: "csv",
  source: SOURCE,
});

const positionsListing = (root: string): string[] => {
  try {
    return readdirSync(path.join(root, "positions")).sort();
  } catch {
    return [];
  }
};

function thrownBy(fn: () => unknown): unknown {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return undefined;
}

describe("storeScopedVersion refuses an import origin for another account (CAP-122 criterion 1)", () => {
  it("throws the fixed TypeError, holds no book text, changes no byte, and the next store works", () => {
    const root = makeBook();
    const first = storeScopedVersion(
      root,
      ctx,
      change(ID_A, "2026-11-01", importOrigin(ID_A)),
    );
    const second = storeScopedVersion(
      root,
      ctx,
      change(ID_B, "2026-11-02", importOrigin(ID_B)),
    );
    if (!first.ok || !second.ok) throw new Error("setup failed");
    const before = snapshot(root);
    const listing = positionsListing(root);
    expect(listing).toHaveLength(2);

    const bad = change(ID_A, "2026-11-03", mismatched(ID_B));
    const e = thrownBy(() => storeScopedVersion(root, ctx, bad));
    expect(e).toBeInstanceOf(TypeError);
    const err = e as TypeError;
    expect(err.message).toBe(MESSAGE);
    const own = err as unknown as Record<string, unknown>;
    const texts = [
      err.message,
      err.stack ?? "",
      JSON.stringify(err),
      ...Object.getOwnPropertyNames(err).map((k) => JSON.stringify(own[k])),
    ];
    for (const t of texts) {
      for (const marker of [ID_A, ID_B, FILE, SOURCE, root]) {
        expect(t).not.toContain(marker);
      }
    }

    expect(snapshot(root)).toEqual(before);
    expect(Object.keys(before.files)).not.toContain(".capdesk/lock");
    expect(positionsListing(root)).toEqual(listing);

    const next = storeScopedVersion(
      root,
      ctx,
      change(ID_A, "2026-11-03", importOrigin(ID_A)),
    );
    if (!next.ok || next.file === undefined) throw new Error("store failed");
    expect(next.file).toMatch(/^positions\/0003-[0-9a-f]{16}\.yaml$/);
    expect(positionsListing(root)).toHaveLength(3);
    const parsed = parseBook(readFileSync(path.join(root, next.file), "utf8"));
    if (!parsed.ok) throw new Error("not YAML");
    expect((parsed.value as { parent: unknown }).parent).toBe(second.id);
  });

  it("stores a manual origin as before", () => {
    const root = makeBook();
    const r = storeScopedVersion(
      root,
      ctx,
      change("A", "2026-11-01", {
        kind: "manual",
        accounts: ["A", "B"],
        file: IMPORT_FILE,
        format: "trades",
      }),
    );
    if (!r.ok) throw new Error("store failed");
    expect(r.file).toMatch(/^positions\/0001-[0-9a-f]{16}\.yaml$/);
  });
});

describe("buildScoped refuses the same origin directly (CAP-122 criterion 1)", () => {
  const head: PositionVersion = v1();
  const headId = "a".repeat(64);

  it.each([
    ["a head, a later as-of", head, headId, "A", "2026-11-05", "B"],
    ["a null head", null, null, "A", "2026-11-05", "B"],
    [
      "a head, a change that would be unchanged",
      head,
      headId,
      "B",
      "2026-11-02",
      "A",
    ],
    ["a head, an as-of before the head", head, headId, "A", "2026-10-01", "B"],
  ] as const)(
    "throws the TypeError on %s",
    (_name, h, id, account, asOf, other) => {
      const c = change(account, asOf, mismatched(other));
      const e = thrownBy(() => buildScoped(h, id, c));
      expect(e).toBeInstanceOf(TypeError);
      expect((e as TypeError).message).toBe(MESSAGE);
    },
  );

  it("returns unchanged for the head's own rows with a matching origin", () => {
    const c: ScopedChange = {
      account: "B",
      asOf: "2026-11-02",
      positions: head.positions.filter((r) => r.account === "B"),
      cash: head.cash.filter((r) => r.account === "B"),
      origin: importOrigin("B"),
    };
    expect(buildScoped(head, headId, c)).toEqual({ kind: "unchanged" });
  });

  it("does not touch a manual origin", () => {
    const c = change("A", "2026-11-05", {
      kind: "manual",
      accounts: ["B"],
      file: IMPORT_FILE,
      format: "trades",
    });
    expect(buildScoped(head, headId, c).kind).toBe("version");
  });
});
