// CAP-093 criterion 4 (ii) (ADR-0001 "YAML duplicate keys (R2)"): parseBook
// never asks yaml for its quadratic duplicate check. Re-pointed by CAP-103 (part
// f, A-3): parseBook builds yaml's Composer itself, the one yaml entry that takes
// the options, so yaml's Composer export is wrapped file-wide in a subclass that
// records its options; this test has its own file.
import { describe, expect, it, vi } from "vitest";
import { parseBook } from "../../../src/core/model/yaml.js";

const composed = vi.hoisted(() => ({ spy: vi.fn() }));

vi.mock("yaml", async (importOriginal) => {
  const m = await importOriginal<typeof import("yaml")>();
  class Composer extends m.Composer {
    constructor(options?: ConstructorParameters<typeof m.Composer>[0]) {
      super(options);
      composed.spy(options);
    }
  }
  return { ...m, Composer };
});

describe("parseBook passes uniqueKeys: false to yaml (criterion 4 ii)", () => {
  it("U1: a plain map, a duplicate, a syntax error and a K2 pair each parse with uniqueKeys false", () => {
    const spy = composed.spy;
    spy.mockClear();
    for (const text of ["a: 1\n", "a: 1\na: 2\n", "a: [\n", '1: a\n"1": b\n']) {
      parseBook(text);
    }
    expect(spy).toHaveBeenCalledTimes(4);
    for (const call of spy.mock.calls) {
      expect(call[0]).toMatchObject({ uniqueKeys: false });
    }
  });
});
