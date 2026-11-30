// CAP-093 criterion 4 (i) and (iii) (NFR-14, ADR-0001 "YAML duplicate keys
// (R2)"): the duplicate pass and the K2 pass are linear, proved without wall
// time. Each key read goes through a counting getter, and each pass may read at
// most 2 per key; yaml's own `items.some` check makes millions (L3 shows the
// bound can fail). L6 adds the collection-key shapes of CAP-075 QE G3 and the
// Security re-review, counted through `pair.key`. The 1 MiB shapes reach
// parseBook only in L7's child process, killed after 30 s with a 1 GiB heap: at
// the branch base yaml's check takes 51 s and over 60 s on them.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { isScalar, parseDocument, visit, type Pair } from "yaml";
import {
  firstDuplicateKey,
  firstJsKeyClash,
  parseBook,
} from "../../../src/core/model/yaml.js";

const LOOSE = {
  schema: "core",
  version: "1.2",
  merge: false,
  uniqueKeys: false,
} as const;
const KEYS = 4096;

const flatMap = (n: number) =>
  Array.from({ length: n }, (_, i) => `k${String(i)}: 0`).join("\n") + "\n";

/** A loose-parsed document whose scalar keys count every read of `value`. */
function countedValues(text: string) {
  const doc = parseDocument(text, LOOSE);
  const count = { reads: 0 };
  visit(doc, {
    Pair(_, pair) {
      const key = pair.key;
      if (!isScalar(key)) return;
      const value = key.value;
      Object.defineProperty(key, "value", {
        get: () => {
          count.reads++;
          return value;
        },
        configurable: true,
      });
    },
  });
  return { doc, count };
}

/** A loose-parsed document whose pairs count every read of `key`. */
function countedKeys(text: string) {
  const doc = parseDocument(text, LOOSE);
  const count = { reads: 0, pairs: 0 };
  visit(doc, {
    Pair(_, pair) {
      count.pairs++;
      const key: unknown = pair.key;
      Object.defineProperty(pair, "key", {
        get: () => {
          count.reads++;
          return key;
        },
        configurable: true,
      });
    },
  });
  // The visit above read each key once after its getter was set.
  count.reads = 0;
  return { doc, count };
}

/** yaml 2.9.1's mapIncludes shape, run once per key: the quadratic reference. */
function quadratic(items: Pair[]): boolean {
  for (let i = 1; i < items.length; i++) {
    const search = items[i]?.key;
    for (let j = 0; j < i; j++) {
      const key = items[j]?.key;
      if (
        key === search ||
        (isScalar(key) && isScalar(search) && key.value === search.value)
      ) {
        return true;
      }
    }
  }
  return false;
}

describe("the key passes read each key at most twice (criterion 4 i)", () => {
  it("L1: the duplicate pass reads 4096 keys at most 8192 times", () => {
    const { doc, count } = countedValues(flatMap(KEYS));
    expect(firstDuplicateKey(doc)).toBeUndefined();
    expect(count.reads).toBeGreaterThan(0);
    expect(count.reads).toBeLessThanOrEqual(2 * KEYS);
  });

  it("L2: the K2 pass reads 4096 keys at most 8192 times", () => {
    const { doc, count } = countedValues(flatMap(KEYS));
    expect(firstJsKeyClash(doc)).toBeUndefined();
    expect(count.reads).toBeGreaterThan(0);
    expect(count.reads).toBeLessThanOrEqual(2 * KEYS);
  });

  it("L3: control, yaml's quadratic check reads the same map more than 8192 times", () => {
    const { doc, count } = countedValues(flatMap(KEYS));
    const map = doc.contents;
    if (map === null || !("items" in map)) throw new Error("no map");
    expect(quadratic(map.items as Pair[])).toBe(false);
    expect(count.reads).toBeGreaterThan(2 * KEYS);
  }, 60_000);

  it("L4: a duplicate as the last of 4097 keys is found at its line, in at most 2 reads per key", () => {
    const text = flatMap(KEYS) + "k0: 0\n";
    const { doc, count } = countedValues(text);
    const found = firstDuplicateKey(doc);
    expect(count.reads).toBeLessThanOrEqual(2 * (KEYS + 1));
    expect(found?.range?.[0]).toBe(text.lastIndexOf("k0"));
    expect(parseBook(text)).toEqual({
      ok: false,
      reason: "a key appears twice in one map",
      line: KEYS + 1,
    });
  });

  it("L5: 65536 distinct keys parse ok (evidence; the wall time is recorded, never asserted)", ({
    annotate,
  }) => {
    const text = flatMap(65536);
    expect(text.length).toBe(644250);
    const t0 = performance.now();
    const result = parseBook(text);
    const ms = Math.round(performance.now() - t0);
    void annotate(`L5: parseBook of 65536 keys, ${String(ms)} ms`);
    expect(result.ok).toBe(true);
  }, 60_000);
});

/** Collection-key shapes, built at test time; L7 sends the same text on stdin. */
const COLLECTION_KEYS: [string, () => string][] = [
  ["? [a] x6553 (64 KiB)", () => "? [a]\n: 1\n".repeat(6553)],
  ["{[],...} (64 KiB)", () => "{" + "[],".repeat(21844) + "}\n"],
  ["? [a] x100000 (1 MB)", () => "? [a]\n: 1\n".repeat(100000)],
  ["{[],...} (1 MiB)", () => "{" + "[],".repeat(349524) + "}\n"],
];

describe("collection keys stay linear too (CAP-075 QE G3, Security re-review)", () => {
  it.each(COLLECTION_KEYS)(
    "L6: %s, each pass reads every pair's key at most twice",
    (_, build) => {
      const { doc, count } = countedKeys(build());
      expect(count.pairs).toBeGreaterThan(6000);
      expect(firstDuplicateKey(doc)).toBeUndefined();
      expect(count.reads).toBeLessThanOrEqual(2 * count.pairs);
      count.reads = 0;
      expect(firstJsKeyClash(doc)).toBeUndefined();
      expect(count.reads).toBeLessThanOrEqual(2 * count.pairs);
    },
    60_000,
  );

  it("L6 control: yaml's quadratic check reads the 64 KiB list-key map's keys more than twice each", () => {
    const { doc, count } = countedKeys("? [a]\n: 1\n".repeat(6553));
    const map = doc.contents;
    if (map === null || !("items" in map)) throw new Error("no map");
    expect(quadratic(map.items as Pair[])).toBe(false);
    expect(count.reads).toBeGreaterThan(2 * count.pairs);
  }, 60_000);

  const dist = fileURLToPath(
    new URL("../../../dist/core/model/yaml.js", import.meta.url),
  );

  it.each(COLLECTION_KEYS)(
    "L7: %s reaches K1 at line 1, in a child killed after 30 s",
    (name, build) => {
      const script = `
        const { readFileSync } = await import("node:fs");
        const { parseBook } = await import(${JSON.stringify(dist)});
        const text = readFileSync(0, "utf8");
        const t0 = Date.now();
        const r = parseBook(text);
        console.log(JSON.stringify({ r, ms: Date.now() - t0 }));
      `;
      const child = spawnSync(
        process.execPath,
        ["--max-old-space-size=1024", "--input-type=module", "-e", script],
        { encoding: "utf8", input: build(), timeout: 30_000 },
      );
      expect(child.signal, child.stderr).toBeNull();
      expect(child.status, child.stderr).toBe(0);
      const out = JSON.parse(child.stdout) as { r: unknown; ms: number };
      console.info(`L7 ${name}: ${String(out.ms)} ms`);
      expect(out.r).toEqual({
        ok: false,
        reason: "a map key is a list or map",
        line: 1,
      });
    },
    60_000,
  );
});
