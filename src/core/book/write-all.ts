// The one place under src/core/book that calls writeSync: a write counts as done
// only when every byte is written (CAP-041 F1, CAP-168).
import { writeSync } from "node:fs";

/**
 * Writes every byte, or throws: one writeSync may write only a part. `done.written`
 * counts the bytes that went out, also when it throws.
 */
export function writeAll(
  fd: number,
  bytes: Uint8Array,
  done = { written: 0 },
): void {
  while (done.written < bytes.length) {
    const count = writeSync(fd, bytes, done.written);
    if (count === 0) throw new Error("writeAll: the disk took no more bytes");
    done.written += count;
  }
}
