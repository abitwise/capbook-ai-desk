// Policy schema 1 (ADR-0006, ADR-0017 defaults) and its stored bytes (CAP-010 T1).
// Pure: no disk. The shape check (S3) gives the ADR-0026 gf-arch25 codes: a
// required key missing, null or "" is VALUE_MISSING (C1); a wrong type, range,
// pattern or unknown key is VALUE_INVALID, one error per path, and a container of
// the wrong type is not looked into (C2); an unknown key in `field` keeps its first
// 64 code points (C3). The walk emits faults in the S3 order by construction:
// known keys in schema order, then unknown keys in input order, indices ascending,
// a path before the paths it prefixes. Messages and hints are fixed text.
import {
  fileModified,
  decodeUtf8,
  type VersionProblem,
} from "../book/versions.js";
import type { ErrorCode } from "../codes.js";
import { sha256 } from "../model/hash.js";
import { byCodeUnit } from "../model/order.js";
import { PARSE_WORK_REASON, parseBook, stringifyBook } from "../model/yaml.js";
import type { Problem } from "../result.js";

export interface Vehicle {
  instrument: string;
  weight: number;
}
export interface Sleeve {
  id: string;
  target: number;
  vehicles?: Vehicle[];
}
/** A materialised policy: every defaulted field explicit (ADR-0017). */
export interface Policy {
  schema: 1;
  base_currency: string;
  sleeves: Sleeve[];
  drift_band: { abs_pp: number; rel_pct: number };
  cash: { floor: number; excess_must_be_labelled: boolean };
  limits: {
    position_max_at_cost: number;
    position_max_at_market: number;
    sector_max: number;
    country_max: number;
    non_base_currency_max: number;
  };
  monitoring: { stale_price_days: number; stale_positions_days: number };
}

export type ShapeCode = Extract<ErrorCode, "VALUE_MISSING" | "VALUE_INVALID">;
export type ShapeProblem = Problem<ShapeCode>;

export type ShapeResult =
  | {
      ok: true;
      policy: Policy;
      /** The paths whose default was applied, sorted by code unit. */
      defaultsApplied: string[];
    }
  | { ok: false; problems: [ShapeProblem, ...ShapeProblem[]] };

type Spec =
  | { t: "num"; min: number; max?: number; int?: true; msg: string }
  | { t: "str"; re?: RegExp; msg?: string }
  | { t: "bool" }
  | { t: "one" }
  | { t: "map"; keys: readonly Field[] }
  | { t: "list"; item: Spec };
/** [key, spec, default]: no default means required. */
type Field = readonly [string, Spec, unknown?];

const share: Spec = { t: "num", min: 0, max: 1, msg: "a number from 0 to 1" };
const atLeast0: Spec = { t: "num", min: 0, msg: "a number of 0 or more" };
const days: Spec = {
  t: "num",
  min: 0,
  int: true,
  msg: "a whole number of 0 or more",
};
// ADR-0006 gives no sleeve-id or vehicle-instrument pattern: any non-empty
// string, kept exactly (the ADR-0006 gf-arch25 account-id precedent). An unknown
// instrument is INSTRUMENT_UNKNOWN in S4.
const text: Spec = { t: "str" };

const POLICY: Spec = {
  t: "map",
  keys: [
    ["schema", { t: "one" }],
    [
      "base_currency",
      { t: "str", re: /^[A-Z]{3}$/, msg: "an ISO 4217 code, three capitals" },
    ],
    [
      "sleeves",
      {
        t: "list",
        item: {
          t: "map",
          keys: [
            ["id", text],
            ["target", share],
            [
              "vehicles",
              {
                t: "list",
                item: {
                  t: "map",
                  keys: [
                    ["instrument", text],
                    ["weight", share],
                  ],
                },
              },
              null,
            ],
          ],
        },
      },
    ],
    [
      "drift_band",
      {
        t: "map",
        keys: [
          ["abs_pp", atLeast0],
          ["rel_pct", atLeast0],
        ],
      },
    ],
    [
      "cash",
      {
        t: "map",
        keys: [
          ["floor", share],
          ["excess_must_be_labelled", { t: "bool" }, false],
        ],
      },
    ],
    [
      "limits",
      {
        t: "map",
        keys: [
          ["position_max_at_cost", share],
          ["position_max_at_market", share],
          ["sector_max", share],
          ["country_max", share],
          ["non_base_currency_max", share],
        ],
      },
    ],
    [
      "monitoring",
      {
        t: "map",
        keys: [
          ["stale_price_days", days, 7],
          ["stale_positions_days", days, 45],
        ],
      },
      {},
    ],
  ],
};

const KEY_CUT = 64;
const HINT_MISSING = "add the value";
const HINT_INVALID = "correct the value";

type Seg = string | number;
const fieldOf = (path: readonly Seg[]) =>
  path
    .map((s, i) => (typeof s === "number" ? `[${s}]` : i === 0 ? s : `.${s}`))
    .join("");

function isMap(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * `key` cut to its first 64 code points plus `...`; never splits a surrogate pair.
 * Also the instruments check's unknown-key cut (ADR-0026 C3, CAP-011).
 */
export function cutKey(key: string): { text: string; cut: boolean } {
  let count = 0;
  let end = 0;
  for (const ch of key) {
    if (count === KEY_CUT)
      return { text: `${key.slice(0, end)}...`, cut: true };
    count += 1;
    end += ch.length;
  }
  return { text: key, cut: false };
}

class Walk {
  readonly problems: ShapeProblem[] = [];
  readonly defaults: string[] = [];

  private bad(code: ShapeCode, path: readonly Seg[], message: string): void {
    const hint = code === "VALUE_MISSING" ? HINT_MISSING : HINT_INVALID;
    this.problems.push(
      path.length === 0
        ? { code, message, hint }
        : { code, message, field: fieldOf(path), hint },
    );
  }

  /** The checked value, or undefined after pushing its fault(s). */
  check(v: unknown, spec: Spec, path: Seg[]): unknown {
    switch (spec.t) {
      case "one":
        if (v === 1) return 1;
        return this.bad("VALUE_INVALID", path, "schema must be 1");
      case "bool":
        if (typeof v === "boolean") return v;
        return this.bad(
          "VALUE_INVALID",
          path,
          "the value must be true or false",
        );
      case "num": {
        const ok =
          typeof v === "number" &&
          Number.isFinite(v) &&
          v >= spec.min &&
          (spec.max === undefined || v <= spec.max) &&
          (spec.int !== true || Number.isSafeInteger(v));
        if (ok) return v;
        return this.bad("VALUE_INVALID", path, `the value must be ${spec.msg}`);
      }
      case "str":
        if (typeof v !== "string") {
          return this.bad("VALUE_INVALID", path, "the value must be a string");
        }
        if (spec.re !== undefined && !spec.re.test(v)) {
          return this.bad(
            "VALUE_INVALID",
            path,
            `the value must be ${spec.msg ?? "valid"}`,
          );
        }
        return v;
      case "list": {
        if (!Array.isArray(v)) {
          return this.bad("VALUE_INVALID", path, "the value must be a list");
        }
        const out: unknown[] = [];
        let ok = true;
        v.forEach((item, i) => {
          const got = this.check(item, spec.item, [...path, i]);
          if (got === undefined) ok = false;
          out.push(got);
        });
        return ok ? out : undefined;
      }
      case "map":
        return this.map(v, spec.keys, path);
    }
  }

  private map(v: unknown, keys: readonly Field[], path: Seg[]): unknown {
    if (!isMap(v)) {
      return this.bad(
        "VALUE_INVALID",
        path,
        path.length === 0
          ? "the policy file is not a YAML map"
          : "the value must be a map",
      );
    }
    const out: Record<string, unknown> = {};
    let ok = true;
    for (const [key, spec, dflt] of keys) {
      const at = [...path, key];
      const given = Object.hasOwn(v, key) ? v[key] : undefined;
      const absent = given === undefined || given === null;
      if (absent && dflt !== undefined) {
        // C1: an optional key that is null is omitted; a map default is walked so
        // its inner defaults apply and are listed.
        if (dflt === null) continue;
        if (spec.t === "map") out[key] = this.map({}, spec.keys, at);
        else {
          out[key] = dflt;
          this.defaults.push(fieldOf(at));
        }
        continue;
      }
      if (absent || (given === "" && spec.t === "str")) {
        this.bad("VALUE_MISSING", at, "a required value is missing or empty");
        ok = false;
        continue;
      }
      const got = this.check(given, spec, at);
      if (got === undefined) ok = false;
      else out[key] = got;
    }
    const allowed = keys.map(([k]) => k);
    for (const key of Object.keys(v)) {
      if (allowed.includes(key)) continue;
      const shown = cutKey(key);
      this.bad(
        "VALUE_INVALID",
        [...path, shown.text],
        `unknown key${shown.cut ? ` (key cut to ${KEY_CUT} code points)` : ""}; allowed keys: ${allowed.join(", ")}`,
      );
      ok = false;
    }
    return ok ? out : undefined;
  }
}

/** S3: the shape of a parsed policy file, with its defaults materialised. */
export function checkShape(value: unknown): ShapeResult {
  const walk = new Walk();
  const policy = walk.check(value, POLICY, []) as Policy | undefined;
  const [first, ...rest] = walk.problems;
  if (first !== undefined) return { ok: false, problems: [first, ...rest] };
  if (policy === undefined) {
    throw new TypeError("checkShape: no policy and no problem");
  }
  return { ok: true, policy, defaultsApplied: walk.defaults.sort(byCodeUnit) };
}

/** The stored version: every field explicit, in schema key order, through stringifyBook. */
export function policyVersion(p: Policy): {
  bytes: Uint8Array;
  id: string;
  text: string;
} {
  const text = stringifyBook({
    schema: p.schema,
    base_currency: p.base_currency,
    sleeves: p.sleeves.map((s) =>
      s.vehicles === undefined
        ? { id: s.id, target: s.target }
        : {
            id: s.id,
            target: s.target,
            vehicles: s.vehicles.map((v) => ({
              instrument: v.instrument,
              weight: v.weight,
            })),
          },
    ),
    drift_band: { abs_pp: p.drift_band.abs_pp, rel_pct: p.drift_band.rel_pct },
    cash: {
      floor: p.cash.floor,
      excess_must_be_labelled: p.cash.excess_must_be_labelled,
    },
    limits: {
      position_max_at_cost: p.limits.position_max_at_cost,
      position_max_at_market: p.limits.position_max_at_market,
      sector_max: p.limits.sector_max,
      country_max: p.limits.country_max,
      non_base_currency_max: p.limits.non_base_currency_max,
    },
    monitoring: {
      stale_price_days: p.monitoring.stale_price_days,
      stale_positions_days: p.monitoring.stale_positions_days,
    },
  });
  return { bytes: new TextEncoder().encode(text), id: sha256(text), text };
}

/**
 * Parses stored policy bytes (aliases refused, ADR-0001 gf-arch42). Bytes that do
 * not decode, parse or fit schema 1 give one FILE_MODIFIED naming `file` (ADR-0026
 * gf-arch25 R1); no figure is returned.
 */
export function readStoredPolicy(
  bytes: Uint8Array,
  file: string,
): { ok: true; policy: Policy } | { ok: false; error: VersionProblem } {
  const refuse = () => ({
    ok: false as const,
    error: fileModified(
      file,
      "the stored version is not a valid policy version",
    ),
  });
  const decoded = decodeUtf8(bytes);
  if (decoded === null) return refuse();
  const parsed = parseBook(decoded);
  if (!parsed.ok) {
    // P4 (ADR-0026 gf-arch50): an intact version over the parse-work budget.
    return parsed.reason === PARSE_WORK_REASON
      ? {
          ok: false,
          error: fileModified(
            file,
            "the stored version needs more parse work than the limit allows",
          ),
        }
      : refuse();
  }
  const shaped = checkShape(parsed.value);
  if (!shaped.ok) return refuse();
  return { ok: true, policy: shaped.policy };
}
