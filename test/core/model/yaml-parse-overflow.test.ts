// CAP-075 criterion 7, extended (gap 6): yaml's parser can overflow the stack
// inside parseDocument, before compose's own guard runs. F1, F3 and F4 fail
// before the fix; F2 is a guard, green before it.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Parser } from "yaml";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readHeads } from "../../../src/core/book/versions.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { makeBook } from "../../helpers/book.js";

const overflow = () => new RangeError("Maximum call stack size exceeded");

afterEach(() => {
  vi.restoreAllMocks();
});

describe("parseBook when yaml's parser overflows the stack", () => {
  it("F1: a RangeError from the parser is refused with the fixed reason and no line", () => {
    vi.spyOn(Parser.prototype, "parse").mockImplementation(function* () {
      yield* [];
      throw overflow();
    });
    expect(parseBook("a: 1\n")).toEqual({
      ok: false,
      reason: "the file is not valid YAML",
    });
  });

  it("F2 (guard, green before the fix): any other error from the parser propagates", () => {
    vi.spyOn(Parser.prototype, "parse").mockImplementation(function* () {
      yield* [];
      throw new TypeError("boom");
    });
    expect(() => parseBook("a: 1\n")).toThrow(TypeError);
  });

  it("F3: readHeads gives exactly one FILE_MODIFIED, no line", () => {
    const root = makeBook();
    vi.spyOn(Parser.prototype, "parse").mockImplementation(function* () {
      yield* [];
      throw overflow();
    });
    const result = readHeads(root);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.code).toBe("FILE_MODIFIED");
    expect(Object.hasOwn(result.errors[0] ?? {}, "line")).toBe(false);
  });

  it("F4: deep compact sequences and explicit keys are refused, never thrown", () => {
    const dist = fileURLToPath(
      new URL("../../../dist/core/model/yaml.js", import.meta.url),
    );
    const script = `
      const { parseBook } = await import(${JSON.stringify(dist)});
      const shapes = [
        (n) => "- ".repeat(n) + "x\\n- y\\n",
        (n) => "? " + "- ".repeat(n) + "x\\n: 1\\n",
        (n) => "? ".repeat(n) + "x\\n: 1\\n",
      ];
      const out = [];
      for (const shape of shapes) {
        for (const n of [3000, 6000, 12000]) {
          try {
            out.push(JSON.stringify(parseBook(shape(n))));
          } catch (e) {
            out.push("threw:" + (e instanceof Error ? e.name : "?"));
          }
        }
      }
      console.log(JSON.stringify(out));
    `;
    const result = spawnSync(
      process.execPath,
      [
        "--stack-size=300",
        "--no-warnings",
        "--input-type=module",
        "-e",
        script,
      ],
      { encoding: "utf8" },
    );
    expect(result.status, result.stderr).toBe(0);
    const outcomes = JSON.parse(result.stdout) as string[];
    expect(outcomes.filter((o) => o.startsWith("threw:"))).toEqual([]);
    expect(outcomes).toContain(
      JSON.stringify({ ok: false, reason: "the file is not valid YAML" }),
    );
    for (const o of outcomes) expect(o).toMatch(/^\{"ok":false,/);
  }, 30_000);
});
