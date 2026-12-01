// Preloaded with NODE_OPTIONS=--import=<file URL> by test/helpers/non-utf8.ts (CAP-099).
// Makes one directory list extra raw entry names, so the non-UTF-8 name tests assert the
// U+FFFD and raw-byte-order claim on every leg, including a volume that refuses such a
// name (macOS APFS). Active only when CAPDESK_TEST_FAKE_NAMES is set, as JSON
// { "dir": <path>, "names": [<hex>, ...] }:
// - readdirSync of exactly that directory, with the buffer encoding, gets the names
//   appended in the given order;
// - lstatSync of exactly <dir>/<name> returns the Stats of a real regular file (this
//   preload file), so the walk keeps the entry as a file rather than dropping it as
//   listed but gone.
// syncBuiltinESMExports() carries the wrappers to ESM named imports of node:fs (dist).
// Test-only: it never touches src/.
import { Buffer } from "node:buffer";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { fileURLToPath } from "node:url";

const spec = process.env.CAPDESK_TEST_FAKE_NAMES;

if (spec !== undefined) {
  const { dir, names } = JSON.parse(spec);
  const dirBuf = Buffer.from(dir);
  const raw = names.map((hex) => Buffer.from(hex, "hex"));
  const paths = raw.map((name) =>
    Buffer.concat([dirBuf, Buffer.from("/"), name]),
  );
  const asBuffer = (p) =>
    Buffer.isBuffer(p) ? p : typeof p === "string" ? Buffer.from(p) : undefined;
  const isBufferEncoding = (opts) =>
    opts === "buffer" ||
    (typeof opts === "object" &&
      opts !== null &&
      opts.encoding === "buffer" &&
      opts.withFileTypes !== true);
  const realFile = fileURLToPath(import.meta.url);

  const realReaddirSync = fs.readdirSync;
  fs.readdirSync = function readdirSync(p, opts) {
    const listed = realReaddirSync.call(this, p, opts);
    const at = asBuffer(p);
    if (at !== undefined && at.equals(dirBuf) && isBufferEncoding(opts)) {
      return [...listed, ...raw.map((name) => Buffer.from(name))];
    }
    return listed;
  };

  const realLstatSync = fs.lstatSync;
  fs.lstatSync = function lstatSync(p, opts) {
    const at = asBuffer(p);
    if (at !== undefined && paths.some((q) => q.equals(at))) {
      return realLstatSync.call(this, realFile, opts);
    }
    return realLstatSync.call(this, p, opts);
  };

  syncBuiltinESMExports();
}
