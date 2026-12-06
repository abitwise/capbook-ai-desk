// ADR-0001 "Heavy-child test harness" (gf-arch72): a test file that spawns a
// child with a V8 heap cap of 1536 MiB or more is a heavy file and must be on
// HEAVY_TEST_FILES, which vitest.config.ts runs as project "heavy". This guard
// reads the same exported list as the config.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import config, { HEAVY_TEST_FILES } from "../../vitest.config.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const HEAVY_MIB = 1536;
// Built from parts, so this file's own source passes no heap cap.
const FLAG = "--max-old-space-" + "size";

/**
 * The heap caps a source passes. A cap built at run time (a template
 * placeholder) is unknown and counts as heavy, so it must be listed.
 */
function heapCaps(source: string): number[] {
  const caps: number[] = [];
  for (const m of source.matchAll(/--max-old-space-size=(\d+|\$\{)/g)) {
    caps.push(m[1] === "${" ? Number.POSITIVE_INFINITY : Number(m[1]));
  }
  return caps;
}

function testFiles(): string[] {
  return readdirSync(join(root, "test"), { recursive: true, encoding: "utf8" })
    .map((f) => "test/" + f.split("\\").join("/"))
    .filter((f) => f.endsWith(".test.ts") && !f.startsWith("test/fixtures/"))
    .sort();
}

describe("heavy-child files (gf-arch72)", () => {
  it("reads literal and run-time heap caps", () => {
    expect(heapCaps(`"${FLAG}=1024", "${FLAG}=4096"`)).toEqual([1024, 4096]);
    expect(heapCaps(FLAG + "=${String(heapMiB)}")).toEqual([
      Number.POSITIVE_INFINITY,
    ]);
    expect(heapCaps(FLAG)).toEqual([]);
  });

  it("every test file with a heap cap of 1536 MiB or more is on the list", () => {
    const heavy = testFiles().filter((f) =>
      heapCaps(readFileSync(join(root, f), "utf8")).some((n) => n >= HEAVY_MIB),
    );
    expect(heavy.length).toBeGreaterThan(0);
    expect([...HEAVY_TEST_FILES].sort()).toEqual(heavy);
  });

  it("every listed file exists", () => {
    for (const f of HEAVY_TEST_FILES)
      expect(existsSync(join(root, f)), f).toBe(true);
  });

  it("the config runs the list as project heavy, after light, 2 files at once", () => {
    const projects = config.test?.projects as {
      extends?: boolean;
      test: {
        name: string;
        include?: string[];
        exclude?: string[];
        env?: Record<string, string>;
        sequence?: { groupOrder?: number };
        maxWorkers?: number;
      };
    }[];
    expect(projects).toHaveLength(2);
    const [light, heavy] = projects;
    // light extends the root, so its exclude is appended to the root's
    expect(light?.extends).toBe(true);
    expect(light?.test.name).toBe("light");
    expect(light?.test.sequence?.groupOrder).toBe(0);
    expect(light?.test.exclude).toEqual([...HEAVY_TEST_FILES]);
    // heavy sets its own include, and the root's env
    expect(heavy?.extends).toBe(false);
    expect(heavy?.test.name).toBe("heavy");
    expect(heavy?.test.include).toEqual([...HEAVY_TEST_FILES]);
    expect(heavy?.test.env).toEqual(config.test?.env);
    expect(heavy?.test.sequence?.groupOrder).toBe(1);
    expect(heavy?.test.maxWorkers).toBe(2);
  });
});
