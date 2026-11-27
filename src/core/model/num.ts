// The single rounding point for displayed numbers (ADR-0002 rule 5).
// toFixed's result is fixed by the spec and does not depend on locale.
// Negative zero keeps toFixed's literal "-0.00" / "-0" until the Architect
// decides (CAP-005 plan, open item).

const LIMIT = 1e21; // toFixed switches to exponent notation at 1e21.

function checkFormattable(x: number): void {
  if (!Number.isFinite(x) || Math.abs(x) >= LIMIT) {
    throw new RangeError(
      `cannot format ${String(x)}: not finite or |x| >= 1e21`,
    );
  }
}

/** Amount with 2 decimals. */
export function formatAmount(x: number): string {
  checkFormattable(x);
  return x.toFixed(2);
}

/** Weight with 2 decimals, in the unit the caller displays (no scaling here). */
export function formatWeight(x: number): string {
  checkFormattable(x);
  return x.toFixed(2);
}

/** Quantity with up to 6 decimals; trailing fraction zeros and a bare dot removed. */
export function formatQuantity(x: number): string {
  checkFormattable(x);
  // toFixed(6) always has a dot, so only zeros after it are stripped.
  return x.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
}

const DECIMAL_STRING = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/;

/** True for a decimal string per ADR-0002 rule 5; false for any non-string. */
export function isDecimalString(s: unknown): boolean {
  return typeof s === "string" && DECIMAL_STRING.test(s);
}
