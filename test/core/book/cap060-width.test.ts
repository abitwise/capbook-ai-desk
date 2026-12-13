// CAP-060 N3 (criteria 8 and 9): a version number never grows past
// VERSION_DIGITS_MAX digits. A planted candidate wider than that, or a next
// number that would be, refuses the store with exactly 1 FILE_MODIFIED naming
// the file, a fixed ASCII message, and nothing written. The planted file is
// ledgered (recordHandEdit) and committed by hand, so step 2a passes it: the
// writer itself cannot plant a 255-byte name, because its temp name would be
// longer than the 255-byte limit.
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VERSION_DIGITS_MAX } from "../../../src/core/book/versions.js";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { setPolicy } from "../../../src/core/policy/commands.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  git,
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";
import { policyText } from "../../helpers/policy.js";
import { importOrigin } from "../../helpers/versions.js";

const ctx: WriteContext = {
  command: "test store",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const ID = ["-c", "user.name=t", "-c", "user.email=t@t.invalid"];
const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const D = VERSION_DIGITS_MAX;
const WIDE = `the version number has more than ${String(D)} digits`;
const NEXT_WIDE = `the next version number would have more than ${String(D)} digits`;

function change(asOf: string, quantity: string): ScopedChange {
  return {
    account: "A",
    asOf,
    positions: [
      {
        account: "A",
        instrument: "ETF-WORLD",
        quantity,
        cost_basis: "1234.56",
        currency: "EUR",
      },
    ],
    cash: [{ account: "A", currency: "EUR", amount: "500.00" }],
    origin: importOrigin("A"),
  };
}

function bookWithV1(): string {
  const root = makeBook();
  expect(storeScopedVersion(root, ctx, change("2026-11-01", "12.5")).ok).toBe(
    true,
  );
  return root;
}

/** Plants `<dir>/<n>-0123456789abcdef.yaml`, ledgered and committed; its path. */
function plant(root: string, dir: string, n: string): string {
  const rel = `${dir}/${n}-0123456789abcdef.yaml`;
  writeFileSync(path.join(root, rel), "planted\n");
  recordHandEdit(root, rel);
  git(root, "add", "-A", "-f", "--", rel, ".capdesk/ledger.jsonl");
  git(root, ...ID, "commit", "-q", "-m", "plant");
  return rel;
}

const store = (root: string) =>
  storeScopedVersion(root, ctx, change("2026-11-02", "13"));

function expectRefused(
  run: () => { ok: boolean; errors?: unknown[] },
  root: string,
  file: string,
  message: string,
): void {
  const before = snapshot(root);
  let r: { ok: boolean; errors?: unknown[] } | undefined;
  expect(() => (r = run())).not.toThrow();
  expect(r?.ok).toBe(false);
  expect(r?.errors).toEqual([
    { code: "FILE_MODIFIED", message, file, hint: HINT },
  ]);
  expect(message).toMatch(/^[ -~]+$/);
  expect(snapshot(root)).toEqual(before);
  expect(Object.keys(before.files)).not.toContain(".capdesk/lock");
}

describe("CAP-060 N3 criterion 8: a planted 233-digit version number", () => {
  it("refuses with 1 FILE_MODIFIED naming it, nothing thrown or written; once removed, the store writes 0002", () => {
    const root = bookWithV1();
    const file = plant(root, "positions", "9".repeat(233));
    expectRefused(() => store(root), root, file, WIDE);

    rmSync(path.join(root, file));
    recordHandEdit(root, file);
    git(root, "add", "-A", "-f", "--", file, ".capdesk/ledger.jsonl");
    git(root, ...ID, "commit", "-q", "-m", "unplant");
    const r = store(root);
    expect(r.ok).toBe(true);
    expect(r.ok && r.file).toMatch(/^positions\/0002-[0-9a-f]{16}\.yaml$/);
  });
});

describe("CAP-060 N3 criterion 9: the width bound D", () => {
  it(`D is ${String(D)}: D + 22 bytes stays under the 255-byte name limit`, () => {
    expect(D).toBe(32);
    expect(D + 22).toBeLessThan(255);
  });

  it("(i) n of D digits: the store writes n + 1 in D digits", () => {
    const root = bookWithV1();
    plant(root, "positions", `1${"0".repeat(D - 1)}`);
    const r = store(root);
    expect(r.ok).toBe(true);
    expect(r.ok && r.file).toBe(
      `positions/1${"0".repeat(D - 2)}1-${(r.ok && r.id?.slice(7, 23)) || ""}.yaml`,
    );
  });

  for (const [row, n, message] of [
    ["(ii) D nines", "9".repeat(D), NEXT_WIDE],
    ["(iii) D + 1 digits", `1${"0".repeat(D)}`, WIDE],
  ] as const) {
    it(`${row}: the store refuses with 1 FILE_MODIFIED naming the planted file`, () => {
      const root = bookWithV1();
      const file = plant(root, "positions", n);
      expectRefused(() => store(root), root, file, message);
    });

    it(`${row} in policy/: policy set refuses the same way`, () => {
      const root = makeBook();
      const file = plant(root, "policy", n);
      const input = path.join(root, ".capdesk", "scratch", "p.yaml");
      writeFileSync(input, policyText());
      expectRefused(
        () =>
          setPolicy(root, "2026-11-29", ctx, { text: "set" }, "p.yaml", input, {
            dryRun: false,
          }),
        root,
        file,
        message,
      );
    });
  }
});
