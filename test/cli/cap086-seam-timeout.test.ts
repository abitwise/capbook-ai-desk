// CAP-086 T7: the stage 6 HEAD read goes through gitRead (ADR-0011 gf-arch52
// Q2, ADR-0004 gf-arch48). In process: run(argv, io) on DEFAULT_COMMANDS with
// node:child_process wrapped, as in doctor-seam-timeout.test.ts. Each git call
// passes through to the real module except the one a test times out; a
// timed-out ls-tree or cat-file gives the criterion 5 fail-closed row.
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealCp = typeof import("node:child_process");

const rec = vi.hoisted(() => ({
  /** Throw a timeout for the git call whose args end with these. */
  timeoutTail: undefined as string[] | undefined,
  hits: 0,
}));

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<RealCp>();
  const wrapped = {
    ...real,
    execFileSync: ((file: string, args: readonly string[], opts: object) => {
      const tail = rec.timeoutTail;
      if (
        file === "git" &&
        tail !== undefined &&
        args.length >= tail.length &&
        tail.every((a, i) => args[args.length - tail.length + i] === a)
      ) {
        rec.hits += 1;
        throw Object.assign(new Error("x"), { code: "ETIMEDOUT" });
      }
      return real.execFileSync(file, args, opts as never);
    }) as RealCp["execFileSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { writeFileSync } = await import("node:fs");
const path = (await import("node:path")).default;
const { run } = await import("../../src/cli/main.js");
const { stringifyBook } = await import("../../src/core/model/yaml.js");
const { git, HOST, makeBook, NOW, snapshot } =
  await import("../helpers/book.js");
const { testWrite } = await import("../helpers/doctor.js");
const { minimal, setList } = await import("../helpers/instruments.js");

const FILE = "prices/2026-11-27.yaml";
const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const NOT_RECORDED = {
  code: "NOT_ADOPTABLE",
  message:
    "the recorded version of this prices file is not in git HEAD, so the edit cannot be checked",
  file: FILE,
  hint: "undo the hand edit, then add new prices with capdesk prices set",
};

const close = (instrument: string, value: string, currency = "EUR") => ({
  instrument,
  close: value,
  currency,
  source: "manual",
});

beforeEach(() => {
  rec.timeoutTail = undefined;
  rec.hits = 0;
});

/** The criterion 3 edit: FILE recorded and committed, then a close added by hand. */
function edited(): string {
  const root = makeBook();
  const r = setList(root, [
    minimal("ETF-WORLD"),
    { ...minimal("B-ETF"), currency: "USD" },
  ]);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  testWrite(root, {
    [FILE]: stringifyBook({ closes: [close("ETF-WORLD", "101.25")], fx: [] }),
  });
  writeFileSync(
    path.join(root, FILE),
    stringifyBook({
      closes: [close("B-ETF", "50", "USD"), close("ETF-WORLD", "101.25")],
      fx: [],
    }),
  );
  return root;
}

async function adopt(root: string) {
  const r = await run(
    ["ledger", "adopt", FILE, "--approval", "ok", "--book", root, "--json"],
    io,
  );
  return {
    code: r.code,
    errors: (JSON.parse(r.stdout) as { errors: unknown[] }).errors,
  };
}

describe("a timed-out stage 6 git read fails closed", () => {
  it.each([
    ["cat-file blob <id>", (id: string) => ["cat-file", "blob", id]],
    ["cat-file -s <id>", (id: string) => ["cat-file", "-s", id]],
    ["ls-tree ... -- <path>", () => ["--", FILE]],
  ])(
    "%s timing out: the criterion 5 row; the book byte-identical",
    async (_, tail) => {
      const root = edited();
      const id = git(root, "rev-parse", `HEAD:${FILE}`).trim();
      const before = snapshot(root);
      rec.timeoutTail = tail(id);
      const got = await adopt(root);
      rec.timeoutTail = undefined;
      expect(rec.hits).toBe(1);
      expect(got.code).toBe(2);
      expect(got.errors).toEqual([NOT_RECORDED]);
      expect(snapshot(root)).toEqual(before);
    },
  );

  it("without a timeout the same edit is adopted (the seam passes calls through)", async () => {
    const root = edited();
    expect((await adopt(root)).code).toBe(0);
  });
});
