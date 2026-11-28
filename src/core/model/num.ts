// The single rounding point for displayed numbers (ADR-0002 rule 5, num.ts contract).
// toFixed's result is fixed by the spec and does not depend on locale.
// No formatter returns a negative zero: a result matching ^-0(\.0+)?$ loses its "-".

const LIMIT = 1e21; // toFixed switches to exponent notation at 1e21.
const NEGATIVE_ZERO = /^-0(\.0+)?$/;

function checkFormattable(x: number, what = String(x)): void {
  if (!Number.isFinite(x) || Math.abs(x) >= LIMIT) {
    throw new RangeError(`cannot format ${what}: not finite or |x| >= 1e21`);
  }
}

/** Names a refused value without calling String() on a non-number. */
function nameOf(x: unknown): string {
  if (typeof x === "number") return String(x);
  if (x === null || x === undefined) return String(x);
  if (Array.isArray(x)) return "an array";
  return typeof x === "object" ? "an object" : `a ${typeof x}`;
}

/** Refuses a non-number before any scaling; names it by typeof (String() can throw). */
function checkNumber(x: unknown): asserts x is number {
  if (typeof x !== "number" || !Number.isFinite(x)) {
    throw new RangeError(`cannot format ${nameOf(x)}: not a finite number`);
  }
}

function dropNegativeZero(s: string): string {
  return NEGATIVE_ZERO.test(s) ? s.slice(1) : s;
}

/** Amount with 2 decimals. */
export function formatAmount(x: number): string {
  checkNumber(x);
  checkFormattable(x);
  return dropNegativeZero(x.toFixed(2));
}

/**
 * Weight as percentage points with 2 decimals; x is a fraction (0.1234 -> "12.34").
 * The x100 for display happens only here; the range check runs on the scaled value.
 */
export function formatWeight(x: number): string {
  checkNumber(x);
  const points = x * 100;
  checkFormattable(points, `${String(x)} (x100 = ${String(points)})`);
  return dropNegativeZero(points.toFixed(2));
}

/** Quantity with up to 6 decimals; trailing fraction zeros and a bare dot removed. */
export function formatQuantity(x: number): string {
  checkNumber(x);
  checkFormattable(x);
  // toFixed(6) always has a dot, so only zeros after it are stripped.
  return dropNegativeZero(x.toFixed(6).replace(/0+$/, "").replace(/\.$/, ""));
}

const DECIMAL_STRING = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/;

/** True for a decimal string per ADR-0002 rule 5; false for any non-string. */
export function isDecimalString(s: unknown): boolean {
  return typeof s === "string" && DECIMAL_STRING.test(s);
}
