// CAP-008 Security S-2 (note 316927bd), fixed per Architect gf-arch48 (note
// 23d9a205, ADR-0004 gf-arch48), R3. doctor's read-only git calls have a 10 s
// limit and are killed with SIGKILL: a repository config that includes a FIFO
// no one writes (`include.path = fifo`) makes git block on its open, and doctor
// then gives one GIT_FAILED with exit 1 instead of hanging. Synthetic temp
// books only.
import { spawnSync } from "node:child_process";
import { appendFileSync, closeSync, constants, openSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { makeBook } from "../helpers/book.js";
import { mkfifo, type Problem } from "../helpers/doctor.js";

const BIN = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const CHILD_MS = 60_000;
const TIMEOUT = 90_000;

const fifos: string[] = [];

// Registered after the helpers' afterEach, so it runs first: a red run must
// leave no git blocked on the FIFO. A non-blocking write open releases any
// blocked reader; ENXIO means no reader is left.
afterEach(() => {
  for (const fifo of fifos.splice(0)) {
    try {
      closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK));
    } catch {
      // no reader left, or the FIFO is gone
    }
  }
});

describe("a git read that blocks is cut off (S-2, gf-arch48 R3)", () => {
  it(
    "an include.path FIFO in .git/config: no kill by the test bound, exit 1, exactly one GIT_FAILED, well under 30 s",
    () => {
      const root = makeBook();
      const fifo = path.join(root, ".git", "fifo");
      mkfifo(fifo);
      fifos.push(fifo);
      appendFileSync(
        path.join(root, ".git", "config"),
        "[include]\n\tpath = fifo\n",
      );
      const started = Date.now();
      const r = spawnSync(
        process.execPath,
        [BIN, "doctor", "--book", root, "--json"],
        { encoding: "utf8", timeout: CHILD_MS, killSignal: "SIGKILL" },
      );
      const ms = Date.now() - started;
      expect(r.signal).toBe(null);
      expect(r.status).toBe(1);
      const body = JSON.parse(r.stdout) as { errors: Problem[] };
      expect(body.errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
      expect(ms).toBeLessThan(30_000);
    },
    TIMEOUT,
  );
});
