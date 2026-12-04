// Position version schema 1, its bytes and the pure scoped build (ADR-0006,
// ADR-0014 accounts[] and origin, ADR-0018 manual origin; CAP-015 T3). Pure: no
// disk, no clock. Figures stay the decimal strings they were given (ADR-0002
// rule 5); rows are compared field by field as stored strings (ADR-0026 gf-arch22
// item 4). An account id is any non-empty string, kept exactly (ADR-0006 gf-arch25).
import { z } from "zod";
import {
  decodeUtf8,
  fileModified,
  FULL_ID,
  type VersionProblem,
} from "../book/versions.js";
import { sha256 } from "../model/hash.js";
import { isIsoDate } from "../model/date.js";
import { isDecimalString } from "../model/num.js";
import { byCodeUnit } from "../model/order.js";
import type { ErrorCode } from "../codes.js";
import { PARSE_WORK_REASON, parseBook, stringifyBook } from "../model/yaml.js";
import type { Problem } from "../result.js";

const fullId = z.string().regex(FULL_ID);
const account = z.string().min(1);
const decimal = z.string().refine(isDecimalString);
const currency = z.string().regex(/^[A-Z]{3}$/);
const isoDate = z.string().refine(isIsoDate);
const instrument = z.string().regex(/^[A-Z0-9][A-Z0-9._-]*$/);

const positionRow = z.strictObject({
  account,
  instrument,
  quantity: decimal,
  cost_basis: decimal,
  currency,
});
const cashRow = z.strictObject({ account, currency, amount: decimal });
const accountEntry = z.strictObject({ account, as_of: isoDate });
const importOrigin = z.strictObject({
  kind: z.literal("import"),
  account,
  file: fullId,
  format: z.string().min(1),
  source: z.string().min(1),
});
const manualOrigin = z.strictObject({
  kind: z.literal("manual"),
  accounts: z.array(account).min(1),
  file: fullId,
  format: z.literal("trades"),
});

const versionSchema = z
  .strictObject({
    schema: z.literal(1),
    parent: fullId.nullable(),
    origin: z.discriminatedUnion("kind", [importOrigin, manualOrigin]),
    as_of: isoDate,
    accounts: z.array(accountEntry),
    positions: z.array(positionRow),
    cash: z.array(cashRow),
  })
  .superRefine((v, ctx) => {
    // Keys are unique, and every row's account has an accounts entry: the diff and
    // the scoped build key on them.
    const known = new Set<string>();
    for (const a of v.accounts) {
      if (known.has(a.account))
        ctx.addIssue({ code: "custom", message: "dup" });
      known.add(a.account);
    }
    const seen = new Set<string>();
    for (const r of v.positions) {
      const k = JSON.stringify(["p", r.account, r.instrument]);
      if (seen.has(k) || !known.has(r.account)) {
        ctx.addIssue({ code: "custom", message: "row" });
      }
      seen.add(k);
    }
    for (const r of v.cash) {
      const k = JSON.stringify(["c", r.account, r.currency]);
      if (seen.has(k) || !known.has(r.account)) {
        ctx.addIssue({ code: "custom", message: "row" });
      }
      seen.add(k);
    }
  });

export type PositionVersion = z.infer<typeof versionSchema>;
export type PositionRow = z.infer<typeof positionRow>;
export type CashRow = z.infer<typeof cashRow>;
export type AccountEntry = z.infer<typeof accountEntry>;
export type Origin = PositionVersion["origin"];

export type AsOfBeforeHeadCode = Extract<ErrorCode, "AS_OF_BEFORE_HEAD">;

/** A change scoped to one account: its full rows at `asOf` (ADR-0014). */
export interface ScopedChange {
  account: string;
  asOf: string;
  positions: PositionRow[];
  cash: CashRow[];
  origin: Origin;
}

export type BuildResult =
  | { kind: "version"; version: PositionVersion }
  | { kind: "unchanged" }
  | { kind: "refused"; error: Problem<AsOfBeforeHeadCode> };

export const byPositionKey = (a: PositionRow, b: PositionRow) =>
  byCodeUnit(a.account, b.account) || byCodeUnit(a.instrument, b.instrument);
export const byCashKey = (a: CashRow, b: CashRow) =>
  byCodeUnit(a.account, b.account) || byCodeUnit(a.currency, b.currency);
export const byAccount = (a: AccountEntry, b: AccountEntry) =>
  byCodeUnit(a.account, b.account);

function orderedOrigin(o: Origin): Origin {
  return o.kind === "import"
    ? {
        kind: o.kind,
        account: o.account,
        file: o.file,
        format: o.format,
        source: o.source,
      }
    : {
        kind: o.kind,
        accounts: [...o.accounts],
        file: o.file,
        format: o.format,
      };
}

/**
 * The stored bytes of a version: rows sorted by their keys and accounts by account
 * (byCodeUnit), every object in schema key order, through stringifyBook. The id is
 * the SHA-256 of those bytes.
 */
export function serializeVersion(v: PositionVersion): {
  bytes: Uint8Array;
  id: string;
} {
  const text = stringifyBook({
    schema: v.schema,
    parent: v.parent,
    origin: orderedOrigin(v.origin),
    as_of: v.as_of,
    accounts: [...v.accounts]
      .sort(byAccount)
      .map((a) => ({ account: a.account, as_of: a.as_of })),
    positions: [...v.positions].sort(byPositionKey).map((r) => ({
      account: r.account,
      instrument: r.instrument,
      quantity: r.quantity,
      cost_basis: r.cost_basis,
      currency: r.currency,
    })),
    cash: [...v.cash].sort(byCashKey).map((r) => ({
      account: r.account,
      currency: r.currency,
      amount: r.amount,
    })),
  });
  // stringifyBook writes a lone surrogate as an ASCII escape, so the text is well
  // formed; sha256 of the string still throws if it ever is not, rather than letting
  // TextEncoder replace it with U+FFFD.
  const id = sha256(text);
  return { bytes: new TextEncoder().encode(text), id };
}

/**
 * Parses stored bytes. Bytes that do not decode, parse or fit schema 1 give one
 * FILE_MODIFIED naming `file` (ADR-0006 gf-arch25, R1); no figure is returned.
 * Bytes over the parse-work budget get their own fixed message (ADR-0001 "YAML
 * parse work (P4)").
 */
export function parseVersion(
  bytes: Uint8Array,
  file: string,
):
  | { ok: true; version: PositionVersion }
  | { ok: false; error: VersionProblem } {
  const refuse = () => ({
    ok: false as const,
    error: fileModified(
      file,
      "the stored version is not a valid position version",
    ),
  });
  const text = decodeUtf8(bytes);
  if (text === null) return refuse();
  const parsed = parseBook(text);
  if (!parsed.ok) {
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
  const checked = versionSchema.safeParse(parsed.value);
  return checked.success ? { ok: true, version: checked.data } : refuse();
}

function sameRows<R>(
  a: readonly R[],
  b: readonly R[],
  order: (x: R, y: R) => number,
  fields: readonly (keyof R)[],
): boolean {
  if (a.length !== b.length) return false;
  const x = [...a].sort(order);
  const y = [...b].sort(order);
  return x.every((r, i) => fields.every((f) => r[f] === (y[i] as R)[f]));
}

const POSITION_FIELDS = [
  "account",
  "instrument",
  "quantity",
  "cost_basis",
  "currency",
] as const;
const CASH_FIELDS = ["account", "currency", "amount"] as const;

/**
 * Builds the next version from the head and a change scoped to one account
 * (ADR-0014). Other accounts' rows and accounts entries are carried forward as
 * the same objects, so their serialised lines are byte-identical.
 */
export function buildScoped(
  head: PositionVersion | null,
  headId: string | null,
  change: ScopedChange,
): BuildResult {
  if ((head === null) !== (headId === null)) {
    throw new TypeError(
      "buildScoped: head and headId must both be given or both null",
    );
  }
  const own = (r: { account: string }) => r.account === change.account;
  if (!change.positions.every(own) || !change.cash.every(own)) {
    throw new TypeError("buildScoped: a row names another account");
  }
  // ADR-0021 rule 7: the revision scope comes from origin.account, so it must be
  // the change account. The message holds no book text (CAP-015 C3).
  if (
    change.origin.kind === "import" &&
    change.origin.account !== change.account
  ) {
    throw new TypeError("buildScoped: the import origin names another account");
  }
  const current = head?.accounts.find(own);
  if (current !== undefined && head !== null) {
    // ISO dates compare in calendar order as strings.
    if (change.asOf < current.as_of) {
      return {
        kind: "refused",
        error: {
          code: "AS_OF_BEFORE_HEAD",
          message: "the as-of is earlier than the account's current as-of",
          field: "as-of",
          hint: "pass an as-of on or after the account's current as-of",
        },
      };
    }
    if (
      change.asOf === current.as_of &&
      sameRows(
        head.positions.filter(own),
        change.positions,
        byPositionKey,
        POSITION_FIELDS,
      ) &&
      sameRows(head.cash.filter(own), change.cash, byCashKey, CASH_FIELDS)
    ) {
      return { kind: "unchanged" };
    }
  }
  const other = (r: { account: string }) => r.account !== change.account;
  const version: PositionVersion = {
    schema: 1,
    parent: headId,
    origin: change.origin,
    as_of: change.asOf,
    accounts: [
      ...(head?.accounts.filter(other) ?? []),
      { account: change.account, as_of: change.asOf },
    ].sort(byAccount),
    positions: [
      ...(head?.positions.filter(other) ?? []),
      ...change.positions,
    ].sort(byPositionKey),
    cash: [...(head?.cash.filter(other) ?? []), ...change.cash].sort(byCashKey),
  };
  return { kind: "version", version };
}
