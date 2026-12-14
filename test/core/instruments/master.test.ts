// CAP-010 T2: the book's instruments.yaml read (ADR-0006, ADR-0026 gf-arch25 item 6,
// ADR-0006 gf-arch42 bound): the list, or exactly one FILE_MISSING or FILE_MODIFIED
// with `file: instruments.yaml` and no field or line.
import {
  mkdirSync,
  rmSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VERSION_FILE_MAX_BYTES } from "../../../src/core/book/read.js";
import {
  readInstruments,
  readMaster,
} from "../../../src/core/instruments/master.js";
import { tempDir } from "../../helpers/book.js";

const HINT_MODIFIED =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";

function book(content?: string | Uint8Array): string {
  const root = tempDir();
  if (content !== undefined) {
    writeFileSync(path.join(root, "instruments.yaml"), content);
  }
  return root;
}

const modified = (message: string) => ({
  ok: false,
  errors: [
    {
      code: "FILE_MODIFIED",
      message,
      file: "instruments.yaml",
      hint: HINT_MODIFIED,
    },
  ],
});

const ENTRY = {
  id: "ETF-WORLD",
  name: "World equity ETF",
  type: "etf",
  currency: "EUR",
  sleeve: "growth",
};

describe("readInstruments", () => {
  it("init's [] is an empty list", () => {
    expect(readInstruments(book("[]\n"))).toEqual({
      ok: true,
      instruments: [],
    });
  });

  it("a valid list comes back in file order, a missing sleeve kept as absent", () => {
    const list = [
      ENTRY,
      {
        id: "B.2",
        name: "Bond fund",
        type: "fund",
        currency: "USD",
        isin: "XS0000000001",
        symbol: "BND",
        exchange: "XNAS",
        exposures: { sector: { a: 0.5, b: 0.5 }, country: { x: 1 } },
      },
      { id: "C", name: "Cash", type: "cash", currency: "EUR", sleeve: null },
    ];
    const r = readInstruments(book(JSON.stringify(list)));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.instruments.map((i) => [i.id, i.sleeve])).toEqual([
      ["ETF-WORLD", "growth"],
      ["B.2", undefined],
      ["C", undefined],
    ]);
  });

  it("a missing file is one FILE_MISSING naming instruments.yaml", () => {
    expect(readInstruments(book())).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MISSING",
          message: "the instrument master is missing",
          file: "instruments.yaml",
          hint: "restore it from git; capdesk doctor names the path",
        },
      ],
    });
  });

  it("a symlink and a directory are not regular files, never followed", () => {
    const linked = book();
    writeFileSync(path.join(linked, "real.yaml"), "[]\n");
    symlinkSync("real.yaml", path.join(linked, "instruments.yaml"));
    expect(readInstruments(linked)).toEqual(
      modified("the instrument master is not a regular file"),
    );
    const dir = book();
    mkdirSync(path.join(dir, "instruments.yaml"));
    expect(readInstruments(dir)).toEqual(
      modified("the instrument master is not a regular file"),
    );
  });

  it.each<[string, string | Uint8Array, string]>([
    [
      "not UTF-8",
      new Uint8Array([0x5b, 0xff, 0x5d]),
      "the instrument master is not valid UTF-8",
    ],
    ["not YAML", "[\n", "the instrument master is not valid YAML"],
    [
      "a lone surrogate escape (CAP-072)",
      '[{"id": "A", "name": "\\uD800", "type": "etf", "currency": "EUR"}]\n',
      "the instrument master is not valid YAML",
    ],
    [
      "a map, not a list",
      "{}\n",
      "the instrument master does not fit the instruments schema",
    ],
    [
      "a bad id",
      JSON.stringify([{ ...ENTRY, id: "etf" }]),
      "the instrument master does not fit the instruments schema",
    ],
    [
      "a bad type",
      JSON.stringify([{ ...ENTRY, type: "crypto" }]),
      "the instrument master does not fit the instruments schema",
    ],
    [
      "an unknown key",
      JSON.stringify([{ ...ENTRY, colour: "red" }]),
      "the instrument master does not fit the instruments schema",
    ],
    [
      "no name",
      JSON.stringify([{ ...ENTRY, name: undefined }]),
      "the instrument master does not fit the instruments schema",
    ],
    [
      "exposures not summing to 1",
      JSON.stringify([{ ...ENTRY, exposures: { sector: { a: 0.5 } } }]),
      "the instrument master does not fit the instruments schema",
    ],
  ])("%s gives exactly one FILE_MODIFIED", (_, content, message) => {
    expect(readInstruments(book(content))).toEqual(modified(message));
  });

  it("a file of VERSION_FILE_MAX_BYTES + 1 bytes is one FILE_MODIFIED with the gf-arch42 message, never parsed", () => {
    const root = book("[]\n");
    truncateSync(
      path.join(root, "instruments.yaml"),
      VERSION_FILE_MAX_BYTES + 1,
    );
    expect(readInstruments(root)).toEqual(
      modified("the instrument master is larger than 16777216 bytes"),
    );
    rmSync(path.join(root, "instruments.yaml"));
  });
});

// CAP-128 criterion 7 (ADR-0006 cap-128-arch, R1): ids are unique; the first repeat
// is exactly one FILE_MODIFIED with a fixed message, checked after the schema.
describe("readMaster: a repeated id (CAP-128)", () => {
  const REPEAT = modified(
    "the instrument master holds an instrument id more than once",
  );
  const e = (id: string, extra: Record<string, unknown> = {}) => ({
    ...ENTRY,
    id,
    ...extra,
  });

  it("(a) two entries sharing one id: exactly the error, no field, line or data", () => {
    const text = JSON.stringify([e("FX-A"), e("FX-B"), e("FX-A")]);
    expect(readMaster(book(text))).toEqual(REPEAT);
  });

  it("(b) three entries sharing one id: one error, not two", () => {
    const text = JSON.stringify([e("FX-A"), e("FX-A"), e("FX-A")]);
    expect(readMaster(book(text))).toEqual(REPEAT);
  });

  it("(c) a schema fault and a repeat: the schema message alone", () => {
    const text = JSON.stringify([e("FX-A"), e("FX-A", { type: "bogus" })]);
    expect(readMaster(book(text))).toEqual(
      modified("the instrument master does not fit the instruments schema"),
    );
  });

  it("(d) unique ids: the entries in file order and the sha256 of the bytes", () => {
    const text = JSON.stringify([e("FX-A"), e("FX-B", { sleeve: null })]);
    expect(readMaster(book(text))).toEqual({
      ok: true,
      entries: [e("FX-A"), e("FX-B", { sleeve: null })],
      sha256: `sha256:${createHash("sha256").update(text).digest("hex")}`,
    });
  });

  it("ids are compared byte for byte: FX-A and FX-A. are two ids", () => {
    const r = readMaster(book(JSON.stringify([e("FX-A"), e("FX-A.")])));
    expect(r.ok).toBe(true);
  });

  it("NFR-14: the result holds no byte of the book", () => {
    const twin = {
      id: "ZQ7MARK",
      name: "ZQ7NAME",
      type: "etf",
      currency: "EUR",
      sleeve: "ZQ7SLEEVE",
      isin: "ZQ7ISIN",
      symbol: "ZQ7SYM",
    };
    const out = JSON.stringify(readMaster(book(JSON.stringify([twin, twin]))));
    expect(out).not.toContain("ZQ7");
  });

  it("readInstruments passes the error through", () => {
    const text = JSON.stringify([e("FX-A"), e("FX-B"), e("FX-A")]);
    expect(readInstruments(book(text))).toEqual(REPEAT);
  });
});
