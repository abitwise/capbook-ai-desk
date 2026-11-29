// CAP-010 criterion 24 (ADR-0006 gf-arch39 and gf-arch42, the policy half of the
// per-input size check): a synthetic policy file of at most 1048576 bytes in YAML
// flow entries, in shapes (a), (b) and (c), passes S2 and S3, and the version
// builder (defaults materialised, written through stringifyBook) gives at most
// 6291456 bytes. The test is the measurement of record: each size is in a test
// annotation and on stdout. Fixtures are built at test time, never committed.
// Code points are built with String.fromCodePoint (CAP-058).
import { describe, expect, it } from "vitest";
import { parseBookNoAliases } from "../../../src/core/model/yaml.js";
import { checkShape, policyVersion } from "../../../src/core/policy/schema.js";

/** The limit criterion 24 asserts (the positions half's limit, CAP-067). */
const VERSION_SIZE_LIMIT = 6291456;
/** The input file bound (CAP-057). */
const FILE_BUDGET = 1048576;

const utf8 = (s: string) => Buffer.byteLength(s, "utf8");
// The minimal fixed part, every required field, in flow style; defaults omitted.
const HEAD =
  "{schema: 1,base_currency: EUR,drift_band: {abs_pp: 0,rel_pct: 0},cash: {floor: 0},limits: {position_max_at_cost: 0,position_max_at_market: 0,sector_max: 0,country_max: 0,non_base_currency_max: 0},sleeves: [";
const TAIL = "]}\n";

/** The shortest unique plain ids: letter first (so never a number), base 36, minus YAML words. */
function* ids(): Generator<string> {
  const words = new Set(["null", "true", "false"]);
  for (let n = 0; ; n++) {
    let k = n;
    // Letter-first counting: the first digit in a..z, the rest in 0..9a..z.
    const digits: string[] = [];
    let width = 1;
    let span = 26;
    while (k >= span) {
      k -= span;
      width += 1;
      span *= 36;
    }
    for (let i = 1; i < width; i++) {
      digits.unshift((k % 36).toString(36));
      k = Math.floor(k / 36);
    }
    const s = String.fromCharCode(97 + k) + digits.join("");
    if (!words.has(s)) yield s;
  }
}

/** Fills the sleeves list with entries from `entry(i, id)` while the file fits. */
function fill(
  entry: (i: number, id: string) => string,
  head = HEAD,
  tail = TAIL,
) {
  let size = utf8(head) + utf8(tail);
  const parts: string[] = [];
  const gen = ids();
  for (let i = 0; ; i++) {
    const e = (i === 0 ? "" : ",") + entry(i, gen.next().value as string);
    if (size + utf8(e) > FILE_BUDGET) break;
    size += utf8(e);
    parts.push(e);
  }
  return { text: head + parts.join("") + tail, count: parts.length };
}

const shapeA = () => fill((i, id) => `{id: ${id},target: ${i === 0 ? 1 : 0}}`);

/** One sleeve whose id fills the rest of the file with `cp` written raw. */
function shapeB(cp: number) {
  const ch = String.fromCodePoint(cp);
  const open = `${HEAD}{id: "`;
  const close = `",target: 1}${TAIL}`;
  const n = Math.floor((FILE_BUDGET - utf8(open) - utf8(close)) / utf8(ch));
  return { text: open + ch.repeat(n) + close, count: n };
}

const shapeC = () =>
  fill(
    (i, id) => `{instrument: ${id},weight: ${i === 0 ? 1 : 0}}`,
    `${HEAD}{id: a,target: 1,vehicles: [`,
    `]}${TAIL}`,
  );

function measure(text: string) {
  const parsed = parseBookNoAliases(text);
  if (!parsed.ok) throw new Error(`S2: ${parsed.reason}`);
  const shaped = checkShape(parsed.value);
  if (!shaped.ok) throw new Error(`S3: ${shaped.problems[0].message}`);
  return {
    file: utf8(text),
    version: policyVersion(shaped.policy).bytes.length,
  };
}

const SHAPES: [string, () => { text: string; count: number }][] = [
  ["(a) the most sleeves, shortest unique ASCII ids", shapeA],
  ["(b) one sleeve id of raw U+007F", () => shapeB(0x7f)],
  ["(b) one sleeve id of raw U+0001", () => shapeB(0x01)],
  ["(b) one sleeve id of raw U+0085", () => shapeB(0x85)],
  ["(b) one sleeve id of raw U+E0001", () => shapeB(0xe0001)],
  ["(c) the most vehicles in one sleeve, shortest unique ids", shapeC],
];

describe("criterion 24: a policy version from one file of at most 1048576 bytes (ADR-0006 gf-arch42)", () => {
  for (const [name, build] of SHAPES) {
    it(`${name}: the version is at most 6291456 bytes`, ({ annotate }) => {
      const { text, count } = build();
      const m = measure(text);
      const line = `${name}: ${count} entries, file ${m.file} bytes, version ${m.version} bytes, margin ${VERSION_SIZE_LIMIT - m.version} bytes`;
      // The measurement of record (CAP-010 criterion 24).
      console.log(`CAP-010 criterion 24: ${line}`);
      void annotate(line);
      expect(m.file).toBeLessThanOrEqual(FILE_BUDGET);
      expect(m.file).toBeGreaterThan(FILE_BUDGET - 64);
      expect(m.version).toBeLessThanOrEqual(VERSION_SIZE_LIMIT);
    }, 60_000);
  }
});
