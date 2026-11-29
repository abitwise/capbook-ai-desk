// CAP-010 T1: policy schema 1 (ADR-0006, ADR-0017) with the ADR-0026 gf-arch25
// codes: C1 null and "" rules, C2 one error per path, C3 the 64-code-point cut of
// an unknown key, the S3 path order; materialised defaults; the version bytes.
import { describe, expect, it } from "vitest";
import { parseBookNoAliases } from "../../../src/core/model/yaml.js";
import { sha256 } from "../../../src/core/model/hash.js";
import {
  checkShape,
  policyVersion,
  readStoredPolicy,
} from "../../../src/core/policy/schema.js";
import { basePolicy, fixture } from "../../helpers/policy.js";

type P = Record<string, unknown>;
const set = (p: P, path: (string | number)[], value: unknown): P => {
  let at = p as Record<string | number, unknown>;
  for (const key of path.slice(0, -1))
    at = at[key] as Record<string | number, unknown>;
  const last = path.at(-1) as string | number;
  if (value === undefined) delete at[last];
  else at[last] = value;
  return p;
};
const problems = (value: unknown) => {
  const r = checkShape(value);
  return r.ok ? [] : r.problems.map((x) => [x.code, x.field]);
};

describe("checkShape: one error per fault, with the gf-arch25 code and path", () => {
  it.each<[string, (string | number)[], unknown, string, string]>([
    ["schema 2", ["schema"], 2, "VALUE_INVALID", "schema"],
    ["schema missing", ["schema"], undefined, "VALUE_MISSING", "schema"],
    [
      "base_currency eur",
      ["base_currency"],
      "eur",
      "VALUE_INVALID",
      "base_currency",
    ],
    [
      "base_currency empty",
      ["base_currency"],
      "",
      "VALUE_MISSING",
      "base_currency",
    ],
    [
      "base_currency null",
      ["base_currency"],
      null,
      "VALUE_MISSING",
      "base_currency",
    ],
    ["sleeves a map", ["sleeves"], {}, "VALUE_INVALID", "sleeves"],
    ["a sleeve not a map", ["sleeves", 1], 3, "VALUE_INVALID", "sleeves[1]"],
    [
      "a sleeve id empty",
      ["sleeves", 0, "id"],
      "",
      "VALUE_MISSING",
      "sleeves[0].id",
    ],
    [
      "a sleeve id a number",
      ["sleeves", 0, "id"],
      5,
      "VALUE_INVALID",
      "sleeves[0].id",
    ],
    [
      "a target string",
      ["sleeves", 0, "target"],
      "0.5",
      "VALUE_INVALID",
      "sleeves[0].target",
    ],
    [
      "a target 1.5",
      ["sleeves", 0, "target"],
      1.5,
      "VALUE_INVALID",
      "sleeves[0].target",
    ],
    [
      "a target -0.1",
      ["sleeves", 0, "target"],
      -0.1,
      "VALUE_INVALID",
      "sleeves[0].target",
    ],
    [
      "vehicles a string",
      ["sleeves", 0, "vehicles"],
      "x",
      "VALUE_INVALID",
      "sleeves[0].vehicles",
    ],
    [
      "a vehicle weight 2",
      ["sleeves", 0, "vehicles"],
      [{ instrument: "A", weight: 2 }],
      "VALUE_INVALID",
      "sleeves[0].vehicles[0].weight",
    ],
    [
      "a vehicle instrument empty",
      ["sleeves", 0, "vehicles"],
      [{ instrument: "", weight: 1 }],
      "VALUE_MISSING",
      "sleeves[0].vehicles[0].instrument",
    ],
    ["drift_band null", ["drift_band"], null, "VALUE_MISSING", "drift_band"],
    [
      "abs_pp -1",
      ["drift_band", "abs_pp"],
      -1,
      "VALUE_INVALID",
      "drift_band.abs_pp",
    ],
    [
      "rel_pct missing",
      ["drift_band", "rel_pct"],
      undefined,
      "VALUE_MISSING",
      "drift_band.rel_pct",
    ],
    ["cash floor 2", ["cash", "floor"], 2, "VALUE_INVALID", "cash.floor"],
    [
      "excess a string",
      ["cash", "excess_must_be_labelled"],
      "yes",
      "VALUE_INVALID",
      "cash.excess_must_be_labelled",
    ],
    [
      "sector_max true",
      ["limits", "sector_max"],
      true,
      "VALUE_INVALID",
      "limits.sector_max",
    ],
    [
      "stale_price_days -1",
      ["monitoring", "stale_price_days"],
      -1,
      "VALUE_INVALID",
      "monitoring.stale_price_days",
    ],
    [
      "stale_positions_days 1.5",
      ["monitoring", "stale_positions_days"],
      1.5,
      "VALUE_INVALID",
      "monitoring.stale_positions_days",
    ],
    ["monitoring a list", ["monitoring"], [], "VALUE_INVALID", "monitoring"],
    ["an unknown top key", ["drift_bnad"], 1, "VALUE_INVALID", "drift_bnad"],
    [
      "an unknown sleeve key",
      ["sleeves", 0, "weight"],
      1,
      "VALUE_INVALID",
      "sleeves[0].weight",
    ],
    [
      "an unknown vehicle key",
      ["sleeves", 0, "vehicles"],
      [{ instrument: "A", weight: 1, x: 1 }],
      "VALUE_INVALID",
      "sleeves[0].vehicles[0].x",
    ],
    [
      "an unknown drift_band key",
      ["drift_band", "abs"],
      1,
      "VALUE_INVALID",
      "drift_band.abs",
    ],
    [
      "an unknown cash key",
      ["cash", "ceiling"],
      1,
      "VALUE_INVALID",
      "cash.ceiling",
    ],
    ["an unknown limits key", ["limits", "x"], 1, "VALUE_INVALID", "limits.x"],
    [
      "an unknown monitoring key",
      ["monitoring", "stale_days"],
      1,
      "VALUE_INVALID",
      "monitoring.stale_days",
    ],
  ])("%s", (_, path, value, code, field) => {
    expect(problems(set(basePolicy(), path, value))).toEqual([[code, field]]);
  });

  it("C1: a document that is not a mapping (an empty file is null) is VALUE_INVALID with no field", () => {
    for (const doc of [null, [], "x", 3]) {
      const r = checkShape(doc);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.problems).toHaveLength(1);
      expect(r.problems[0]).toMatchObject({ code: "VALUE_INVALID" });
      expect(r.problems[0]?.field).toBeUndefined();
    }
  });

  it("C2: a wrong-type container is not looked into, and a wrong type gets no range error", () => {
    expect(problems(set(basePolicy(), ["limits"], "x"))).toEqual([
      ["VALUE_INVALID", "limits"],
    ]);
  });

  it("an unknown key's message lists the allowed keys", () => {
    const r = checkShape(set(basePolicy(), ["drift_band", "abs"], 1));
    expect(r.ok ? "" : r.problems[0]?.message).toBe(
      "unknown key; allowed keys: abs_pp, rel_pct",
    );
  });

  it("C3: an unknown key of 100 code points is cut to 64 plus ..., the message says so", () => {
    const tag = String.fromCodePoint(0xe0041);
    const key = tag.repeat(100);
    const r = checkShape(set(basePolicy(), [key], 1));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.problems).toEqual([
      {
        code: "VALUE_INVALID",
        message: `unknown key (key cut to 64 code points); allowed keys: schema, base_currency, sleeves, drift_band, cash, limits, monitoring`,
        field: `${tag.repeat(64)}...`,
        hint: "correct the value",
      },
    ]);
  });

  it("S3 order: known keys in schema order, then unknown keys in input order; indices ascending", () => {
    const p: P = {
      zeta: 1,
      monitoring: { stale_price_days: -1 },
      sleeves: [
        { id: "a", target: 2, q: 1 },
        { id: "", target: 0.5 },
      ],
      alpha: 1,
      schema: 1,
      cash: { floor: 0.1 },
      limits: basePolicy().limits,
      drift_band: { abs_pp: 1, rel_pct: 1 },
    };
    expect(problems(p)).toEqual([
      ["VALUE_MISSING", "base_currency"],
      ["VALUE_INVALID", "sleeves[0].target"],
      ["VALUE_INVALID", "sleeves[0].q"],
      ["VALUE_MISSING", "sleeves[1].id"],
      ["VALUE_INVALID", "monitoring.stale_price_days"],
      ["VALUE_INVALID", "zeta"],
      ["VALUE_INVALID", "alpha"],
    ]);
  });
});

describe("materialised defaults (ADR-0017)", () => {
  it("criterion 3: omitting monitoring and cash.excess_must_be_labelled applies exactly those 3 defaults", () => {
    const p = basePolicy();
    delete p.monitoring;
    delete (p.cash as P).excess_must_be_labelled;
    const r = checkShape(p);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.defaultsApplied).toEqual([
      "cash.excess_must_be_labelled",
      "monitoring.stale_positions_days",
      "monitoring.stale_price_days",
    ]);
    expect(r.policy.cash.excess_must_be_labelled).toBe(false);
    expect(r.policy.monitoring).toEqual({
      stale_price_days: 7,
      stale_positions_days: 45,
    });
  });

  it("C1: monitoring left empty (null) lists its 2 paths; one inner key given lists the other", () => {
    const empty = checkShape(set(basePolicy(), ["monitoring"], null));
    expect(empty.ok && empty.defaultsApplied).toEqual([
      "monitoring.stale_positions_days",
      "monitoring.stale_price_days",
    ]);
    const one = checkShape(
      set(basePolicy(), ["monitoring"], { stale_price_days: 3 }),
    );
    expect(one.ok && one.defaultsApplied).toEqual([
      "monitoring.stale_positions_days",
    ]);
    expect(one.ok && one.policy.monitoring.stale_price_days).toBe(3);
  });

  it("criterion 9 input: excess_must_be_labelled true stays true, so only an explicit true is true", () => {
    const yes = checkShape(
      set(basePolicy(), ["cash", "excess_must_be_labelled"], true),
    );
    expect(yes.ok && yes.policy.cash.excess_must_be_labelled).toBe(true);
  });
});

describe("policyVersion: the stored bytes and id", () => {
  it("writes every field explicit in schema order, double-quoted strings, id = sha256 of the bytes", () => {
    const r = checkShape(set(basePolicy(), ["monitoring"], undefined));
    if (!r.ok) throw new Error("setup");
    const v = policyVersion(r.policy);
    const text = new TextDecoder().decode(v.bytes);
    expect(v.text).toBe(text);
    expect(v.id).toBe(sha256(v.bytes));
    expect(text.split("\n").filter((l) => !l.startsWith(" "))).toEqual([
      '"schema": 1',
      '"base_currency": "EUR"',
      '"sleeves":',
      '"drift_band":',
      '"cash":',
      '"limits":',
      '"monitoring":',
      "",
    ]);
    expect(text).toContain('"stale_price_days": 7\n');
    expect(text).toContain('"stale_positions_days": 45\n');
    expect(text).toContain('"excess_must_be_labelled": false\n');
  });

  it("criterion 17 at unit level: the stored bytes of a materialised policy rebuild the same bytes and id", () => {
    const r = checkShape(parse(fixture("defaults-omitted.yaml")));
    if (!r.ok) throw new Error("setup");
    const v = policyVersion(r.policy);
    const again = checkShape(parse(v.text));
    if (!again.ok) throw new Error("re-read");
    expect(again.defaultsApplied).toEqual([]);
    expect(policyVersion(again.policy)).toEqual(v);
  });

  it("keeps vehicles in order and omits the key for a sleeve without them", () => {
    const r = checkShape(parse(fixture("valid.yaml")));
    if (!r.ok) throw new Error("setup");
    expect(
      r.policy.sleeves.map((s) => s.vehicles?.map((v) => v.instrument)),
    ).toEqual([["ETF-WORLD", "ETF-EM"], undefined, ["ETF-BOND"], undefined]);
    expect(policyVersion(r.policy).text).not.toContain("null");
  });
});

describe("readStoredPolicy (ADR-0026 gf-arch25 R1)", () => {
  const file = "policy/0001-0123456789abcdef.yaml";
  it("reads the bytes the core wrote", () => {
    const r = checkShape(basePolicy());
    if (!r.ok) throw new Error("setup");
    const v = policyVersion(r.policy);
    expect(readStoredPolicy(v.bytes, file)).toEqual({
      ok: true,
      policy: r.policy,
      text: v.text,
    });
  });

  it.each([
    ["not UTF-8", new Uint8Array([0xff, 0xfe])],
    ["not YAML", new TextEncoder().encode("a: [\n")],
    ["an alias", new TextEncoder().encode('{"a": &v 1, "b": *v}\n')],
    ["not schema 1", new TextEncoder().encode("schema: 2\n")],
  ])(
    "%s gives one FILE_MODIFIED naming the path, no field or line",
    (_, bytes) => {
      const r = readStoredPolicy(bytes, file);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.error).toEqual({
        code: "FILE_MODIFIED",
        message: "the stored version is not a valid policy version",
        file,
        hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
      });
    },
  );
});

function parse(text: string): unknown {
  const r = parseBookNoAliases(text);
  if (!r.ok) throw new Error(r.reason);
  return r.value;
}
