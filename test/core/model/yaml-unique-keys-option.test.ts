// CAP-093 criterion 4 (ii) (ADR-0001 "YAML duplicate keys (R2)"): parseBook
// never asks yaml for its quadratic duplicate check. yaml's parseDocument is
// wrapped file-wide, so this test has its own file. Red at the branch base
// (uniqueKeys: true).
import { describe, expect, it, vi } from "vitest";
import { parseDocument } from "yaml";
import { parseBook } from "../../../src/core/model/yaml.js";

vi.mock("yaml", async (importOriginal) => {
  const m = await importOriginal<typeof import("yaml")>();
  return { ...m, parseDocument: vi.fn(m.parseDocument) };
});

describe("parseBook passes uniqueKeys: false to yaml (criterion 4 ii)", () => {
  it("U1: a plain map, a duplicate, a syntax error and a K2 pair each parse with uniqueKeys false", () => {
    const spy = vi.mocked(parseDocument);
    spy.mockClear();
    for (const text of ["a: 1\n", "a: 1\na: 2\n", "a: [\n", '1: a\n"1": b\n']) {
      parseBook(text);
    }
    expect(spy).toHaveBeenCalledTimes(4);
    for (const call of spy.mock.calls) {
      expect(call[1]).toMatchObject({ uniqueKeys: false });
    }
  });
});
