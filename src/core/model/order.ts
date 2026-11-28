/**
 * Compares two strings by UTF-16 code unit (ADR-0002 rule 3).
 * Locale-free: the same order on every machine, unlike localeCompare.
 */
export function byCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
