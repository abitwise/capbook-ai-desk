// CAP-128 QE criterion 7 edges: the uniqueness check covers the whole master (a repeat
// far apart, at the end of a long list), a repeat that only the YAML form hides (one id
// quoted, one plain), and a schema fault that comes after the repeat in file order.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  readInstruments,
  readMaster,
} from "../../../src/core/instruments/master.js";
import { tempDir } from "../../helpers/book.js";

function book(content: string): string {
  const root = tempDir();
  writeFileSync(path.join(root, "instruments.yaml"), content);
  return root;
}

const modified = (message: string) => ({
  ok: false,
  errors: [
    {
      code: "FILE_MODIFIED",
      message,
      file: "instruments.yaml",
      hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
    },
  ],
});
const REPEAT = modified(
  "the instrument master holds an instrument id more than once",
);
const SCHEMA = modified(
  "the instrument master does not fit the instruments schema",
);

const e = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: "n",
  type: "fund",
  currency: "EUR",
  ...extra,
});
const many = (n: number) =>
  Array.from({ length: n }, (_, i) => e(`QX${String(i).padStart(5, "0")}`));

describe("readMaster: a repeated id, QE edges (CAP-128 criterion 7)", () => {
  it("the first id repeated as the last of 2001 entries: the error", () => {
    const list = many(2000);
    const text = JSON.stringify([...list, e("QX00000")]);
    expect(readMaster(book(text))).toEqual(REPEAT);
  });

  it("2000 unique ids: read in file order", () => {
    const list = many(2000);
    const r = readMaster(book(JSON.stringify(list)));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.entries.map((x) => x.id)).toEqual(list.map((x) => x.id));
  });

  it("two pairs of repeats: still one error", () => {
    const text = JSON.stringify([e("QA"), e("QB"), e("QA"), e("QB")]);
    expect(readMaster(book(text))).toEqual(REPEAT);
  });

  it("block-style YAML, one id quoted and one plain: the same id, the error", () => {
    const text = [
      "- id: QA-1",
      "  name: n",
      "  type: fund",
      "  currency: EUR",
      "- id: 'QA-1'",
      "  name: n",
      "  type: fund",
      "  currency: USD",
      "",
    ].join("\n");
    expect(readMaster(book(text))).toEqual(REPEAT);
    expect(readInstruments(book(text))).toEqual(REPEAT);
  });

  it("a repeat first, then a schema fault later in the file: the schema message alone", () => {
    const text = JSON.stringify([e("QA"), e("QA"), e("QC", { type: "bogus" })]);
    expect(readMaster(book(text))).toEqual(SCHEMA);
  });

  it("a repeat whose second entry differs in every other field: the error", () => {
    const text = JSON.stringify([
      e("QA", { sleeve: "s1", isin: "ZZ0Q1", symbol: "QA1" }),
      e("QA", {
        name: "other",
        type: "etf",
        currency: "USD",
        sleeve: "s2",
        isin: "ZZ0Q2",
        symbol: "QA2",
      }),
    ]);
    expect(readMaster(book(text))).toEqual(REPEAT);
  });
});
