// CAP-075 criterion 7: a file nested so deep that building values overflows the
// stack is refused, never thrown. Case B is a guard that is green before the
// fix; it is not a red test. A, C and D fail without the guard around toJS.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Document } from "yaml";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readHeads } from "../../../src/core/book/versions.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { makeBook, snapshot } from "../../helpers/book.js";

const STATE = ".capdesk/state.yaml";
const overflow = () => new RangeError("Maximum call stack size exceeded");

afterEach(() => {
  vi.restoreAllMocks();
});

describe("parseBook when building values overflows the stack (criterion 7)", () => {
  it("A: a RangeError from toJS is refused with the fixed reason and no line", () => {
    const spy = vi.spyOn(Document.prototype, "toJS").mockImplementation(() => {
      throw overflow();
    });
    expect(parseBook("a: 1\n")).toEqual({
      ok: false,
      reason: "the file is not valid YAML",
    });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("B (guard, green before the fix): any other error from toJS propagates", () => {
    vi.spyOn(Document.prototype, "toJS").mockImplementation(() => {
      throw new TypeError("boom");
    });
    expect(() => parseBook("a: 1\n")).toThrow(TypeError);
  });

  it("C: readHeads gives exactly one FILE_MODIFIED, no field, no line, and writes nothing", () => {
    const root = makeBook();
    const before = snapshot(root);
    vi.spyOn(Document.prototype, "toJS").mockImplementation(() => {
      throw overflow();
    });
    const result = readHeads(root);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    const [error] = result.errors;
    expect(error?.code).toBe("FILE_MODIFIED");
    expect(error?.file).toBe(STATE);
    expect(error?.message).toBe("the heads file is not valid YAML");
    expect(Object.hasOwn(error ?? {}, "field")).toBe(false);
    expect(Object.hasOwn(error ?? {}, "line")).toBe(false);
    vi.restoreAllMocks();
    expect(snapshot(root)).toEqual(before);
  });
});

describe("real input: a map used as a key, nested deep (criterion 7)", () => {
  it("D: no depth from 100 to 400 is ok or throws; K1 where compose passes, the generic refusal where it overflows", () => {
    const dist = fileURLToPath(
      new URL("../../../dist/core/model/yaml.js", import.meta.url),
    );
    // A small stack and no JIT make the overflow band reproducible: compose
    // overflows at the deep end, K1 refuses the shallower depths.
    const script = `
      const { parseBook } = await import(${JSON.stringify(dist)});
      const out = [];
      for (let d = 100; d <= 400; d += 5) {
        const text = "? " + "{a: ".repeat(d) + "z" + "}".repeat(d) + "\\n: z\\n";
        try {
          const r = parseBook(text);
          out.push([d, r.ok ? "ok" : "refused:" + r.reason]);
        } catch (e) {
          out.push([d, "threw:" + (e instanceof Error ? e.name : "?")]);
        }
      }
      console.log(JSON.stringify(out));
    `;
    const result = spawnSync(
      process.execPath,
      [
        "--jitless",
        "--stack-size=300",
        "--no-warnings",
        "--input-type=module",
        "-e",
        script,
      ],
      { encoding: "utf8" },
    );
    expect(result.status, result.stderr).toBe(0);
    const outcomes = (JSON.parse(result.stdout) as [number, string][]).map(
      ([, outcome]) => outcome,
    );
    // K1 (criterion 8) refuses the key where compose succeeds; where compose
    // itself overflows, yaml's error is mapped to the generic refusal. The
    // boundary depth depends on the stack used on entry, so only the two ends
    // are pinned.
    expect(outcomes).not.toContain("ok");
    expect(outcomes[0]).toBe("refused:a map key is a list or map");
    expect(outcomes.at(-1)).toBe("refused:the file is not valid YAML");
    expect(
      outcomes.every(
        (o) =>
          o === "refused:a map key is a list or map" ||
          o === "refused:the file is not valid YAML",
      ),
    ).toBe(true);
    expect(outcomes).toContain("refused:the file is not valid YAML");
    expect(outcomes.filter((o) => o.startsWith("threw:"))).toEqual([]);
  }, 30_000);
});
