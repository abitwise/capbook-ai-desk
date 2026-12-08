// CAP-129 criterion 4: a swap after the walk's listing is still refused. A
// ledgered prices file is regular when the walk lists prices/, and is replaced
// right before the scan opens it (injected at openSync, as the CAP-008 swap
// tests do) by a link to an outside regular file, or by a FIFO. The scan gives
// exactly one FILE_MODIFIED "not a regular file" at that file, reads 0 bytes
// through it, never opens the link's target, returns (the FIFO case within its
// declared timeout), and changes 0 bytes of the book. node:fs is wrapped only
// to inject the swap and record opens and reads; every call reaches the real fs.
import {
  cpSync,
  mkdtempSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  /** Every path openSync was called with, in order. */
  opened: [] as string[],
  /** Bytes read through descriptors, summed by path. */
  bytesByPath: new Map<string, number>(),
  fdPath: new Map<number, string>(),
  /** Right before the real open of this path, run `swap` once. */
  swapAtOpen: undefined as { path: string; swap: () => void } | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    openSync: ((p: string, flags: number, mode?: number) => {
      rec.opened.push(String(p));
      const so = rec.swapAtOpen;
      if (so !== undefined && String(p) === so.path) {
        rec.swapAtOpen = undefined;
        so.swap();
      }
      const fd = real.openSync(p, flags, mode);
      rec.fdPath.set(fd, String(p));
      return fd;
    }) as RealFs["openSync"],
    readSync: ((
      fd: number,
      buf: Buffer,
      offset: number,
      length: number,
      position: null,
    ) => {
      const n = real.readSync(fd, buf, offset, length, position);
      const p = rec.fdPath.get(fd);
      if (p !== undefined)
        rec.bytesByPath.set(p, (rec.bytesByPath.get(p) ?? 0) + n);
      return n;
    }) as RealFs["readSync"],
    closeSync: (fd: number) => {
      rec.fdPath.delete(fd);
      real.closeSync(fd);
    },
  };
  return { ...wrapped, default: wrapped };
});

const { outOfBandScan } = await import("../../../src/core/book/doctor.js");
const { modifiedHint } = await import("../../../src/core/book/scan.js");
const { run } = await import("../../../src/cli/main.js");
const { HOST, NOW, tempDir } = await import("../../helpers/book.js");
const { close, computeBook, inst, policyOf, pos, putPrices } =
  await import("../../helpers/compute-book.js");
const { fullSnapshot, mkfifo } = await import("../../helpers/doctor.js");

const NOT_REGULAR = "the ledgered path is not a regular file";

/** `n` consecutive dates ending at AS_OF, ascending. */
const datesBefore = (n: number): string[] =>
  Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(2026, 10, 27 - (n - 1 - i))).toISOString().slice(0, 10),
  );

const DATES = datesBefore(64);
const FILE = `prices/${DATES[31] as string}.yaml`;

let base = "";

beforeAll(() => {
  const root = computeBook({
    policy: policyOf([["core", 1]]),
    instruments: [inst("X", "core")],
    positions: [pos("X", "10")],
  });
  DATES.forEach((d, i) =>
    putPrices(root, d, { closes: [close("X", `${i + 1}.00`)], fx: [] }),
  );
  // computeBook's temp dir is removed after the first test; keep a copy.
  base = path.join(
    realpathSync(mkdtempSync(path.join(tmpdir(), "capdesk-cap129-"))),
    "book",
  );
  cpSync(root, base, { recursive: true });
}, 120_000);

afterAll(() => {
  if (base !== "") rmSync(path.dirname(base), { recursive: true, force: true });
});

beforeEach(() => {
  rec.opened = [];
  rec.bytesByPath.clear();
  rec.fdPath.clear();
  rec.swapAtOpen = undefined;
});

interface Armed {
  root: string;
  /** The link's target (an outside regular file), or undefined for a FIFO. */
  target: string | undefined;
}

/** A fresh copy of the book with FILE armed to be swapped right before its open. */
function armed(kind: "link" | "fifo"): Armed {
  const root = path.join(tempDir(), "book");
  cpSync(base, root, { recursive: true });
  const out = path.join(tempDir(), "swap");
  let target: string | undefined;
  if (kind === "link") {
    // Other bytes than the ledgered file, so a followed link would hash differently.
    target = path.join(tempDir(), "target.yaml");
    writeFileSync(target, "schema: 1\n");
    symlinkSync(target, out);
  } else {
    mkfifo(out);
  }
  rec.swapAtOpen = {
    path: path.join(root, FILE),
    swap: () => renameSync(out, path.join(root, FILE)),
  };
  return { root, target };
}

/**
 * The snapshot with FILE's own entry left out (it is the swapped entry), and
 * prices/'s mtime, which the swap's rename into it moves.
 */
function bookWithout(root: string): Record<string, string> {
  const snap = fullSnapshot(root);
  return Object.fromEntries(
    Object.entries(snap)
      .filter(([k]) => k !== FILE)
      .map(([k, v]) => [k, k === "prices" ? v.replace(/ mtime=\S+/, "") : v]),
  );
}

const expected = [
  {
    code: "FILE_MODIFIED",
    message: NOT_REGULAR,
    file: FILE,
    hint: modifiedHint(FILE),
    blocking: true,
  },
];

describe("CAP-129 criterion 4: a swap after the walk's listing is still refused", () => {
  it.each(["link", "fifo"] as const)(
    "the scan: a ledgered prices file swapped for a %s right before its open is exactly one FILE_MODIFIED, 0 bytes read",
    (kind) => {
      const { root, target } = armed(kind);
      const before = bookWithout(root);
      const scan = outOfBandScan(root);
      expect(rec.swapAtOpen).toBeUndefined(); // the swap ran
      expect(scan.findings).toEqual(expected);
      expect(rec.bytesByPath.get(path.join(root, FILE)) ?? 0).toBe(0);
      if (target !== undefined) expect(rec.opened).not.toContain(target);
      expect(bookWithout(root)).toEqual(before);
    },
    10_000,
  );

  it.each(["link", "fifo"] as const)(
    "doctor in process: a %s swapped in right before the open exits 2 with the same single finding",
    async (kind) => {
      const { root, target } = armed(kind);
      const before = bookWithout(root);
      const r = await run(["doctor", "--book", root, "--json"], {
        now: new Date(NOW),
        env: {},
        cwd: "/",
        host: HOST,
        pid: process.pid,
      });
      expect(rec.swapAtOpen).toBeUndefined();
      expect(r.code).toBe(2);
      const body = JSON.parse(r.stdout) as { errors: unknown[] };
      // The CLI drops `blocking` (stripFinding, ADR-0011 gf-arch52).
      expect(body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: NOT_REGULAR,
          file: FILE,
          hint: modifiedHint(FILE),
        },
      ]);
      expect(rec.bytesByPath.get(path.join(root, FILE)) ?? 0).toBe(0);
      if (target !== undefined) expect(rec.opened).not.toContain(target);
      expect(bookWithout(root)).toEqual(before);
    },
    10_000,
  );
});
