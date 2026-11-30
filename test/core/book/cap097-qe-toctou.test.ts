// CAP-097 QE (proposal A, ADR-0011 gf-arch64): an untracked strategy.md that
// changes on disk after rule 6 read it and before the write. node:fs is
// wrapped so that the close of rule 6's descriptor on strategy.md writes other
// bytes there, once. adopt must still record, write and commit exactly the
// bytes rule 6 read and checked: the entry's sha256, the item id, the file on
// disk and the committed blob agree. Synthetic temp books made by init.
import path from "node:path";
import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const hook = vi.hoisted(() => ({
  target: "",
  fd: -1,
  swap: undefined as Uint8Array | undefined,
  fired: 0,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    openSync: ((...args: Parameters<RealFs["openSync"]>) => {
      const fd = real.openSync(...args);
      if (hook.target !== "" && String(args[0]) === hook.target) hook.fd = fd;
      return fd;
    }) as RealFs["openSync"],
    closeSync: ((fd: number) => {
      real.closeSync(fd);
      if (fd === hook.fd && hook.swap !== undefined) {
        hook.fd = -1;
        const swap = hook.swap;
        hook.swap = undefined;
        hook.fired += 1;
        real.writeFileSync(hook.target, swap);
      }
    }) as RealFs["closeSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { readFileSync, writeFileSync } = await import("node:fs");
const { git, ledger, makeBook } = await import("../../helpers/book.js");
const { adoptRun } = await import("../../helpers/cap097.js");

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

describe("QE: strategy.md changed between rule 6's read and the write", () => {
  it("the sha256 recorded, the item id, the bytes on disk and the committed blob are the bytes rule 6 read", async () => {
    const root = makeBook();
    const file = path.join(root, "strategy.md");
    const read = Buffer.from("# the bytes rule 6 reads\n");
    writeFileSync(file, read);
    hook.target = file;
    hook.swap = Buffer.from("# a concurrent edit after the read\n");
    try {
      const got = await adoptRun(root, ["strategy.md"]);
      expect(hook.fired).toBe(1);
      expect(got.code).toBe(0);
      const hex = sha(read);
      expect(ledger(root).at(-1)).toMatchObject({
        command: "ledger adopt",
        files: [{ path: "strategy.md", sha256: hex }],
        approval: {
          items: [{ kind: "adopt", id: `strategy.md@sha256:${hex}` }],
        },
      });
      expect(Buffer.compare(readFileSync(file), read)).toBe(0);
      expect(
        Buffer.compare(
          Buffer.from(git(root, "show", "HEAD:strategy.md")),
          read,
        ),
      ).toBe(0);
    } finally {
      hook.target = "";
      hook.swap = undefined;
    }
  });
});
