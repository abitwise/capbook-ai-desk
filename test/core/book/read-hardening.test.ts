// CAP-080 (Tech Lead plan 941a6030, T3): book read hardening. listDir drops an
// entry only on an lstat ENOENT and keeps any other failure as kind "other" with
// its errno; readVersion names such a candidate (FILE_MODIFIED, never opened) and
// nextNumber counts it; an open that fails with ENXIO or EOPNOTSUPP (a socket
// swapped in after the lstat) is "not-regular", not "unreadable". node:fs is
// wrapped: the lstat or the open of one exact path throws an error whose message
// holds a marker, so a leak of err.message into a result is seen. A seam, not a
// permission fixture: no chmod, no skip, so a run as root checks the same code.
import { describe, expect, it, vi, beforeEach } from "vitest";
import path from "node:path";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  /** The lstat of exactly `path` throws `error`. */
  lstat: undefined as { path: string; error: unknown } | undefined,
  /** The open of exactly `path` throws `error`. */
  open: undefined as { path: string; error: unknown } | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    lstatSync: ((p: string, ...rest: unknown[]) => {
      if (rec.lstat !== undefined && String(p) === rec.lstat.path) {
        throw rec.lstat.error;
      }
      return real.lstatSync(p, ...(rest as []));
    }) as RealFs["lstatSync"],
    openSync: ((p: string, flags: number, mode?: number) => {
      if (rec.open !== undefined && String(p) === rec.open.path) {
        throw rec.open.error;
      }
      return real.openSync(p, flags, mode);
    }) as RealFs["openSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { listDir, readBookFile, readListedFile } =
  await import("../../../src/core/book/read.js");
const { nextNumber, readHeads, readVersion } =
  await import("../../../src/core/book/versions.js");
const { makeBook, tempDir } = await import("../../helpers/book.js");
const { put, storeVersion, v1, writeState } =
  await import("../../helpers/versions.js");

const MARKER = "a\ncapdesk: OK: forged";
const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";

beforeEach(() => {
  rec.lstat = undefined;
  rec.open = undefined;
});

const errorWith = (code: string) =>
  Object.assign(new Error(MARKER), { code }) as Error;

/** A book holding one valid stored version that the positions head names. */
function storedBook() {
  const root = makeBook();
  const stored = storeVersion(root, v1(), "0001");
  writeState(root, { policy: null, positions: stored.id });
  return { root, ...stored };
}

describe("listDir keeps an entry whose lstat fails, and drops only ENOENT (criterion 1)", () => {
  it.each(["EACCES", "EIO"])(
    "keeps b as kind other with %s, and holds no marker and no path",
    (code) => {
      const root = tempDir();
      put(root, "d/a", "a");
      put(root, "d/b", "b");
      rec.lstat = { path: path.join(root, "d", "b"), error: errorWith(code) };
      const listed = listDir(root, "d");
      expect(listed).toEqual({
        ok: true,
        entries: [
          { name: "a", kind: "file" },
          { name: "b", kind: "other", errno: code },
        ],
      });
      const json = JSON.stringify(listed);
      expect(json).not.toContain("forged");
      expect(json).not.toContain(root);
    },
  );

  it("drops b on ENOENT: a concurrent delete", () => {
    const root = tempDir();
    put(root, "d/a", "a");
    put(root, "d/b", "b");
    rec.lstat = { path: path.join(root, "d", "b"), error: errorWith("ENOENT") };
    expect(listDir(root, "d")).toEqual({
      ok: true,
      entries: [{ name: "a", kind: "file" }],
    });
  });

  it("sets no errno key on an entry whose lstat succeeds", () => {
    const root = tempDir();
    put(root, "d/a", "a");
    const listed = listDir(root, "d");
    expect(listed).toEqual({
      ok: true,
      entries: [{ name: "a", kind: "file" }],
    });
    if (listed.ok)
      expect(Object.hasOwn(listed.entries[0] ?? {}, "errno")).toBe(false);
  });
});

describe("readVersion names a candidate whose lstat failed (criterion 2)", () => {
  it("gives exactly one FILE_MODIFIED with the errno, no FILE_MISSING and no data", () => {
    const { root, id, file } = storedBook();
    rec.lstat = { path: path.join(root, file), error: errorWith("EACCES") };
    const result = readVersion(root, "positions", id, "positions");
    expect(result).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the stored version cannot be read (EACCES)",
          file,
          hint: HINT,
        },
      ],
    });
    expect(JSON.stringify(result)).not.toContain("forged");
  });

  it("never opens the candidate", () => {
    const { root, id, file } = storedBook();
    rec.lstat = { path: path.join(root, file), error: errorWith("EIO") };
    // An open of the same path would throw ENXIO and change the message.
    rec.open = { path: path.join(root, file), error: errorWith("ENXIO") };
    const result = readVersion(root, "positions", id, "positions");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.message)).toEqual([
      "the stored version cannot be read (EIO)",
    ]);
  });
});

describe("nextNumber counts a name whose lstat failed (criterion 3)", () => {
  const first = `positions/0001-${"1".repeat(16)}.yaml`;
  const second = `positions/0002-${"2".repeat(16)}.yaml`;

  it("gives 0003 when the lstat of 0002 throws EACCES", () => {
    const root = makeBook();
    put(root, first, "x");
    put(root, second, "y");
    rec.lstat = { path: path.join(root, second), error: errorWith("EACCES") };
    expect(nextNumber(root, "positions")).toBe("0003");
  });

  it("gives 0002 when the lstat of 0002 throws ENOENT: a concurrent delete", () => {
    const root = makeBook();
    put(root, first, "x");
    put(root, second, "y");
    rec.lstat = { path: path.join(root, second), error: errorWith("ENOENT") };
    expect(nextNumber(root, "positions")).toBe("0002");
  });
});

describe("an open that fails with ENXIO or EOPNOTSUPP is not-regular (criterion 4)", () => {
  const setup = () => {
    const root = tempDir();
    put(root, "positions/f.yaml", "x");
    return { root, target: path.join(root, "positions", "f.yaml") };
  };

  it.each(["ENXIO", "EOPNOTSUPP"])(
    "readBookFile and readListedFile give not-regular with no errno for %s",
    (code) => {
      const { root, target } = setup();
      rec.open = { path: target, error: errorWith(code) };
      expect(readBookFile(root, "positions/f.yaml")).toEqual({
        ok: false,
        reason: "not-regular",
      });
      expect(readListedFile(root, "positions", "f.yaml")).toEqual({
        ok: false,
        reason: "not-regular",
      });
    },
  );

  it("keeps ELOOP not-regular, ENOENT missing and EACCES unreadable with its errno", () => {
    const { root, target } = setup();
    const cases = [
      ["ELOOP", { ok: false, reason: "not-regular" }],
      ["ENOENT", { ok: false, reason: "missing" }],
      ["EACCES", { ok: false, reason: "unreadable", errno: "EACCES" }],
    ] as const;
    for (const [code, expected] of cases) {
      rec.open = { path: target, error: errorWith(code) };
      expect(readBookFile(root, "positions/f.yaml"), code).toEqual(expected);
      expect(readListedFile(root, "positions", "f.yaml"), code).toEqual(
        expected,
      );
    }
  });

  it("gives, through readVersion, one FILE_MODIFIED: the stored version is not a regular file", () => {
    const { root, id, file } = storedBook();
    rec.open = { path: path.join(root, file), error: errorWith("ENXIO") };
    const result = readVersion(root, "positions", id, "positions");
    expect(result).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the stored version is not a regular file",
          file,
          hint: HINT,
        },
      ],
    });
    expect(JSON.stringify(result)).not.toContain("forged");
  });

  it("gives, through readHeads, the heads file is not a regular file", () => {
    const root = makeBook();
    rec.open = {
      path: path.join(root, ".capdesk", "state.yaml"),
      error: errorWith("ENXIO"),
    };
    const result = readHeads(root);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.message)).toEqual([
      "the heads file is not a regular file",
    ]);
  });
});
