// CAP-097 (ADR-0011 gf-arch58 "Remedy hints", gf-arch64 proposal A): the path
// check takes an untracked strategy.md through rule 6, the one class-shape
// definition, the hint choice by path, the 12 rows, the fixed hints that name
// `capdesk ledger adopt` (read from source) and NFR-14. node:fs is wrapped so
// every open is recorded: a FIFO or symlink strategy.md is never opened.
// Fixtures are synthetic temp dirs.
import {
  chmodSync,
  existsSync,
  lstatSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({ opened: [] as string[] }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    openSync: ((p: string, flags: number, mode?: number) => {
      rec.opened.push(String(p));
      return real.openSync(p, flags, mode);
    }) as RealFs["openSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { ADOPT_ROWS, adoptClass, checkAdoptPaths } =
  await import("../../../src/core/book/adopt.js");
const { untrackedHint, modifiedHint } =
  await import("../../../src/core/book/scan.js");
const { bareSha256 } = await import("../../../src/core/book/ledger.js");
const { tempDir } = await import("../../helpers/book.js");
const { mkfifo } = await import("../../helpers/doctor.js");
const { OWNER_EDIT_HINT, R_NOTREGULAR, R_POLICY, T1, T2, T3, T4, T5, T6, T7 } =
  await import("../../helpers/cap097.js");
type Finding = import("../../../src/core/book/scan.js").Finding;

const MARKER = "ZZMARKER-cap097-unit";
const CONFIG_BYTES = new TextEncoder().encode("schema: 1\n");
const UNTRACKED_STRATEGY: Finding[] = [
  {
    code: "FILE_UNTRACKED",
    message: "the entry is not in the ledger",
    file: "strategy.md",
    hint: "h",
    blocking: true,
  },
];

beforeEach(() => {
  rec.opened = [];
});

/** checkAdoptPaths on strategy.md with a FILE_UNTRACKED finding, in `root`. */
function check(root: string) {
  return checkAdoptPaths(
    root,
    ["strategy.md"],
    UNTRACKED_STRATEGY,
    CONFIG_BYTES,
  );
}

/** A temp root holding strategy.md with `bytes`. */
function rootWith(bytes: Uint8Array | string): string {
  const root = tempDir();
  writeFileSync(path.join(root, "strategy.md"), bytes);
  return root;
}

function expectAccepted(root: string, bytes: Uint8Array) {
  const r = check(root);
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect([...r.changes.keys()]).toEqual(["strategy.md"]);
  expect(Buffer.from(r.changes.get("strategy.md") ?? [])).toEqual(
    Buffer.from(bytes),
  );
  expect(r.items).toEqual([
    { kind: "adopt", id: `strategy.md@sha256:${bareSha256(bytes)}` },
  ]);
}

function expectRefused(root: string, row: { message: string; hint: string }) {
  const r = check(root);
  expect(r.ok ? [] : r.errors).toEqual([
    { code: "NOT_ADOPTABLE", file: "strategy.md", ...row },
  ]);
  return r;
}

describe("rule 5 passes an untracked strategy.md to rule 6 (proposal A)", () => {
  it("a regular UTF-8 strategy.md is accepted: its bytes and one adopt item", () => {
    const bytes = Buffer.from(`# strategy ${MARKER}\n`);
    expectAccepted(rootWith(bytes), bytes);
  });

  it("exactly 1048576 bytes, and a file that starts with a BOM, are accepted", () => {
    const big = Buffer.alloc(1048576, 0x61);
    expectAccepted(rootWith(big), big);
    const bom = Buffer.concat([
      Buffer.from([0xef, 0xbb, 0xbf]),
      Buffer.from("# strategy\n"),
    ]);
    expectAccepted(rootWith(bom), bom);
  });

  it("1048577 bytes: the too-large row", () => {
    expectRefused(rootWith(Buffer.alloc(1048577, 0x61)), ADOPT_ROWS.tooLarge);
  });

  it("a lone 0xFF holding a marker: the encoding row, and the marker in no error field", () => {
    const r = expectRefused(
      rootWith(
        Buffer.concat([Buffer.from(`# ${MARKER} `), Buffer.from([0xff])]),
      ),
      ADOPT_ROWS.encoding,
    );
    expect(JSON.stringify(r)).not.toContain(MARKER);
  });

  it("a FIFO: the not-regular row with no errno, never opened, and kept", () => {
    const root = tempDir();
    const fifo = path.join(root, "strategy.md");
    mkfifo(fifo);
    expectRefused(root, ADOPT_ROWS.notRegular);
    expect(rec.opened).not.toContain(fifo);
    expect(lstatSync(fifo).isFIFO()).toBe(true);
  });

  it("a symlink to an outside regular file: the not-regular row, and neither the link nor the target opened", () => {
    const root = tempDir();
    const target = path.join(tempDir(), "outside.md");
    writeFileSync(target, `# ${MARKER}\n`);
    const link = path.join(root, "strategy.md");
    symlinkSync(target, link);
    expectRefused(root, ADOPT_ROWS.notRegular);
    expect(rec.opened).not.toContain(link);
    expect(rec.opened).not.toContain(target);
  });

  it("a mode-000 regular strategy.md (non-root run): the not-regular message with (EACCES), the not-regular hint", () => {
    const root = rootWith("# strategy\n");
    const file = path.join(root, "strategy.md");
    chmodSync(file, 0o000);
    try {
      expectRefused(root, {
        message: `${ADOPT_ROWS.notRegular.message} (EACCES)`,
        hint: ADOPT_ROWS.notRegular.hint,
      });
    } finally {
      chmodSync(file, 0o644);
    }
  });

  it("an untracked strategy.md absent from the root: rule 6's not-regular row, with no errno", () => {
    const root = tempDir();
    expect(existsSync(path.join(root, "strategy.md"))).toBe(false);
    expectRefused(root, ADOPT_ROWS.notRegular);
  });

  it("FILE_MODIFIED still stops at rule 5 with the not-regular row, without a read", () => {
    const root = rootWith("# strategy\n");
    const r = checkAdoptPaths(
      root,
      ["strategy.md"],
      [{ ...UNTRACKED_STRATEGY[0]!, code: "FILE_MODIFIED" }],
      CONFIG_BYTES,
    );
    expect(r.ok ? [] : r.errors).toEqual([
      { code: "NOT_ADOPTABLE", file: "strategy.md", ...ADOPT_ROWS.notRegular },
    ]);
    expect(rec.opened).toEqual([]);
  });

  it("an untracked .capdesk/config.yaml still gives the core-file row", () => {
    const r = checkAdoptPaths(
      tempDir(),
      [".capdesk/config.yaml"],
      [{ ...UNTRACKED_STRATEGY[0]!, file: ".capdesk/config.yaml" }],
      CONFIG_BYTES,
    );
    expect(r.ok ? [] : r.errors).toEqual([
      {
        code: "NOT_ADOPTABLE",
        file: ".capdesk/config.yaml",
        ...ADOPT_ROWS.coreFile,
      },
    ]);
  });
});

describe("the one class shape (criterion 7)", () => {
  it.each([
    ["strategy.md", "strategy"],
    [".capdesk/config.yaml", "config"],
    ["prices/2026-01-02.yaml", "prices"],
    ["prices/2026-02-30.yaml", "prices"],
    ["prices/2026-1-01.yaml", undefined],
    ["prices/x/2026-01-02.yaml", undefined],
    ["imports/mappings/a.yaml", "mappings"],
    ["imports/mappings/a/b.yaml", undefined],
    ["imports/x.csv", undefined],
    ["policy.yaml", undefined],
    ["./strategy.md", undefined],
  ])("adoptClass(%s) is %s", (file, cls) => {
    expect(adoptClass(file)).toBe(cls);
  });

  it("each class pattern is written once in src/core", () => {
    const src = readFileSync(
      path.resolve(import.meta.dirname, "../../../src/core/book/adopt.ts"),
      "utf8",
    );
    const scan = readFileSync(
      path.resolve(import.meta.dirname, "../../../src/core/book/scan.ts"),
      "utf8",
    );
    for (const pattern of ["^prices\\/", "^imports\\/mappings\\/"]) {
      expect(src.split(pattern)).toHaveLength(2);
      expect(scan).not.toContain(pattern);
    }
  });
});

describe("the hint choice by path (criterion 7)", () => {
  it.each([
    ["strategy.md", T2],
    ["policy/x.yaml", T1],
    ["positions/x.yaml", T1],
    ["imports/x.csv", T1],
    ["reports/x.md", T1],
    ["runs/x.json", T1],
    [".capdesk/x.txt", T1],
    // CAP-086 declared integrity edit E-5: the prices class is adoptable (T2).
    ["prices/2026-01-02.yaml", T2],
    ["imports/mappings/a.yaml", T1],
    ["policy.yaml", T1],
    [".capdesk/config.yaml", T1],
    [
      ".capdesk/lock",
      ".capdesk/lock is not a regular file: if no capdesk process is running, remove it",
    ],
    [
      ".capdesk/lock.break",
      "if no capdesk process is running, remove .capdesk/lock.break and run the command again",
    ],
    [
      "export.csv",
      "the core never reads this path: move it out of the book, or leave it",
    ],
  ])("untrackedHint(%s)", (file, hint) => {
    expect(untrackedHint(file)).toBe(hint);
  });

  it.each([
    [".capdesk/config.yaml", T3],
    ["instruments.yaml", T4],
    ["unknowns.yaml", T4],
    // CAP-086 declared integrity edit E-5: the prices class takes the config hint.
    ["prices/2026-01-02.yaml", T3],
    ["imports/mappings/a.yaml", T4],
    [".capdesk/state.yaml", T4],
    ["positions/0001-0123456789abcdef.yaml", T4],
    ["strategy.md", T7],
  ])("modifiedHint(%s)", (file, hint) => {
    expect(modifiedHint(file)).toBe(hint);
  });
});

describe("ADOPT_ROWS (criterion 6)", () => {
  it("12 rows, the keys of main 9990a2e in order; the policy row holds R-policy", () => {
    expect(Object.keys(ADOPT_ROWS)).toEqual([
      "deletion",
      "storedVersion",
      "import",
      "policy",
      "master",
      "coreFile",
      "record",
      "other",
      "interim",
      "notRegular",
      "tooLarge",
      "encoding",
    ]);
    expect(ADOPT_ROWS.policy).toEqual({
      message: "policy.yaml cannot be adopted",
      hint: R_POLICY,
    });
  });

  it("the not-regular row holds R-notregular; its message is unchanged", () => {
    expect(ADOPT_ROWS.notRegular).toEqual({
      message: "strategy.md is not a regular file that can be read",
      hint: R_NOTREGULAR,
    });
  });
});

/** Every double-quoted string literal in a src file. */
function literals(rel: string): string[] {
  const src = readFileSync(
    path.resolve(import.meta.dirname, "../../..", rel),
    "utf8",
  );
  return [...src.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1] ?? "");
}

describe("criterion 8: the fixed hints that offer capdesk ledger adopt", () => {
  it("exactly 4 literals in scan.ts and writer.ts contain it: T2, T3, the OWNER_EDIT hint and T6", () => {
    const offering = [
      ...literals("src/core/book/scan.ts"),
      ...literals("src/core/book/writer.ts"),
    ].filter((s) => s.includes("capdesk ledger adopt"));
    expect(offering.sort()).toEqual([OWNER_EDIT_HINT, T2, T3, T6].sort());
  });

  it("T1, T4 and T5 name ledger adopt only to say it cannot record the finding", () => {
    for (const hint of [T1, T4, T5]) {
      expect(hint).toContain("ledger adopt cannot record");
      expect(hint).not.toContain("capdesk ledger adopt");
    }
  });
});

describe("criterion 10: NFR-14, fixed ASCII with no path text", () => {
  it.each([
    ["T1", T1],
    ["T2", T2],
    ["T3", T3],
    ["T4", T4],
    ["T5", T5],
    ["T6", T6],
    ["T7", T7],
    ["R-policy", R_POLICY],
    ["R-notregular", R_NOTREGULAR],
  ])("%s", (_, text) => {
    expect(text).toMatch(/^[\x20-\x7e]+$/);
    for (const part of ["/", ".md", ".yaml", ".capdesk"]) {
      expect(text).not.toContain(part);
    }
  });
});
