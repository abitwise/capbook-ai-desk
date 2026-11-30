// CAP-093 Security F1 (R2b, NFR-14, ADR-0001 "YAML duplicate keys (R2)"): the
// duplicate pass must not put a raw JS number into its Set. V8 hashes a number
// in a Set or Map with an unseeded, invertible function (ComputeLongHash for a
// double), so doubles crafted to share the low hash bits all land in one bucket
// chain and each has/add walks it: quadratic (Security measured 1 MiB 3 s and
// 4 MiB 41 s for the pass alone). The keys are built at test time by inverting
// ComputeLongHash from a fixed seed, about 4 MiB as a block map, and parseBook
// runs in a child with a 1 GiB heap that is killed after 30 s, in the L7/Q3
// shape. Wall time is never asserted. On a V8 whose number hash differs, the
// keys do not collide and this stays a green guard that cannot fail falsely.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const DUP = "a key appears twice in one map";
const M = (1n << 64n) - 1n;
const mul = (a: bigint, b: bigint): bigint => (a * b) & M;

/** The inverse of an odd a modulo 2^64 (Newton). */
function modInverse(a: bigint): bigint {
  let x = a;
  for (let i = 0; i < 7; i++) x = mul(x, (2n - mul(a, x)) & M);
  return x;
}

/** V8's ComputeLongHash (src/utils/utils.h), truncated to 30 bits. */
function longHash(k: bigint): bigint {
  let h = ((~k & M) + (k << 18n)) & M;
  h ^= h >> 31n;
  h = mul(h, 21n);
  h ^= h >> 11n;
  h = (h + (h << 6n)) & M;
  h ^= h >> 22n;
  return h & 0x3fffffffn;
}

function unXorShiftRight(y: bigint, s: bigint): bigint {
  let x = y;
  for (let i = 0n; i <= 64n / s; i++) x = y ^ (x >> s);
  return x & M;
}

const INV_65 = modInverse(65n);
const INV_21 = modInverse(21n);
const INV_262143 = modInverse(262143n);

/** The 64-bit pattern whose full ComputeLongHash state is h. */
function invertLongHash(h: bigint): bigint {
  let x = unXorShiftRight(h, 22n);
  x = mul(x, INV_65);
  x = unXorShiftRight(x, 11n);
  x = mul(x, INV_21);
  x = unXorShiftRight(x, 31n);
  return mul((x + 1n) & M, INV_262143);
}

/**
 * About 4 MiB of `<double>: 0` lines whose doubles are distinct, finite, not
 * small integers (a Smi hashes otherwise), read back exactly from their text,
 * and share the low 20 bits of ComputeLongHash. Fixed seed: same text each run.
 */
function colliding4MiB(): { text: string; first: string } {
  const mask = (1n << 20n) - 1n;
  const target = 12345n;
  const view = new DataView(new ArrayBuffer(8));
  const seen = new Set<string>();
  const lines: string[] = [];
  let length = 0;
  let first = "";
  let r = 1n;
  while (length < 4 * 1024 * 1024) {
    r = (r * 6364136223846793005n + 1442695040888963407n) & M;
    const bits = invertLongHash((r & ~mask & M) | target);
    if ((longHash(bits) & mask) !== target) throw new Error("inversion failed");
    view.setBigUint64(0, bits);
    const d = view.getFloat64(0);
    if (!Number.isFinite(d)) continue;
    if (Number.isInteger(d) && Math.abs(d) < 2 ** 31) continue;
    const s = String(d);
    if (Number(s) !== d || seen.has(s)) continue;
    seen.add(s);
    if (first === "") first = s;
    const line = `${s}: 0\n`;
    lines.push(line);
    length += line.length;
  }
  return { text: lines.join(""), first };
}

describe("F1: no quadratic duplicate pass on hash-colliding doubles, by a kill timer (R2b)", () => {
  const dist = fileURLToPath(
    new URL("../../../dist/core/model/yaml.js", import.meta.url),
  );
  const built = colliding4MiB();

  function inChild(text: string) {
    const script = `
      const { readFileSync } = await import("node:fs");
      const { parseBook } = await import(${JSON.stringify(dist)});
      const text = readFileSync(0, "utf8");
      const t0 = Date.now();
      const r = parseBook(text);
      console.log(JSON.stringify({ r: r.ok ? { ok: true } : r, ms: Date.now() - t0 }));
    `;
    const child = spawnSync(
      process.execPath,
      ["--max-old-space-size=1024", "--input-type=module", "-e", script],
      { encoding: "utf8", input: text, timeout: 30_000 },
    );
    expect(child.signal, child.stderr).toBeNull();
    expect(child.status, child.stderr).toBe(0);
    return JSON.parse(child.stdout) as { r: unknown; ms: number };
  }

  it("about 4 MiB of colliding double keys parse ok in a child killed after 30 s", () => {
    const out = inChild(built.text);
    console.info(`F1 colliding: ${String(out.ms)} ms`);
    expect(out.r).toEqual({ ok: true });
  }, 60_000);

  it("the same keys with the first repeated last give the duplicate at the last line, in a child killed after 30 s", () => {
    const text = `${built.text}${built.first}: 1\n`;
    const out = inChild(text);
    console.info(`F1 duplicate: ${String(out.ms)} ms`);
    expect(out.r).toEqual({
      ok: false,
      reason: DUP,
      line: text.split("\n").length - 1,
    });
  }, 60_000);
});
