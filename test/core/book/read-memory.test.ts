// CAP-009 C4-T11 (CAP-008 J7, Tech Lead a1757f4f and b4663efc): readBookFile
// holds one full-size copy of the file. A child Node process against the built
// dist/ (test/helpers/build-dist.ts) reads a 32 MiB book file and reports how
// far process.memoryUsage().arrayBuffers rose: less than 1.5x the file size.
// The chunked read plus Buffer.concat plus the Uint8Array copy held about 3x.
// The child runs under --max-old-space-size, a 60 s SIGKILL timer and --expose-gc.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, expect, it } from "vitest";
import { tempDir } from "../../helpers/book.js";

const SIZE = 32 * 1024 * 1024;
const KILL_MS = 60_000;
const read = pathToFileURL(
  path.resolve(import.meta.dirname, "../../../dist/core/book/read.js"),
).href;

const CHILD = `
const { readBookFile } = await import(process.env.R_READ);
globalThis.gc();
const base = process.memoryUsage().arrayBuffers;
let peak = base;
const r = readBookFile(process.env.R_ROOT, "big.yaml", Number(process.env.R_MAX));
peak = Math.max(peak, process.memoryUsage().arrayBuffers);
process.stdout.write(JSON.stringify({
  ok: r.ok, length: r.ok ? r.bytes.length : -1, rise: peak - base,
}) + "\\n");
`;

const children: ChildProcess[] = [];
afterEach(() => {
  for (const child of children.splice(0)) child.kill("SIGKILL");
});

function runChild(root: string): Promise<{ code: number | null; out: string }> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        "--max-old-space-size=512",
        "--expose-gc",
        "--input-type=module",
        "-e",
        CHILD,
      ],
      {
        env: {
          ...process.env,
          R_READ: read,
          R_ROOT: root,
          R_MAX: String(SIZE),
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    children.push(child);
    const timer = setTimeout(() => child.kill("SIGKILL"), KILL_MS);
    let out = "";
    child.stdout.on("data", (d: Buffer) => (out += d.toString("utf8")));
    child.stderr.on("data", (d: Buffer) => (out += d.toString("utf8")));
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, out });
    });
  });
}

it(
  "readBookFile of 32 MiB raises arrayBuffers by less than 1.5x the file size",
  { timeout: 90_000 },
  async () => {
    const root = tempDir();
    mkdirSync(root, { recursive: true });
    writeFileSync(path.join(root, "big.yaml"), Buffer.alloc(SIZE, 0x61));
    const { code, out } = await runChild(root);
    expect(code, out).toBe(0);
    const seen = JSON.parse(out) as {
      ok: boolean;
      length: number;
      rise: number;
    };
    expect(seen.ok).toBe(true);
    expect(seen.length).toBe(SIZE);
    // Sanity floor: the read did hold the file. The floor sits a page under
    // SIZE because rise is peak minus a base taken before the read, and a few
    // small ArrayBuffers alive at the base (Node's own, not the file's) can be
    // collected by a GC during the read; under load the rise was measured
    // 35 bytes short of SIZE (QE G1). The claim is the 1.5x ceiling below.
    expect(seen.rise).toBeGreaterThanOrEqual(SIZE - 4096);
    expect(seen.rise).toBeLessThan(1.5 * SIZE);
  },
);
