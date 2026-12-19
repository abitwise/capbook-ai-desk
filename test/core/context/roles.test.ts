// CAP-028: the shipped role builders against the engine's rules (NFR-07, ADR-0008
// fill steps, ADR-0032 decisions 1 and 3). Synthetic data only.
import { expect, it } from "vitest";
import {
  buildPack,
  kindsOf,
  OMITTED_RESERVE,
} from "../../../src/core/context/pack.js";
import { packBuilders } from "../../../src/core/packs/registry.js";
import { makeBook } from "../../helpers/book.js";
import {
  contextArgs,
  jsonOnKit,
  kitWith,
  openRun,
  packOf,
  putUnknowns,
  recordsOf,
  sectionsOf,
  setUpBook,
  tightPack,
  unknownsOf,
} from "../../helpers/cap028.js";

const KIT = kitWith({});
const ROLES = [
  ["desk-lead", 12288, ["setup", "status", "update"]],
  ["strategist", 49152, ["setup"]],
] as const;

it("the shipped kinds are distinct, and each budget and workflow list is the role's", () => {
  const builders = packBuilders(() => KIT).map((b) => b(makeBook()));
  expect([...(kindsOf(builders)?.keys() ?? [])]).toEqual([
    "desk-lead-digest",
    "desk-lead-profile",
    "desk-lead-inbox",
    "desk-lead-unknowns",
    "strategist-strategy",
    "strategist-policy",
    "strategist-profile",
  ]);
  expect(builders.map((b) => [b.role, b.budgetBytes, b.workflows])).toEqual(
    ROLES,
  );
});

it("nothing is read when a builder is made, and the packaged kit once per command", () => {
  let reads = 0;
  const kit = () => {
    reads += 1;
    return KIT;
  };
  const [, strategist] = packBuilders(kit).map((b) => b(makeBook()));
  if (strategist === undefined) throw new Error("no builder");
  expect(reads).toBe(0);
  const built = buildPack(
    {
      asOf: "2026-11-27",
      role: "strategist",
      workflow: "setup",
      subject: [],
      coreVersion: "0",
      kitVersion: null,
      heads: () => ({ ok: true, value: { policy: null, positions: null } }),
    },
    [strategist],
  );
  expect(built.ok).toBe(true);
  expect(reads).toBe(1);
});

it.each(ROLES)(
  "%s: at a budget for its required sections alone, every other one is listed within the reserve",
  async (role) => {
    const root = setUpBook();
    putUnknowns(root, unknownsOf(11));
    const all = [...sectionsOf(await packOf(root, role))];
    const { budget, pack, omitted } = await tightPack(root, role);
    const required = [...sectionsOf(pack).keys()];
    expect(required).toHaveLength(2);
    const rest = all.map(([id]) => id).filter((id) => !required.includes(id));
    expect(omitted).toEqual(rest);
    expect([...recordsOf(pack).keys()]).toEqual(rest);
    const list = pack.slice(pack.lastIndexOf("## Omitted\n"));
    expect(Buffer.byteLength(list)).toBeLessThanOrEqual(OMITTED_RESERVE);
    expect(Buffer.byteLength(pack)).toBeLessThanOrEqual(budget);
  },
);

it("a stored pack of each role is the pack the read prints", async () => {
  const root = setUpBook();
  const run = await openRun(root, "setup");
  for (const [role] of ROLES) {
    const r = await jsonOnKit(KIT, root, [...contextArgs(role), "--run", run]);
    expect(r.code).toBe(0);
    expect(r.body.data.pack).toBe(await packOf(root, role));
  }
});
