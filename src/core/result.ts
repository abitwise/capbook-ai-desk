// The result object every command returns and `--json` serialises (ADR-0007).
// Imports only codes.ts (ADR-0007 gf-arch8).
import { CODES, type ErrorCode, type WarningCode } from "./codes.js";

export interface Problem<C extends string> {
  code: C;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}

/** A non-empty error list, the shape `fail` takes. */
export type Errors = [Problem<ErrorCode>, ...Problem<ErrorCode>[]];

export interface CliResult {
  ok: boolean;
  command: string;
  as_of: string;
  data: Record<string, unknown>;
  errors: Problem<ErrorCode>[];
  warnings: Problem<WarningCode>[];
}

export function succeed(
  command: string,
  asOf: string,
  data: Record<string, unknown>,
  warnings: Problem<WarningCode>[] = [],
): CliResult {
  return { ok: true, command, as_of: asOf, data, errors: [], warnings };
}

/** The non-empty tuple makes `ok: false` with no error unbuildable. */
export function fail(
  command: string,
  asOf: string,
  errors: [Problem<ErrorCode>, ...Problem<ErrorCode>[]],
  data: Record<string, unknown> = {},
): CliResult {
  return { ok: false, command, as_of: asOf, data, errors, warnings: [] };
}

/** 0 when ok; else 1 if any error is of the exit-1 class, else 2 (ADR-0007). */
export function exitCodeFor(result: CliResult): 0 | 1 | 2 {
  if (result.ok) return 0;
  return result.errors.some((e) => CODES[e.code].exit === 1) ? 1 : 2;
}
