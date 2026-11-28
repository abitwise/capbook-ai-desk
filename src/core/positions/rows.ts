// Generic row validation for a positions CSV (CAP-016, ADR-0006, ADR-0026).
// Figures stay decimal strings: the sign is decided on the string, after the
// ADR-0002 rule 5 pattern, and never through a number. No cell is trimmed,
// evaluated or altered (NFR-14). Messages and hints never carry cell content.

import { isDecimalString } from "../model/num.js";
import type { CsvProblem, CsvTable } from "./csv.js";

export interface CsvRow {
  /** Line where the record starts. */
  line: number;
  account: string;
  type: "position" | "cash";
  currency: string;
  instrument?: string;
  isin?: string;
  symbol?: string;
  quantity?: string;
  cost_basis?: string;
  amount?: string;
}

export type RowsResult =
  | { ok: true; rows: CsvRow[] }
  /** `rows` holds every row that passed the cells step; it is empty on a header fault. */
  | { ok: false; errors: CsvProblem[]; rows: CsvRow[] };

const COLUMNS = [
  "account",
  "type",
  "instrument",
  "isin",
  "symbol",
  "quantity",
  "cost_basis",
  "currency",
  "amount",
] as const;
type Column = (typeof COLUMNS)[number];
const IDENTIFIERS = ["instrument", "isin", "symbol"] as const;

const CURRENCY = /^[A-Z]{3}$/;
const ZERO = /^-?0(\.0+)?$/;
const DECIMAL_COMMA = /^-?[0-9]+,[0-9]+$/;

function isColumn(name: string): name is Column {
  return (COLUMNS as readonly string[]).includes(name);
}

type Keyed = { key: number; problem: CsvProblem };

/** Header stage (line 1): lists every fault. `types` are the valid row types seen. */
function checkHeader(header: string[], types: Set<string>): CsvProblem[] {
  const errors: CsvProblem[] = [];
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const name of header) {
    if (!isColumn(name)) {
      errors.push({
        code: "COLUMN_UNKNOWN",
        message: "unknown column",
        line: 1,
        field: name,
        hint: `the columns are ${COLUMNS.join(", ")}`,
      });
    } else if (seen.has(name) && !repeated.has(name)) {
      repeated.add(name);
      errors.push({
        code: "COLUMN_DUPLICATE",
        message: "column named more than once",
        line: 1,
        field: name,
      });
    }
    seen.add(name);
  }
  const need: (Column | "instrument-group")[] = ["account", "type", "currency"];
  if (types.has("position")) {
    need.push("instrument-group", "quantity", "cost_basis");
  }
  if (types.has("cash")) need.push("amount");
  for (const column of need) {
    if (column === "instrument-group") {
      if (IDENTIFIERS.some((name) => seen.has(name))) continue;
      errors.push({
        code: "COLUMN_MISSING",
        message: "required column missing: one of instrument, isin or symbol",
        line: 1,
        field: "instrument",
        hint: "add the column",
      });
    } else if (!seen.has(column)) {
      errors.push({
        code: "COLUMN_MISSING",
        message: "required column missing",
        line: 1,
        field: column,
        hint: "add the column",
      });
    }
  }
  return errors;
}

/**
 * Validates a table against the ADR-0006 columns. The header stage stops the
 * validation; the cells step lists every failing row and field and returns the rows
 * that passed. `expectedAccount` is compared byte for byte.
 */
export function validateRows(
  table: CsvTable,
  expectedAccount: string,
): RowsResult {
  const index = new Map<string, number>();
  table.header.forEach((name, at) => {
    if (!index.has(name)) index.set(name, at);
  });
  const typeAt = index.get("type");
  const cellOf = (fields: string[], name: Column): string | undefined => {
    const at = index.get(name);
    const value = at === undefined ? undefined : fields[at];
    return value === "" ? undefined : value;
  };
  const typeOf = (fields: string[]): "position" | "cash" | undefined => {
    const value = typeAt === undefined ? undefined : fields[typeAt];
    return value === "position" || value === "cash" ? value : undefined;
  };

  const types = new Set<string>();
  for (const record of table.records) {
    const type = typeOf(record.fields);
    if (type !== undefined) types.add(type);
  }
  const headerErrors = checkHeader(table.header, types);
  if (headerErrors.length > 0) {
    return { ok: false, errors: headerErrors, rows: [] };
  }

  const errors: CsvProblem[] = [];
  const rows: CsvRow[] = [];
  for (const { line, fields } of table.records) {
    const found: Keyed[] = [];
    const add = (
      column: Column,
      code: CsvProblem["code"],
      message: string,
      hint?: string,
    ): void => {
      const problem: CsvProblem = { code, message, line, field: column };
      if (hint !== undefined) problem.hint = hint;
      found.push({ key: index.get(column) ?? 0, problem });
    };
    const missing = (column: Column): void =>
      add(column, "VALUE_MISSING", "value missing");
    const type = typeOf(fields);
    const row: CsvRow = {
      line,
      account: cellOf(fields, "account") ?? "",
      type: type ?? "position",
      currency: cellOf(fields, "currency") ?? "",
    };

    const account = cellOf(fields, "account");
    if (account === undefined) missing("account");
    else if (account !== expectedAccount) {
      add(
        "account",
        "ROW_ACCOUNT_MISMATCH",
        "account differs from the expected account",
      );
    }
    if (type === undefined) {
      if (cellOf(fields, "type") === undefined) missing("type");
      else add("type", "VALUE_INVALID", "type must be position or cash");
    }
    const currency = cellOf(fields, "currency");
    if (currency === undefined) missing("currency");
    else if (!CURRENCY.test(currency)) {
      add(
        "currency",
        "VALUE_INVALID",
        "currency must be three capital letters",
      );
    }

    const figure = (column: "quantity" | "cost_basis" | "amount"): void => {
      const value = cellOf(fields, column);
      if (value === undefined) return missing(column);
      if (!isDecimalString(value)) {
        return DECIMAL_COMMA.test(value)
          ? add(
              column,
              "DECIMAL_INVALID",
              "decimal comma found",
              "use '.' as the decimal point",
            )
          : add(column, "DECIMAL_INVALID", "not a decimal number");
      }
      row[column] = value;
      if (
        column === "quantity" &&
        (ZERO.test(value) || value.startsWith("-"))
      ) {
        add(column, "VALUE_INVALID", "quantity must be greater than 0");
      } else if (column === "cost_basis" && value.startsWith("-")) {
        add(
          column,
          "VALUE_INVALID",
          "cost_basis must be 0 or greater, written without a sign",
        );
      }
    };
    const unused = (columns: readonly Column[]): void => {
      for (const column of columns) {
        const value = cellOf(fields, column);
        if (value === undefined) continue;
        add(column, "VALUE_INVALID", "cell not used by this row type");
      }
    };

    if (type === "position") {
      let identified = false;
      for (const name of IDENTIFIERS) {
        const value = cellOf(fields, name);
        if (value === undefined) continue;
        row[name] = value;
        identified = true;
      }
      if (!identified) {
        const at = IDENTIFIERS.find((name) => index.has(name)) ?? "instrument";
        found.push({
          key: index.get(at) ?? 0,
          problem: {
            code: "VALUE_MISSING",
            message: "position row has no instrument, isin or symbol",
            line,
            field: "instrument",
          },
        });
      }
      figure("quantity");
      figure("cost_basis");
      unused(["amount"]);
    } else if (type === "cash") {
      figure("amount");
      unused([...IDENTIFIERS, "quantity", "cost_basis"]);
    }

    if (found.length === 0) {
      rows.push(row);
    } else {
      found.sort((a, b) => a.key - b.key); // stable: header column order
      errors.push(...found.map((f) => f.problem));
    }
  }
  return errors.length === 0 ? { ok: true, rows } : { ok: false, errors, rows };
}
