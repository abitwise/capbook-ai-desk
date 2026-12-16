// `show <record>` (CAP-026; ADR-0032 decision 1): builds one section a pack left
// out again, and gives it only when its bytes are the ones the pack left out. A
// read: no lock, no write. No path is built from an argument before the record
// form and the kind's own form have passed.
import { readHeads } from "../book/versions.js";
import type { ErrorCode } from "../codes.js";
import { sha256 } from "../model/hash.js";
import { fail, succeed, type CliResult } from "../result.js";
import type { PackBuilder } from "./builders.js";
import { argForm, brokenRules, id16, kindsOf, sectionText } from "./pack.js";

const COMMAND = "show";
const RECORD = /^([a-z][a-z0-9-]{0,31}):([^:@]+)@([0-9a-f]{16})$/;

export function show(
  root: string,
  asOf: string,
  record: string,
  builders: readonly PackBuilder[],
): CliResult {
  const refuse = (code: ErrorCode, message: string) =>
    fail(
      COMMAND,
      asOf,
      [
        {
          code,
          message,
          field: "record",
          hint: "build the pack again with capdesk context and use a record from its Omitted list",
        },
      ],
      { record },
    );
  const [, name = "", arg = "", hash16] = RECORD.exec(record) ?? [];
  if (!argForm(arg)) {
    return refuse(
      "REF_MALFORMED",
      "the record is not in the form <kind>:<arg>@<16 hex digits>",
    );
  }
  const kinds = kindsOf(builders);
  if (kinds === null) return fail(COMMAND, asOf, brokenRules().errors);
  const kind = kinds.get(name);
  if (kind === undefined) {
    return refuse("REF_KIND_UNKNOWN", "no pack section has this record kind");
  }
  if (!kind.validArg(arg)) {
    return refuse(
      "REF_MALFORMED",
      "the record's argument is not in the form its kind takes",
    );
  }
  const heads = readHeads(root);
  if (!heads.ok) return fail(COMMAND, asOf, heads.errors);
  const found = kind.section({ root, asOf, heads }, arg);
  if (!found.ok) return fail(COMMAND, asOf, found.errors, found.data);
  const built =
    found.value === null ? undefined : sectionText(found.value, heads);
  if (built?.ok === false) return fail(COMMAND, asOf, built.errors, built.data);
  const id = built === undefined ? undefined : sha256(built.value);
  if (built === undefined || id === undefined || id16(id) !== hash16) {
    return refuse("REF_NOT_FOUND", "the book gives no section for this record");
  }
  return succeed(COMMAND, asOf, {
    record,
    id,
    bytes: Buffer.byteLength(built.value, "utf8"),
    section: built.value,
  });
}
