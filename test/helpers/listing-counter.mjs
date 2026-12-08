// Preloaded with --import=<file URL> by test/cli/cap129-command-listings.test.ts
// (CAP-129 criterion 2). Counts every readdirSync call in the whole process by
// path, and the git child processes (execFileSync and spawnSync of "git"), and
// writes { listed, git } as JSON to CAPDESK_TEST_LISTING_OUT on exit. Every call
// reaches the real function. syncBuiltinESMExports makes the ESM named exports
// of node:fs and node:child_process see the wrappers. Test-only: it never
// touches src/.
import { Buffer } from "node:buffer";
import cp from "node:child_process";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";

const out = process.env.CAPDESK_TEST_LISTING_OUT;

if (out !== undefined) {
  const listed = {};
  let git = 0;
  const writeFileSync = fs.writeFileSync;
  const readdirSync = fs.readdirSync;
  fs.readdirSync = function counted(p, ...rest) {
    const key = Buffer.isBuffer(p) ? p.toString() : String(p);
    listed[key] = (listed[key] ?? 0) + 1;
    return readdirSync.call(this, p, ...rest);
  };
  for (const name of ["execFileSync", "spawnSync"]) {
    const real = cp[name];
    cp[name] = function counted(file, ...rest) {
      if (file === "git") git += 1;
      return real.call(this, file, ...rest);
    };
  }
  syncBuiltinESMExports();
  process.on("exit", () => {
    writeFileSync(out, JSON.stringify({ listed, git }));
  });
}
