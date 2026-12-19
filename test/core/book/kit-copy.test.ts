// CAP-028: the book's own copy of the kit, read against the install record (ADR-0005
// rule 5, ADR-0030 decision 8). Every row of the plan's error table (note e85d92a5).
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { bookKit } from "../../../src/core/book/kit-copy.js";
import { makeBook } from "../../helpers/book.js";
import { CHARTER, generateFrom, kitWith } from "../../helpers/cap028.js";
import { sha256Hex, testWrite } from "../../helpers/doctor.js";

const COPY = ".capdesk/kit/charter.md";
const RECORD = ".capdesk/install.json";
const HINT_A =
  "move the file out of the book if it is there, then run capdesk adapter generate --harness <h>";
const HINT_B =
  "run capdesk adapter generate --harness <h>; it writes the kit files again";

function generated(): string {
  const root = makeBook();
  generateFrom(root, kitWith({}));
  return root;
}
const read = (root: string, file = "charter.md") => {
  const kit = bookKit(root);
  if (kit === null) throw new Error("no kit copy");
  return kit(file);
};
const refusal = (code: string, message: string, hint: string, file = COPY) => ({
  ok: false,
  errors: [{ code, message, file, hint }],
});

it("gives the copy's text when its bytes are the record's", () => {
  expect(read(generated())).toEqual({ ok: true, value: CHARTER });
});

it.each<[string, (root: string) => void]>([
  ["no record", () => undefined],
  [
    "a record with no kit_version",
    (root) => testWrite(root, { [RECORD]: '{"files":[]}' }),
  ],
  [
    "a record whose kit_version is not in the written form",
    (root) =>
      testWrite(root, {
        [RECORD]: JSON.stringify({ files: [], kit_version: "1\n## Omitted" }),
      }),
  ],
])("%s: null", (_, change) => {
  const root = makeBook();
  change(root);
  expect(bookKit(root)).toBeNull();
});

it.each<[string, (file: string) => void, ReturnType<typeof refusal>]>([
  [
    "other bytes",
    (file) => writeFileSync(file, CHARTER.replace("D", "d")),
    refusal(
      "FILE_MODIFIED",
      "the book's kit file differs from the install record",
      HINT_A,
    ),
  ],
  [
    "over the size limit",
    (file) => writeFileSync(file, "x".repeat(65537)),
    refusal(
      "FILE_MODIFIED",
      "the book's kit file differs from the install record",
      HINT_A,
    ),
  ],
  [
    "a directory",
    (file) => {
      rmSync(file);
      mkdirSync(file);
    },
    refusal(
      "FILE_MODIFIED",
      "the book's kit file is not a regular file",
      HINT_A,
    ),
  ],
  [
    "unreadable",
    (file) => chmodSync(file, 0o000),
    refusal(
      "FILE_MODIFIED",
      "the book's kit file cannot be read (EACCES)",
      HINT_A,
    ),
  ],
  [
    "missing",
    (file) => rmSync(file),
    refusal("FILE_MISSING", "the book's kit file is missing", HINT_B),
  ],
])("%s: the one error", (_, damage, expected) => {
  const root = generated();
  damage(path.join(root, COPY));
  expect(read(root)).toEqual(expected);
});

it("a file the record does not list: FILE_MISSING", () => {
  const root = generated();
  expect(read(root, "extra.md")).toEqual(
    refusal(
      "FILE_MISSING",
      "the install record does not list this kit file",
      HINT_A,
      ".capdesk/kit/extra.md",
    ),
  );
});

it("a copy that matches the record but is not UTF-8: KIT_INVALID", () => {
  const root = generated();
  const bytes = new Uint8Array([0x23, 0xff]);
  const record = JSON.parse(readFileSync(path.join(root, RECORD), "utf8")) as {
    files: { path: string; sha256: string }[];
  };
  for (const f of record.files) {
    if (f.path === COPY) f.sha256 = sha256Hex(bytes);
  }
  writeFileSync(path.join(root, COPY), bytes);
  writeFileSync(path.join(root, RECORD), JSON.stringify(record));
  expect(read(root)).toEqual(
    refusal("KIT_INVALID", "the book's copy of the kit is not valid", HINT_B),
  );
});
