// CAP-067 criterion 6 (ADR-0006 gf-arch41, "A stored version, the cap and one
// listing"): readVersion lists `<kind>/` once, opens each candidate by its listed
// name, and stops at the 200th problem with one count problem. Listings and opens
// are counted through a wrapped node:fs (the cap067-qe.test.ts approach), never by
// wall time. Fixtures are written at test time into a book made by init and removed
// after each test by the book helper.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const probe = vi.hoisted(() => ({
  /** Paths given to readdirSync and openSync, in call order. */
  listed: [] as string[],
  opened: [] as string[],
  /** A path whose open fails with ENOENT: listed, then gone (not cleared by reset). */
  vanish: "",
  reset() {
    this.listed = [];
    this.opened = [];
  },
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs")>();
  const wrapped = {
    ...real,
    readdirSync: ((...args: Parameters<typeof real.readdirSync>) => {
      probe.listed.push(String(args[0]));
      return real.readdirSync(...args);
    }) as typeof real.readdirSync,
    openSync: ((...args: Parameters<typeof real.openSync>) => {
      probe.opened.push(String(args[0]));
      if (String(args[0]) === probe.vanish) {
        throw Object.assign(new Error("gone"), { code: "ENOENT" });
      }
      return real.openSync(...args);
    }) as typeof real.openSync,
  };
  return { ...wrapped, default: wrapped };
});

const { readVersion } = await import("../../../src/core/book/versions.js");
const { readListedFile } = await import("../../../src/core/book/read.js");
const { makeBook } = await import("../../helpers/book.js");
const { writeState } = await import("../../helpers/versions.js");

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const MISMATCH = "the stored version does not match the id in its name";
const H16 = "abcdef0123456789";
const H = `sha256:${H16}${"0".repeat(48)}`;
const sha256 = (b: string | Uint8Array) =>
  createHash("sha256").update(b).digest("hex");
const name = (i: number, h16 = H16) =>
  `${String(i).padStart(5, "0")}-${h16}.yaml`;
const countMessage = (c: number) =>
  `the directory holds ${c} stored versions named with this id; reading stopped after the first 200 faults`;

type Kind = "positions" | "policy";

/** A book made by init whose `kind` head is `id`, with `n` one-byte `x` candidates. */
function book(kind: Kind, n: number, id = H): string {
  const root = makeBook();
  writeState(root, {
    policy: kind === "policy" ? id : null,
    positions: kind === "positions" ? id : null,
  });
  const dir = join(root, kind);
  mkdirSync(dir, { recursive: true });
  const h16 = id.slice(7, 23);
  for (let i = 1; i <= n; i++) writeFileSync(join(dir, name(i, h16)), "x");
  return root;
}

/** Listings of `<kind>/` and opens of its candidate files, from the probe. */
function counts(root: string, kind: Kind) {
  const dir = join(root, kind);
  return {
    listings: probe.listed.filter((p) => p === dir).length,
    opens: probe.opened.filter(
      (p) =>
        dirname(p) === dir &&
        /^[0-9]{4,}-[0-9a-f]{16}\.yaml$/.test(basename(p)),
    ).length,
  };
}

function read(root: string, kind: Kind, id = H) {
  probe.reset();
  return readVersion(root, kind, id, kind);
}

beforeEach(() => {
  probe.reset();
  probe.vanish = "";
});

describe("readVersion: the cap and one listing (CAP-067 criterion 6)", () => {
  it("the fixture byte x does not hash to the head's id16", () => {
    expect(sha256("x").startsWith(H16)).toBe(false);
  });

  for (const n of [10000, 1000]) {
    it(`${n} bad candidates: 201 problems, 1 listing, 200 opens`, () => {
      const root = book("positions", n);
      const result = read(root, "positions");
      const c = counts(root, "positions");
      expect.soft(c).toEqual({ listings: 1, opens: 200 });
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.errors).toHaveLength(201);
      for (const e of result.errors) expect(e.code).toBe("FILE_MODIFIED");
      expect(result.errors.slice(0, 200)).toEqual(
        Array.from({ length: 200 }, (_, i) => ({
          code: "FILE_MODIFIED",
          message: MISMATCH,
          file: `positions/${name(i + 1)}`,
          hint: HINT,
        })),
      );
      expect(result.errors[200]).toStrictEqual({
        code: "FILE_MODIFIED",
        message: countMessage(n),
        file: "positions",
        hint: HINT,
      });
      expect("field" in (result.errors[200] as object)).toBe(false);
      // NFR-01: two runs are equal; NFR-14: no candidate byte in the result.
      const again = read(root, "positions");
      expect(JSON.stringify(again)).toBe(JSON.stringify(result));
      expect(JSON.stringify(result)).not.toMatch(/"x"|\bx\b/);
    }, 120_000);
  }

  it("exactly 200 bad candidates: 200 problems, no count problem, 200 opens", () => {
    const root = book("positions", 200);
    const result = read(root, "positions");
    expect.soft(counts(root, "positions")).toEqual({ listings: 1, opens: 200 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(200);
    expect(result.errors.every((e) => e.message === MISMATCH)).toBe(true);
    expect(result.errors[199]?.file).toBe(`positions/${name(200)}`);
  }, 60_000);

  it("201 bad candidates: 201 problems, the last counts 201", () => {
    const root = book("positions", 201);
    const result = read(root, "positions");
    expect.soft(counts(root, "positions")).toEqual({ listings: 1, opens: 200 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(201);
    expect(result.errors[200]).toStrictEqual({
      code: "FILE_MODIFIED",
      message: countMessage(201),
      file: "positions",
      hint: HINT,
    });
  }, 60_000);

  it("201 bad candidates in policy/ with the policy head: file: policy", () => {
    const root = book("policy", 201);
    const result = read(root, "policy");
    expect.soft(counts(root, "policy")).toEqual({ listings: 1, opens: 200 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(201);
    expect(result.errors[0]?.file).toBe(`policy/${name(1)}`);
    expect(result.errors[199]?.file).toBe(`policy/${name(200)}`);
    expect(result.errors[200]).toStrictEqual({
      code: "FILE_MODIFIED",
      message: countMessage(201),
      file: "policy",
      hint: HINT,
    });
  }, 60_000);

  it("199 bad candidates and an intact 00200: 199 problems, no count problem (R2)", () => {
    const intact = "intact stored version bytes\n";
    const id = `sha256:${sha256(intact)}`;
    const h16 = id.slice(7, 23);
    expect(sha256("x").startsWith(h16)).toBe(false);
    const root = book("positions", 199, id);
    writeFileSync(join(root, "positions", name(200, h16)), intact);
    const result = read(root, "positions", id);
    expect.soft(counts(root, "positions")).toEqual({ listings: 1, opens: 200 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toEqual(
      Array.from({ length: 199 }, (_, i) => ({
        code: "FILE_MODIFIED",
        message: MISMATCH,
        file: `positions/${name(i + 1, h16)}`,
        hint: HINT,
      })),
    );
  }, 60_000);

  it("a candidate listed and gone at the open gives no problem and does not count", () => {
    const root = book("positions", 201);
    probe.vanish = join(root, "positions", name(5));
    const result = read(root, "positions");
    expect(counts(root, "positions")).toEqual({ listings: 1, opens: 201 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(200);
    expect(result.errors.map((e) => e.file)).not.toContain(
      `positions/${name(5)}`,
    );
    expect(result.errors[199]?.file).toBe(`positions/${name(201)}`);
  }, 60_000);

  it("readListedFile refuses a name that is not one path component", () => {
    const root = book("positions", 0);
    expect(() => readListedFile(root, "positions", "a/b")).toThrow(TypeError);
    expect(() => readListedFile(root, "positions", "..")).toThrow(TypeError);
  });
});
