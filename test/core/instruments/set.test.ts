// CAP-011 T2 and T4: the merge, the input check and its order, the 200 cap, and
// VERSION_TOO_LARGE checks 1 and 2 (ADR-0009, ADR-0026 gf-arch25 and gf-arch76,
// ADR-0007 gf-arch18), through the core function setInstruments on a real book.
// The write checks use injected bounds, as setPolicy's tests do; the heavy file
// (test/cli/instruments-heap.test.ts) runs them at the real bounds.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readLedger } from "../../../src/core/book/ledger.js";
import {
  parseBook,
  parseWork,
  stringifyBook,
} from "../../../src/core/model/yaml.js";
import { makeBook, snapshot } from "../../helpers/book.js";
import {
  full,
  gapFree,
  iid,
  minimal,
  setHead,
  setList,
} from "../../helpers/instruments.js";

const read = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");

/** The list items of a block-list file, one string each. */
const items = (text: string) =>
  text.split(/^(?=- )/m).filter((s) => s.startsWith("- "));

const MASTER_HINT =
  "the instrument master holds every instrument; the limit is 16777216 bytes (16 MiB)";
const count = (text: string) => parseWork(text, Number.MAX_SAFE_INTEGER);

describe("T2: the merge", () => {
  it("criterion 1 (core): a new id is added in sorted order, every other entry byte-identical, one ledger entry with the instruments item", () => {
    const root = makeBook();
    expect(setList(root, [full("C"), full("A")]).ok).toBe(true);
    const before = items(read(root, "instruments.yaml"));
    const seq = readLedger(root).length;
    const r = setList(root, [full("B")]);
    expect(r.ok).toBe(true);
    expect(r.data.added).toEqual(["B"]);
    const text = read(root, "instruments.yaml");
    const after = items(text);
    expect(after).toHaveLength(3);
    expect([after[0], after[2]]).toEqual(before);
    expect(after[1]).toContain('"id": "B"');
    // The canonical form: written again through stringifyBook, the same bytes.
    const parsed = parseBook(text);
    expect(parsed.ok && stringifyBook(parsed.value)).toBe(text);
    const entries = readLedger(root);
    expect(entries).toHaveLength(seq + 1);
    const last = entries.at(-1);
    expect(last?.command).toBe("instruments set");
    expect(last?.approval?.instruction).toBe("approved");
    expect(last?.approval?.items).toEqual([
      {
        kind: "instruments",
        id: `sha256:${last?.files.find((f) => f.path === "instruments.yaml")?.sha256 ?? ""}`,
      },
    ]);
  });

  it("an existing id is replaced whole; others are carried forward", () => {
    const root = makeBook();
    setList(root, [full("A"), full("B")]);
    const b = items(read(root, "instruments.yaml"))[1];
    const r = setList(root, [{ ...minimal("A"), sleeve: "growth" }]);
    expect(r.ok).toBe(true);
    expect(r.data.changed).toEqual([
      {
        id: "A",
        fields: [
          "name",
          "isin",
          "symbol",
          "exchange",
          "exposures.sector",
          "exposures.country",
          "exposures.currency",
        ],
      },
    ]);
    const after = items(read(root, "instruments.yaml"));
    expect(after[0]).toBe(
      '- "id": "A"\n  "name": "n"\n  "type": "etf"\n  "currency": "EUR"\n  "sleeve": "growth"\n',
    );
    expect(after[1]).toBe(b);
  });

  it("exposure maps are written sorted by code unit, integer-like keys included", () => {
    const root = makeBook();
    const e = {
      ...gapFree("A"),
      exposures: { sector: { b: 0.5, "10": 0.25, "9": 0.25 } },
    };
    expect(setList(root, [e]).ok).toBe(true);
    expect(read(root, "instruments.yaml")).toContain(
      '  "exposures":\n    "sector":\n      "10": 0.25\n      "9": 0.25\n      "b": 0.5\n',
    );
  });

  it("2500 entries (three write chunks): the master and the unknowns equal stringifyBook of the whole list", () => {
    const root = makeBook();
    const list = Array.from({ length: 2500 }, (_, i) => minimal(iid(i)));
    expect(setList(root, list).ok).toBe(true);
    for (const file of ["instruments.yaml", "unknowns.yaml"]) {
      const text = read(root, file);
      const parsed = parseBook(text);
      expect(parsed.ok && stringifyBook(parsed.value)).toBe(text);
    }
    expect(items(read(root, "instruments.yaml"))).toHaveLength(2500);
    expect(items(read(root, "unknowns.yaml"))).toHaveLength(10000);
  }, 120_000);

  it("criterion 6 (core): an input equal to the current entries writes nothing and warns NO_CHANGE", () => {
    const root = makeBook();
    setList(root, [full("A"), full("B")]);
    const before = snapshot(root);
    for (const list of [[full("B")], []]) {
      const r = setList(root, list);
      expect(r.ok).toBe(true);
      expect(r.warnings.map((w) => w.code)).toEqual(["NO_CHANGE"]);
      expect(r.data).toEqual({
        seq: null,
        added: [],
        changed: [],
        unknowns_added: [],
        unknowns_cleared: [],
      });
    }
    expect(snapshot(root)).toEqual(before);
  });
});

describe("T2: the input check", () => {
  it("lists every fault in the plan's order: entries in file order, keys in ADR-0006 order, unknown keys by code unit, then each cross-entry rule in file order", () => {
    const root = makeBook();
    setHead(root, ["growth", "income"]);
    setList(root, [{ ...gapFree("E"), isin: "Y" }]);
    const before = snapshot(root);
    const r = setList(root, [
      {
        id: "a",
        name: "",
        type: "x",
        currency: "eur",
        sleeve: 5,
        zz: 1,
        aa: 2,
        exposures: { sector: { a: 2 }, other: {} },
      },
      "not a map",
      {
        ...gapFree("B"),
        isin: "X",
        sleeve: "nope",
        exposures: { sector: { a: 0.5 } },
      },
      gapFree("B"),
      { ...gapFree("D"), isin: "X" },
      { ...gapFree("F"), isin: "Y" },
    ]);
    expect(r.ok).toBe(false);
    expect(r.errors.map((e) => [e.code, e.field])).toEqual([
      ["VALUE_INVALID", "[0].id"],
      ["VALUE_MISSING", "[0].name"],
      ["VALUE_INVALID", "[0].type"],
      ["VALUE_INVALID", "[0].currency"],
      ["VALUE_INVALID", "[0].sleeve"],
      ["VALUE_INVALID", "[0].exposures.sector"],
      ["VALUE_INVALID", "[0].exposures.other"],
      ["VALUE_INVALID", "[0].aa"],
      ["VALUE_INVALID", "[0].zz"],
      ["VALUE_INVALID", "[1]"],
      ["VALUE_INVALID", "[3].id"],
      ["VALUE_INVALID", "[4].isin"],
      ["VALUE_INVALID", "[5].isin"],
      ["VALUE_INVALID", "[2].exposures.sector"],
      ["SLEEVE_UNKNOWN", "[2].sleeve"],
    ]);
    expect(new Set(r.errors.map((e) => e.file))).toEqual(new Set(["i.yaml"]));
    expect(r.data).toEqual({ errors_total: 15 });
    expect(snapshot(root)).toEqual(before);
  });

  it("an unknown key in field keeps its first 64 code points and ...; the message says so", () => {
    const root = makeBook();
    const key = `k${"\u{1F600}".repeat(99)}`;
    const r = setList(root, [{ ...gapFree("A"), [key]: 1 }], { dryRun: true });
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]?.field).toBe(`[0].${[...key].slice(0, 64).join("")}...`);
    expect(r.errors[0]?.message).toContain("(key cut to 64 code points)");
  });

  it("criterion 10 (core): 300 entries with type x give the first 200 in file order and errors_total 300; 1 gives 1; a pass has none", () => {
    const root = makeBook();
    const bad = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...minimal(iid(i)), type: "x" }));
    const r = setList(root, bad(300), { dryRun: true });
    expect(r.errors).toHaveLength(200);
    expect(r.errors.map((e) => e.field)).toEqual(
      Array.from({ length: 200 }, (_, i) => `[${i}].type`),
    );
    expect(r.data).toEqual({ errors_total: 300 });
    expect(setList(root, bad(1), { dryRun: true }).data).toEqual({
      errors_total: 1,
    });
    const ok = setList(root, [minimal("A")], { dryRun: true });
    expect(ok.ok).toBe(true);
    expect(ok.data).not.toHaveProperty("errors_total");
  });

  it("criterion 4 (core): with a policy head, a sleeve it lacks is SLEEVE_UNKNOWN and nothing is written", () => {
    const root = makeBook();
    setHead(root, ["growth", "income"]);
    const before = snapshot(root);
    for (const dryRun of [true, false]) {
      const r = setList(root, [gapFree("A", "other")], { dryRun });
      expect(r.errors).toEqual([
        {
          code: "SLEEVE_UNKNOWN",
          message: "the sleeve is not a sleeve of the policy head",
          file: "i.yaml",
          field: "[0].sleeve",
          hint: "give a sleeve of the policy head, or add the sleeve to the policy with capdesk policy set first",
        },
      ]);
      expect(r.data).toEqual({ errors_total: 1 });
    }
    expect(snapshot(root)).toEqual(before);
    const ok = setList(root, [gapFree("A", "income")]);
    expect(ok.ok).toBe(true);
    expect(ok.warnings).toEqual([]);
  });

  it("without a policy head, a written set warns SLEEVES_UNCHECKED; a NO_CHANGE does not", () => {
    const root = makeBook();
    const r = setList(root, [gapFree("A", "anything")]);
    expect(r.warnings).toEqual([
      {
        code: "SLEEVES_UNCHECKED",
        message: "the book has no policy head, so no sleeve was checked",
        hint: "capdesk policy set checks every instrument sleeve against the policy",
      },
    ]);
    expect(
      setList(root, [gapFree("A", "anything")]).warnings.map((w) => w.code),
    ).toEqual(["NO_CHANGE"]);
  });

  it("an input that is not a list is one VALUE_INVALID with no field; one that does not parse is one YAML_MALFORMED with its line", () => {
    const root = makeBook();
    const map = setList(root, '{"id": "A"}\n', { dryRun: true });
    expect(map.errors).toEqual([
      {
        code: "VALUE_INVALID",
        message: "the instruments file is not a YAML list of entries",
        file: "i.yaml",
        hint: "correct the value",
      },
    ]);
    const bad = setList(root, "- a\n- [\n", { dryRun: true });
    expect(bad.errors.map((e) => [e.code, e.file])).toEqual([
      ["YAML_MALFORMED", "i.yaml"],
    ]);
    expect(bad.errors[0]?.line).toBeTypeOf("number");
    expect(bad.data).toEqual({ errors_total: 1 });
  });
});

describe("T4: VERSION_TOO_LARGE checks 1 and 2 (injected bounds)", () => {
  /** A book holding 50 gap-free entries, and the master text one more entry would build. */
  function fixture() {
    const root = makeBook();
    const list = Array.from({ length: 50 }, (_, i) => gapFree(iid(i)));
    expect(setList(root, list).ok).toBe(true);
    const plus = setList(root, [gapFree(iid(50))], { dryRun: true });
    expect(plus.ok).toBe(true);
    // The built master: the current one plus one entry of the same width.
    const text = read(root, "instruments.yaml");
    const one = items(text)[0] ?? "";
    const built = text + one.replaceAll(iid(0), iid(50));
    return { root, built, bytes: Buffer.byteLength(built) };
  }

  const refusal = (message: string) => [
    { code: "VERSION_TOO_LARGE", message, hint: MASTER_HINT },
  ];
  const BYTES = "the new instrument master would be larger than 16777216 bytes";
  const WORK =
    "the new instrument master would need more parse work than the read limit allows";

  it("check 1: one byte over the bound refuses on the dry run and the apply, with no file, field, data or id; exactly the bound is accepted", () => {
    const { root, bytes } = fixture();
    const before = snapshot(root);
    for (const dryRun of [true, false]) {
      const r = setList(root, [gapFree(iid(50))], {
        dryRun,
        maxBytes: bytes - 1,
      });
      expect(r.errors).toEqual(refusal(BYTES));
      expect(r.data).toEqual({});
      expect(JSON.stringify(r)).not.toContain(iid(50));
    }
    expect(snapshot(root)).toEqual(before);
    expect(
      setList(root, [gapFree(iid(50))], { dryRun: true, maxBytes: bytes }).ok,
    ).toBe(true);
  });

  it("check 2: a count one over the budget refuses with the parse-work message; at the budget it passes; over both gets the byte message", () => {
    const { root, built, bytes } = fixture();
    const work = count(built);
    const before = snapshot(root);
    for (const dryRun of [true, false]) {
      const r = setList(root, [gapFree(iid(50))], {
        dryRun,
        parseWorkBudget: work - 1,
      });
      expect(r.errors).toEqual(refusal(WORK));
      expect(r.data).toEqual({});
    }
    expect(
      setList(root, [gapFree(iid(50))], {
        dryRun: true,
        maxBytes: bytes - 1,
        parseWorkBudget: work - 1,
      }).errors,
    ).toEqual(refusal(BYTES));
    expect(snapshot(root)).toEqual(before);
    expect(
      setList(root, [gapFree(iid(50))], {
        dryRun: true,
        parseWorkBudget: work,
      }).ok,
    ).toBe(true);
  });
});
