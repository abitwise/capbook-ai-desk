// CAP-075 criterion 7, QE: real input through every parseBook caller. A map used
// as a key, nested 100 to 400 deep (no alias), in a child process under
// --jitless and a fixed stack, so the band where building values overflows does
// not depend on JIT warm-up. Every depth must give a result, never a throw, and
// each refusal must carry its caller's existing code, exactly once.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { HOST, makeBook, NOW } from "../../helpers/book.js";

const dist = (rel: string) =>
  fileURLToPath(new URL(`../../../dist/${rel}`, import.meta.url));

describe("deep map keys through the callers, no JIT (criterion 7, QE)", () => {
  it("config.yaml, state.yaml, a write and a stored version each refuse once and never throw", () => {
    const root = makeBook();
    const script = `
      const { writeFileSync } = await import("node:fs");
      const { join } = await import("node:path");
      const { loadConfig } = await import(${JSON.stringify(dist("core/book/config.js"))});
      const { readHeads } = await import(${JSON.stringify(dist("core/book/versions.js"))});
      const { applyChanges } = await import(${JSON.stringify(dist("core/book/writer.js"))});
      const { appendEntry, bareSha256, makeEntry, readLedger } = await import(${JSON.stringify(dist("core/book/ledger.js"))});
      const { readFileSync } = await import("node:fs");
      const { parseVersion } = await import(${JSON.stringify(dist("core/positions/version.js"))});
      const root = ${JSON.stringify(root)};
      const ctx = { command: "test write", profile: "interactive", run: null,
        now: ${JSON.stringify(NOW)}, pid: process.pid, host: ${JSON.stringify(HOST)} };
      const errs = (r) => r.ok ? "ok" : r.errors.map((e) =>
        e.code + (Object.hasOwn(e, "line") ? "@line" : "")).join(",");
      const run = (f) => { try { return f(); } catch (e) {
        return "threw:" + (e instanceof Error ? e.name : "?"); } };
      const out = [];
      let built = 0;
      for (let d = 100; d <= 400; d += 5) {
        const text = "? " + "{a: ".repeat(d) + "z" + "}".repeat(d) + "\\n: z\\n";
        writeFileSync(join(root, ".capdesk/config.yaml"), text);
        writeFileSync(join(root, ".capdesk/state.yaml"), text);
        // CAP-009: record both hand edits so the out-of-band scan of step 2a passes
        // and the write is refused by the config check, as this test asserts.
        appendEntry(root, makeEntry(readLedger(root).at(-1), {
          at: ${JSON.stringify(NOW)}, command: "test record", profile: "interactive", run: null,
          files: [".capdesk/config.yaml", ".capdesk/state.yaml"].map((p) => ({
            op: "write", path: p, sha256: bareSha256(readFileSync(join(root, p))) })) }));
        out.push({
          d,
          config: run(() => errs(loadConfig(root))),
          state: run(() => errs(readHeads(root))),
          write: run(() => errs(applyChanges(root, ctx, () => { built++; return new Map(); }))),
          version: run(() => { const r = parseVersion(new TextEncoder().encode(text), "positions/v.yaml");
            return r.ok ? "ok" : r.error.code + (Object.hasOwn(r.error, "line") ? "@line" : ""); }),
        });
      }
      console.log(JSON.stringify({ built, out }));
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
    const { built, out } = JSON.parse(result.stdout) as {
      built: number;
      out: {
        d: number;
        config: string;
        state: string;
        write: string;
        version: string;
      }[];
    };
    expect(out).toHaveLength(61);
    expect(built).toBe(0);
    const all = out.flatMap((o) => [o.config, o.state, o.write, o.version]);
    expect(all.filter((s) => s.startsWith("threw:"))).toEqual([]);
    // A file that parses fails the caller's schema (one or more errors of the
    // same code); one that does not parse gives the caller's code once. The
    // writer reads config.yaml deeper in the stack, so near a band edge its
    // result may differ from loadConfig's; both keep the code.
    const codes = (code: string) => new RegExp(`^${code}(@line)?(,${code})*$`);
    for (const o of out) {
      expect(o.config).toMatch(codes("CONFIG_INVALID"));
      expect(o.write).toMatch(codes("CONFIG_INVALID"));
      expect(o.state).toMatch(codes("FILE_MODIFIED"));
      expect(o.version).toBe("FILE_MODIFIED");
    }
    // The scan crosses the compose limit: some depth is refused before values
    // are built (config names the line), so the deepest depths are covered.
    expect(out.map((o) => o.config)).toContain("CONFIG_INVALID@line");
  }, 60_000);
});
