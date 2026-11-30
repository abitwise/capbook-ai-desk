// CAP-075 criterion 8 (K1, ADR-0001 "YAML map keys (K1, K2)" and "YAML pass
// order" step 8): a map key that is a list or map is refused before toJS, so no
// key is ever turned into text. M1 to M4 are red at the branch head; M5 and M6
// are guards, green before the fix. The three R1 shapes (a super-linear toJS
// before K1) only ever run in a child process killed after 10 s.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseBook, stringifyBook } from "../../../src/core/model/yaml.js";

const K1 = { ok: false, reason: "a map key is a list or map" } as const;
const NBSP = "\u00a0";

const SHAPES: [string, number][] = [
  ["? [a]\n: 1\n", 1],
  ["{[a]: 1}\n", 1],
  ["? {}\n: 1\n", 1],
  ["? []\n: 1\n", 1],
  ["x: 1\n? - a\n: 1\n", 2],
  ["x: 1\n? a: 1\n: 2\n", 2],
  ["[[a]: 1]\n", 1],
  ["{{z: 1}: 1}\n", 1],
  ["? {? [a] : 1} : 2\n", 1],
  ["a: 1\nb:\n  c: 2\n  ? [x]\n  : 3\n", 4],
  ["x: 1\n?\n  [a]\n: 1\n", 3],
  ["x: 1\n? &k\n  [a]\n: 1\n", 3],
];

/** Source of the R1 shape, evaluated inside the child process only. */
const R1_SHAPES: [string, string][] = [
  [
    "owner flow, 4122 bytes",
    '"{? ".repeat(515) + "z : 1" + "} : 1".repeat(514) + "}\\n"',
  ],
  ["block, 1606 bytes", '"? ".repeat(800) + "x\\n: 1\\n"'],
  [
    "implicit, 3002 bytes",
    '"{".repeat(600) + "z: 1" + "}: 1".repeat(599) + "}\\n"',
  ],
];

const dist = fileURLToPath(
  new URL("../../../dist/core/model/yaml.js", import.meta.url),
);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("K1: a map key that is a list or map is refused at the key's line", () => {
  it("M1: the 12 shapes each give exactly the K1 refusal and its line", () => {
    for (const [text, line] of SHAPES) {
      expect(parseBook(text), JSON.stringify(text)).toEqual({ ...K1, line });
    }
  });

  it.each(R1_SHAPES)(
    "M2: R1 shape %s is refused at line 1, in a child killed after 10 s, with 0 warnings",
    (name, expr) => {
      const script = `
        const { parseBook } = await import(${JSON.stringify(dist)});
        let w = 0;
        process.emitWarning = () => { w++; };
        const text = ${expr};
        const t0 = Date.now();
        const r = parseBook(text);
        console.log(JSON.stringify({ r, ms: Date.now() - t0, w }));
      `;
      const child = spawnSync(
        process.execPath,
        ["--max-old-space-size=1024", "--input-type=module", "-e", script],
        { encoding: "utf8", timeout: 10_000 },
      );
      expect(child.signal, child.stderr).toBeNull();
      expect(child.status, child.stderr).toBe(0);
      const out = JSON.parse(child.stdout) as {
        r: unknown;
        ms: number;
        w: number;
      };
      console.info(`M2 ${name}: ${String(out.ms)} ms`);
      expect(out.r).toEqual({ ...K1, line: 1 });
      expect(out.w).toBe(0);
    },
    30_000,
  );

  it("M3: parsing every shape makes 0 process.emitWarning calls (no key became text)", () => {
    const spy = vi
      .spyOn(process, "emitWarning")
      .mockImplementation(() => undefined);
    for (const [text] of SHAPES) parseBook(text);
    parseBook("? [ZZMARK]\n: 1\n");
    expect(spy).not.toHaveBeenCalled();
  });

  it("M4: the reason holds no key text and 0 bytes reach stderr", () => {
    const script = `
      const { parseBook } = await import(${JSON.stringify(dist)});
      console.log(JSON.stringify(parseBook("? [ZZMARK]\\n: 1\\n")));
    `;
    const child = spawnSync(
      process.execPath,
      ["--max-old-space-size=1024", "--input-type=module", "-e", script],
      { encoding: "utf8", timeout: 10_000 },
    );
    expect(child.stdout).toBe(
      '{"ok":false,"reason":"a map key is a list or map","line":1}\n',
    );
    expect(child.stdout).not.toContain("ZZMARK");
    expect(child.stderr).toBe("");
  });
});

describe("K1 order and what it still accepts (guards, green before the fix)", () => {
  it("M5: an earlier pass reports first", () => {
    expect(parseBook("? [!!str a]\n: 1\n")).toEqual({
      ok: false,
      reason: "explicit YAML tags are not allowed",
      line: 1,
    });
    expect(parseBook('? ["\\uD800"]\n: 1\n')).toEqual({
      ok: false,
      reason: "a string holds an unpaired surrogate escape",
      line: 1,
    });
    expect(parseBook("a: &x 1\n? [*x]\n: 1\n")).toEqual({
      ok: false,
      reason: "YAML aliases (*name) are not allowed",
      line: 2,
    });
    expect(parseBook("? {a: 1, a: 2}\n: x\n")).toEqual({
      ok: false,
      reason: "a key appears twice in one map",
      line: 1,
    });
  });

  it("M6: anchors on scalars, quoted look-alike keys and collection values still parse", () => {
    expect(parseBook(`a: &a${NBSP}b x\n`)).toEqual({
      ok: true,
      value: { a: "x" },
    });
    expect(parseBook(`&a${NBSP}b k: 1\n`)).toEqual({
      ok: true,
      value: { k: 1 },
    });
    expect(parseBook('"[a]": 1\n"{b: 1}": 2\n"? x": 3\n')).toEqual({
      ok: true,
      value: { "[a]": 1, "{b: 1}": 2, "? x": 3 },
    });
    expect(parseBook("a: [1, {b: 2}]\n")).toEqual({
      ok: true,
      value: { a: [1, { b: 2 }] },
    });
    const keys = { "[a]": 1, "{b: 1}": 2, "? x": 3 };
    expect(parseBook(stringifyBook(keys))).toEqual({ ok: true, value: keys });
    const deep = { a: { b: { c: { d: { e: [1, { f: "g" }] } } } } };
    expect(parseBook(stringifyBook(deep))).toEqual({ ok: true, value: deep });
  });
});
