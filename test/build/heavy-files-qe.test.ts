// CAP-103 QE (ADR-0001 "Heavy-child test harness", gf-arch72): a heavy file is
// one that spawns a child with a V8 heap cap of 1536 MiB or more, whatever the
// spelling. test/build/heavy-files.test.ts reads the dash spelling of the V8
// heap flag followed by `=` and digits or a template placeholder. Node also
// honours the underscore spelling (V8 treats - and _ alike in flag names), and a
// cap can be built by concatenating a string that ends at the `=` with a
// number; QE measured both at a 1632 MiB heap limit for 1536 on Node 26.12.1.
// This guard reads those spellings too and checks that the list still holds.
// It reads the same exported list as vitest.config.ts. (The flag is never
// spelled out in this file, so this file passes no heap cap.)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { HEAVY_TEST_FILES } from "../../vitest.config.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const HEAVY_MIB = 1536;
// Built from parts, so this file's own source passes no heap cap.
const DASH = "--max-old-space-" + "size";
const UNDER = "--max_old_space_" + "size";

/**
 * The heap caps a source passes, in any spelling V8 accepts. A cap built at
 * run time (a template placeholder, or a string that ends at the `=` and is
 * concatenated) is unknown and counts as heavy. A mention without `=` (prose
 * in a comment) is not a cap.
 */
function heapCaps(source: string): number[] {
  const caps: number[] = [];
  for (const m of source.matchAll(
    /--max[-_]old[-_]space[-_]size=(?:(\d+)|(\$\{)|(["'`]\s*\+))/g,
  )) {
    caps.push(m[1] === undefined ? Number.POSITIVE_INFINITY : Number(m[1]));
  }
  return caps;
}

function testFiles(): string[] {
  return readdirSync(join(root, "test"), { recursive: true, encoding: "utf8" })
    .map((f) => "test/" + f.split("\\").join("/"))
    .filter((f) => f.endsWith(".test.ts") && !f.startsWith("test/fixtures/"))
    .sort();
}

describe("heavy-child files, every cap spelling (gf-arch72, QE)", () => {
  it("reads the dash and underscore spellings, run-time caps and concatenated caps", () => {
    expect(heapCaps(`"${DASH}=1024", "${DASH}=4096"`)).toEqual([1024, 4096]);
    expect(heapCaps(`"${UNDER}=2048"`)).toEqual([2048]);
    expect(heapCaps(`NODE_OPTIONS: "${UNDER}=1536"`)).toEqual([1536]);
    expect(heapCaps(DASH + "=${String(heapMiB)}")).toEqual([
      Number.POSITIVE_INFINITY,
    ]);
    expect(heapCaps(`"${DASH}=" + String(heap)`)).toEqual([
      Number.POSITIVE_INFINITY,
    ]);
    expect(heapCaps(`'${UNDER}='+heap`)).toEqual([Number.POSITIVE_INFINITY]);
    // prose, not a cap
    expect(heapCaps(`// under ${DASH}, a 60 s SIGKILL timer`)).toEqual([]);
    expect(heapCaps(DASH)).toEqual([]);
  });

  it("every test file with a heap cap of 1536 MiB or more, in any spelling, is on the list", () => {
    const heavy = testFiles().filter((f) =>
      heapCaps(readFileSync(join(root, f), "utf8")).some((n) => n >= HEAVY_MIB),
    );
    expect(heavy.length).toBeGreaterThan(0);
    expect([...HEAVY_TEST_FILES].sort()).toEqual(heavy);
  });
});
