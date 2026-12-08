// CAP-129 criteria 3 and 5: the out-of-band scan's findings and exits are
// byte-identical with the base. On a book of 64 ledgered prices files, each
// out-of-band case on one ledgered prices/<date>.yaml (and strategy.md edited)
// runs `doctor --json`, `policy show --json` and an applied-form `prices set`
// in process through run(argv, io) with a fixed io. Each exit, stdout and
// stderr equals the golden pinned at main 63f6f409 (before the change), and
// the book is byte-identical after every run (fullSnapshot, .git included):
// reads change nothing, and a refused write changes 0 bytes (NFR-10).
// Synthetic data only; the suite refuses root, so mode 000 always asserts.
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { HOST, NOW, tempDir } from "../helpers/book.js";
import {
  close,
  computeBook,
  inst,
  policyOf,
  pos,
  putPrices,
} from "../helpers/compute-book.js";
import {
  fullSnapshot,
  mkfifo,
  socketAt,
  testWrite,
} from "../helpers/doctor.js";

const GOLDEN = new URL(
  "../fixtures/cap129/scan-parity.golden.json",
  import.meta.url,
);

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

/** `n` consecutive dates ending at AS_OF, ascending. */
const datesBefore = (n: number): string[] =>
  Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(2026, 10, 27 - (n - 1 - i))).toISOString().slice(0, 10),
  );

const DATES = datesBefore(64);
/** The one ledgered prices file each case changes. */
const TARGET = `prices/${DATES[31] as string}.yaml`;

const COMMANDS: Record<string, string[]> = {
  doctor: ["doctor", "--json"],
  "policy show": ["policy", "show", "--json"],
  "prices set": [
    "prices",
    "set",
    "X",
    "1.00",
    "--date",
    "2026-11-28",
    "--currency",
    "EUR",
    "--json",
  ],
};

/** An outside directory for link targets and copies, removed after the test. */
const outside = (): string => tempDir();

const CASES: Record<string, (root: string) => Promise<void> | void> = {
  "other bytes": (root) => {
    writeFileSync(path.join(root, TARGET), "schema: 1\n");
  },
  "a link to a regular file outside the book": (root) => {
    const target = path.join(outside(), "target.yaml");
    writeFileSync(target, readFileSync(path.join(root, TARGET)));
    rmSync(path.join(root, TARGET));
    symlinkSync(target, path.join(root, TARGET));
  },
  "a dangling link": (root) => {
    rmSync(path.join(root, TARGET));
    symlinkSync(path.join(outside(), "absent.yaml"), path.join(root, TARGET));
  },
  "a FIFO": (root) => {
    rmSync(path.join(root, TARGET));
    mkfifo(path.join(root, TARGET));
  },
  "a socket": async (root) => {
    rmSync(path.join(root, TARGET));
    await socketAt(path.join(root, TARGET));
  },
  "a directory": (root) => {
    rmSync(path.join(root, TARGET));
    mkdirSync(path.join(root, TARGET));
  },
  "the file removed": (root) => {
    rmSync(path.join(root, TARGET));
  },
  "mode 000": (root) => {
    chmodSync(path.join(root, TARGET), 0o000);
  },
  "prices/ a link to a copy of it": (root) => {
    const copy = path.join(outside(), "prices");
    cpSync(path.join(root, "prices"), copy, { recursive: true });
    rmSync(path.join(root, "prices"), { recursive: true });
    symlinkSync(copy, path.join(root, "prices"));
  },
  "strategy.md edited (OWNER_EDIT)": (root) => {
    writeFileSync(path.join(root, "strategy.md"), "# edited outside\n");
  },
};

interface Outcome {
  code: number;
  stdout: string;
  stderr: string;
}

type Golden = Record<string, Record<string, Outcome>>;

/**
 * fullSnapshot (.git included). For the refused write, a directory's mtime is
 * left out: taking and releasing the lock (ADR-0004) touches .capdesk/, and
 * criterion 5 counts files, bytes, the ledger and HEAD.
 */
function bookState(root: string, write: boolean): Record<string, string> {
  const snap = fullSnapshot(root);
  if (!write) return snap;
  return Object.fromEntries(
    Object.entries(snap).map(([k, v]) => [
      k,
      v.startsWith("dir ") ? v.replace(/ mtime=\S+/, "") : v,
    ]),
  );
}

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
  // strategy.md ledgered, so an edit outside the core is OWNER_EDIT.
  testWrite(root, { "strategy.md": "# Strategy\n" });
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

const golden = JSON.parse(readFileSync(GOLDEN, "utf8")) as Golden;

describe("CAP-129 criteria 3 and 5: findings and exits byte-identical with the base", () => {
  it.each(Object.keys(CASES))(
    "%s: doctor, policy show and prices set match the base, and the book is unchanged",
    async (name) => {
      const root = path.join(tempDir(), "book");
      cpSync(base, root, { recursive: true });
      await (CASES[name] as (root: string) => Promise<void> | void)(root);
      const got: Record<string, Outcome> = {};
      for (const [command, argv] of Object.entries(COMMANDS)) {
        const write = command === "prices set";
        const before = bookState(root, write);
        const r = await run([...argv, "--book", root], io);
        expect(bookState(root, write)).toEqual(before);
        got[command] = { code: r.code, stdout: r.stdout, stderr: r.stderr };
      }
      expect(got).toEqual(golden[name]);
    },
    60_000,
  );

  it("the golden holds every case and no other", () => {
    expect(Object.keys(golden).sort()).toEqual(Object.keys(CASES).sort());
  });
});
