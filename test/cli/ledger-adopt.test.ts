// CAP-009 C3: `capdesk ledger adopt <path>...` (ADR-0011 gf-arch52 Q3, ADR-0026
// order, ADR-0012). Criteria 1, 2, 3, 6 to 9, 12 (adopt half), 18, 19 and 20,
// plus --run, readonly, all-or-nothing and NFR-14. In-process through run()
// with the default registry, except the FIFO case, which runs the built CLI in
// a child with a 10 s SIGKILL timer. Synthetic temp books only.
import { spawnSync } from "node:child_process";
import {
  closeSync,
  lstatSync,
  constants,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { doctor } from "../../src/core/book/doctor.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import {
  commitCount,
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
} from "../helpers/book.js";
import {
  bookA,
  brief,
  fullSnapshot,
  mkfifo,
  testWrite,
  type Problem,
} from "../helpers/doctor.js";
import { unapprovedEntries } from "../helpers/ledger-replay.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const LEDGER = ".capdesk/ledger.jsonl";
const CONFIG = ".capdesk/config.yaml";
const APPROVAL = "adopt the owner's edits";
const MARKER = "ZZMARKER-c09b-adopt";
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

const ROW = {
  deletion: [
    "a deletion cannot be adopted",
    "restore the file from git, then run the command again",
  ],
  storedVersion: [
    "a stored version cannot be adopted",
    "restore it from git, or remove it if it is new; a new version comes only from its capdesk command",
  ],
  coreFile: [
    "this file is maintained by the core and cannot be adopted",
    "restore it from git, or remove it if it is new and no capdesk process is running",
  ],
  record: [
    "a report or run record cannot be adopted",
    "restore it from git, or remove it if it is new; reports and run records come only from capdesk commands",
  ],
  other: [
    "this path cannot be adopted",
    "restore it from git, or move it out of the book",
  ],
  // CAP-086 declared integrity edit E-3: the interim covers mappings only.
  interim: [
    "adopting mapping files is not supported in this version",
    "restore it from git, or move it out of the book, then run the command again",
  ],
  policy: [
    "policy.yaml cannot be adopted",
    "restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set",
  ],
  notRegular: [
    "strategy.md is not a regular file that can be read",
    "restore it from git, or move it out of the book if it is new, then run the command again",
  ],
  tooLarge: [
    "strategy.md is larger than 1048576 bytes",
    "the limit is 1048576 bytes (1 MiB); shorten it, or restore it from git",
  ],
  encoding: [
    "strategy.md is not valid UTF-8",
    "save it as UTF-8, or restore it from git, then run the command again",
  ],
} as const;

const notAdoptable = (file: string, [message, hint]: readonly string[]) => ({
  code: "NOT_ADOPTABLE",
  message,
  file,
  hint,
});

interface Body {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

async function adopt(root: string, paths: string[], extra: string[] = []) {
  const r = await run(
    [
      "ledger",
      "adopt",
      ...paths,
      "--approval",
      APPROVAL,
      "--book",
      root,
      "--json",
      ...extra,
    ],
    io,
  );
  return { code: r.code, body: JSON.parse(r.stdout) as Body, raw: r };
}

/** Ledgers strategy.md through the writer, then edits it by hand: a pending OWNER_EDIT. */
function editStrategy(root: string, bytes: string | Buffer): void {
  testWrite(root, { "strategy.md": "# strategy\n" });
  writeFileSync(path.join(root, "strategy.md"), bytes);
}

function editConfig(root: string, dispatch: string): void {
  writeFileSync(
    path.join(root, CONFIG),
    stringifyBook({
      schema: 1,
      approval_mode: "chat",
      dispatch,
      git: { autocommit: true },
    }),
  );
}

const hexOf = (root: string, rel: string) =>
  bareSha256(readFileSync(path.join(root, rel)));

/** Exit 2, exactly `errors`, no warning, the book byte-identical. */
async function refuses(root: string, paths: string[], errors: unknown[]) {
  const before = snapshot(root);
  const got = await adopt(root, paths);
  expect(got.code).toBe(2);
  expect(got.body.ok).toBe(false);
  expect(got.body.errors).toEqual(errors);
  expect(got.body.warnings).toEqual([]);
  expect(got.body.data).toEqual({});
  expect(snapshot(root)).toEqual(before);
  return got;
}

const fifos: string[] = [];
afterEach(() => {
  // R3: release any reader left on a FIFO.
  for (const fifo of fifos.splice(0)) {
    try {
      closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK));
    } catch {
      // no reader left
    }
  }
});

describe("criteria 1 and 8: adopting an edited strategy.md", () => {
  it("exit 0; one entry with the new sha256, the approval and exactly one adopt item; run null; one commit; doctor clean", async () => {
    const root = makeBook();
    editStrategy(root, `# edited by hand ${MARKER}\n`);
    const n = ledger(root).length;
    const commits = commitCount(root);
    const hex = hexOf(root, "strategy.md");
    const got = await adopt(root, ["strategy.md"]);
    expect(got.code).toBe(0);
    expect(got.body.errors).toEqual([]);
    expect(got.body.data).toEqual({ seq: n + 1, adopted: ["strategy.md"] });
    const entries = ledger(root);
    expect(entries).toHaveLength(n + 1);
    expect(entries.at(-1)).toMatchObject({
      command: "ledger adopt",
      run: null,
      files: [{ op: "write", path: "strategy.md", sha256: hex }],
      approval: {
        instruction: APPROVAL,
        items: [{ kind: "adopt", id: `strategy.md@sha256:${hex}` }],
        mode: "chat",
      },
    });
    expect(commitCount(root)).toBe(commits + 1);
    expect(doctor(root).errors).toEqual([]);
    expect(got.raw.stdout + got.raw.stderr).not.toContain(MARKER);
  });

  it("criterion 8: the replay helper finds the adopt entry approved (G1)", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    expect((await adopt(root, ["strategy.md"])).code).toBe(0);
    const { readLedger } = await import("../../src/core/book/ledger.js");
    // Only the fixture's own unapproved strategy.md write is flagged, never the adopt.
    expect(unapprovedEntries(readLedger(root)).map((e) => e.command)).toEqual([
      "test write",
    ]);
  });

  it("text mode: one line naming the count and the entry, then the path", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    const n = ledger(root).length;
    const r = await run(
      [
        "ledger",
        "adopt",
        "strategy.md",
        "--approval",
        APPROVAL,
        "--book",
        root,
      ],
      io,
    );
    expect(r.code).toBe(0);
    expect(r.stdout).toBe(
      `adopted 1 path in ledger entry ${String(n + 1)}\n  path: strategy.md\n`,
    );
    expect(r.stderr).toBe("");
  });
});

describe("criterion 2: a stored version", () => {
  it("an edited positions/ file: exactly 1 NOT_ADOPTABLE, the stored-version row; the book byte-identical", async () => {
    const root = makeBook();
    const file = "positions/0001-0123456789abcdef.yaml";
    testWrite(root, { [file]: "schema: 1\n" });
    writeFileSync(path.join(root, file), "schema: 2\n");
    await refuses(root, [file], [notAdoptable(file, ROW.storedVersion)]);
  });
});

// CAP-086 declared integrity edit E-3 (CAP-009 criterion 3): the mapping path
// keeps the narrowed interim row; the prices path runs the CAP-086 class stages,
// and its `closes: []` content has no `fx`, so stage 4 gives VALUE_MISSING.
describe("criterion 3: the mappings interim and the prices class", () => {
  it("strategy.md plus untracked prices and mappings files: exactly 2 errors, mappings then prices; nothing adopted", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    writeFileSync(path.join(root, "prices/2026-11-27.yaml"), "closes: []\n");
    mkdirSync(path.join(root, "imports/mappings"), { recursive: true });
    writeFileSync(
      path.join(root, "imports/mappings/broker-a.yaml"),
      "entries: []\n",
    );
    const got = await refuses(
      root,
      [
        "strategy.md",
        "prices/2026-11-27.yaml",
        "imports/mappings/broker-a.yaml",
      ],
      [
        notAdoptable("imports/mappings/broker-a.yaml", ROW.interim),
        {
          code: "VALUE_MISSING",
          message: "a required value is missing or empty",
          file: "prices/2026-11-27.yaml",
          field: "fx",
          hint: "correct the file, or restore it from git and add prices with capdesk prices set; then run the command again",
        },
      ],
    );
    expect(got.body.errors[0]).not.toHaveProperty("line");
    expect(got.body.errors[0]).not.toHaveProperty("field");
    expect(got.body.errors[1]).not.toHaveProperty("line");
  });
});

describe("criterion 6: adopting the config", () => {
  it("dispatch auto -> role-load: exit 0, one entry with the hash of the bytes read; doctor clean", async () => {
    const root = makeBook();
    editConfig(root, "role-load");
    const n = ledger(root).length;
    const hex = hexOf(root, CONFIG);
    const got = await adopt(root, [CONFIG]);
    expect(got.code).toBe(0);
    expect(ledger(root)).toHaveLength(n + 1);
    expect(ledger(root).at(-1)).toMatchObject({
      files: [{ op: "write", path: CONFIG, sha256: hex }],
      approval: { items: [{ kind: "adopt", id: `${CONFIG}@sha256:${hex}` }] },
    });
    expect(doctor(root).errors).toEqual([]);
  });

  it("dispatch always: exactly 1 DISPATCH_SETTING_INVALID; the book byte-identical", async () => {
    const root = makeBook();
    editConfig(root, "always");
    const before = snapshot(root);
    const got = await adopt(root, [CONFIG]);
    expect(got.code).toBe(2);
    expect(brief(got.body.errors)).toEqual([
      `DISPATCH_SETTING_INVALID ${CONFIG}`,
    ]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 7: a path with no pending finding", () => {
  it("strategy.md edited, config clean: exactly 1 NOTHING_TO_ADOPT for the config; nothing adopted", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    await refuses(
      root,
      ["strategy.md", CONFIG],
      [
        {
          code: "NOTHING_TO_ADOPT",
          message: "there is no pending change at this path to adopt",
          file: CONFIG,
          hint: "run capdesk doctor to list the pending changes",
        },
      ],
    );
  });
});

describe("criterion 9: adopt while the config is invalid", () => {
  it("is refused with the config fault; once corrected, both are adopted in one entry with 2 items", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    editConfig(root, "always");
    const before = snapshot(root);
    const first = await adopt(root, ["strategy.md"]);
    expect(first.code).toBe(2);
    expect(brief(first.body.errors)).toEqual([
      `DISPATCH_SETTING_INVALID ${CONFIG}`,
    ]);
    expect(snapshot(root)).toEqual(before);
    expect(brief(doctor(root).errors)).toEqual(
      expect.arrayContaining([
        "OWNER_EDIT strategy.md",
        `FILE_MODIFIED ${CONFIG}`,
      ]),
    );
    editConfig(root, "role-load");
    const n = ledger(root).length;
    const second = await adopt(root, ["strategy.md", CONFIG]);
    expect(second.code).toBe(0);
    expect(ledger(root)).toHaveLength(n + 1);
    const entry = ledger(root).at(-1) as {
      files: { path: string }[];
      approval: { items: unknown[] };
    };
    expect(entry.files.map((f) => f.path)).toEqual([CONFIG, "strategy.md"]);
    expect(entry.approval.items).toEqual([
      { kind: "adopt", id: `${CONFIG}@sha256:${hexOf(root, CONFIG)}` },
      {
        kind: "adopt",
        id: `strategy.md@sha256:${hexOf(root, "strategy.md")}`,
      },
    ]);
    expect(doctor(root).errors).toEqual([]);
  });
});

describe("criterion 12 (adopt half): the leftover guard", () => {
  it("a regular .capdesk/lock.break: exactly 1 NOT_ADOPTABLE, the core-file row; the book byte-identical", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, ".capdesk/lock.break"), "");
    await refuses(
      root,
      [".capdesk/lock.break"],
      [notAdoptable(".capdesk/lock.break", ROW.coreFile)],
    );
  });
});

describe("criterion 18: the path check is one check", () => {
  function book18(): string {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    writeFileSync(path.join(root, "export.csv"), "a,b\n");
    writeFileSync(path.join(root, "prices/u000.yaml"), "x: 1\n");
    mkdirSync(path.join(root, "reports"), { recursive: true });
    writeFileSync(path.join(root, "reports/r.md"), "# r\n");
    unlinkSync(path.join(root, "unknowns.yaml"));
    return root;
  }
  const ARGV = [
    "strategy.md",
    LEDGER,
    "unknowns.yaml",
    "reports/r.md",
    "export.csv",
    "prices/u000.yaml",
    "export.csv",
  ];

  it("exactly 5 errors in path order, export.csv once, each with its row; nothing adopted", async () => {
    const root = book18();
    const got = await refuses(root, ARGV, [
      {
        code: "NOTHING_TO_ADOPT",
        message: "there is no pending change at this path to adopt",
        file: LEDGER,
        hint: "run capdesk doctor to list the pending changes",
      },
      notAdoptable("export.csv", ROW.other),
      notAdoptable("prices/u000.yaml", ROW.other),
      notAdoptable("reports/r.md", ROW.record),
      notAdoptable("unknowns.yaml", ROW.deletion),
    ]);
    for (const e of got.body.errors) {
      expect(e).not.toHaveProperty("line");
      expect(e).not.toHaveProperty("field");
      expect(`${e.message} ${e.hint ?? ""}`).not.toContain(e.file ?? "?");
    }
  });

  it("criterion 20: the same book with no approval: exactly 1 APPROVAL_REQUIRED and no path error", async () => {
    const root = book18();
    const before = snapshot(root);
    const r = await run(
      ["ledger", "adopt", ...ARGV, "--book", root, "--json"],
      io,
    );
    expect(r.code).toBe(2);
    const body = JSON.parse(r.stdout) as Body;
    expect(body.errors.map((e) => e.code)).toEqual(["APPROVAL_REQUIRED"]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("criterion 19: strategy.md rows", () => {
  it("(a) 1048577 ASCII bytes: exactly 1 NOT_ADOPTABLE, the too-large row", async () => {
    const root = makeBook();
    editStrategy(root, `${MARKER}${"a".repeat(1048577 - MARKER.length)}`);
    const got = await refuses(
      root,
      ["strategy.md"],
      [notAdoptable("strategy.md", ROW.tooLarge)],
    );
    expect(got.raw.stdout + got.raw.stderr).not.toContain(MARKER);
  });

  it.each([
    ["(b) exactly 1048576 ASCII bytes", Buffer.alloc(1048576, 0x61)],
    [
      "(d) UTF-8 text starting with a BOM",
      Buffer.concat([
        Buffer.from([0xef, 0xbb, 0xbf]),
        Buffer.from("# strategy\n"),
      ]),
    ],
  ])(
    "%s: exit 0, the adopt item names the disk bytes, doctor clean",
    async (_, bytes) => {
      const root = makeBook();
      editStrategy(root, bytes);
      const got = await adopt(root, ["strategy.md"]);
      expect(got.code).toBe(0);
      expect(
        (ledger(root).at(-1) as { approval: { items: unknown[] } }).approval
          .items,
      ).toEqual([
        { kind: "adopt", id: `strategy.md@sha256:${bareSha256(bytes)}` },
      ]);
      expect(doctor(root).errors).toEqual([]);
    },
  );

  it("(c) valid text holding the byte FF: exactly 1 NOT_ADOPTABLE, the encoding row; no marker", async () => {
    const root = makeBook();
    editStrategy(
      root,
      Buffer.concat([Buffer.from(`# ${MARKER} `), Buffer.from([0xff, 0x0a])]),
    );
    for (const json of [true, false]) {
      const before = snapshot(root);
      const r = await run(
        [
          "ledger",
          "adopt",
          "strategy.md",
          "--approval",
          APPROVAL,
          "--book",
          root,
          ...(json ? ["--json"] : []),
        ],
        io,
      );
      expect(r.code).toBe(2);
      expect(r.stdout + r.stderr).not.toContain(MARKER);
      if (json) {
        expect((JSON.parse(r.stdout) as Body).errors).toEqual([
          notAdoptable("strategy.md", ROW.encoding),
        ]);
      } else {
        expect(r.stderr).toBe(
          `capdesk: NOT_ADOPTABLE: ${ROW.encoding[0]} (file: strategy.md)\n  hint: ${ROW.encoding[1]}\n`,
        );
      }
      expect(snapshot(root)).toEqual(before);
    }
  });

  it("(e) a FIFO no process writes to: within 10 s, the not-regular row, the FIFO kept", () => {
    const root = makeBook();
    editStrategy(root, "# x\n");
    const fifo = path.join(root, "strategy.md");
    unlinkSync(fifo);
    mkfifo(fifo);
    fifos.push(fifo);
    // fullSnapshot never opens the FIFO; the .capdesk mtime moves with the lock.
    const bytesOf = () => {
      const { ".capdesk": _dir, ...rest } = fullSnapshot(root);
      void _dir;
      return rest;
    };
    const before = bytesOf();
    const head = git(root, "rev-parse", "HEAD");
    const started = Date.now();
    const r = spawnSync(
      process.execPath,
      [
        bin,
        "ledger",
        "adopt",
        "strategy.md",
        "--approval",
        APPROVAL,
        "--book",
        root,
        "--json",
      ],
      { encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" },
    );
    expect(r.error).toBeUndefined();
    expect(r.signal).toBeNull();
    expect(Date.now() - started).toBeLessThan(10_000);
    expect(r.status).toBe(2);
    const body = JSON.parse(r.stdout) as Body;
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]?.code).toBe("NOT_ADOPTABLE");
    expect(body.errors[0]?.file).toBe("strategy.md");
    expect(body.errors[0]?.message.startsWith(ROW.notRegular[0])).toBe(true);
    expect(bytesOf()).toEqual(before);
    expect(git(root, "rev-parse", "HEAD")).toBe(head);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
    expect(lstatSync(fifo).isFIFO()).toBe(true);
  }, 30_000);
});

describe("criterion 20: usage and the CHAIN_BROKEN refusal", () => {
  it("no path: exactly 1 ARGUMENT_MISSING", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const r = await run(
      ["ledger", "adopt", "--approval", APPROVAL, "--book", root, "--json"],
      io,
    );
    expect(r.code).toBe(2);
    expect((JSON.parse(r.stdout) as Body).errors.map((e) => e.code)).toEqual([
      "ARGUMENT_MISSING",
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("book A with line 3 removed and strategy.md edited: exactly CHAIN_BROKEN line 3, no OUT_OF_BAND_PENDING", async () => {
    const root = bookA();
    editStrategy(root, "# edited\n");
    const file = path.join(root, LEDGER);
    const lines = readFileSync(file, "utf8").split("\n");
    writeFileSync(file, `${lines.slice(0, 2).join("\n")}\n`);
    const before = snapshot(root);
    const got = await adopt(root, ["strategy.md"]);
    expect(got.code).toBe(2);
    expect(brief(got.body.errors)).toEqual([`CHAIN_BROKEN ${LEDGER}:3`]);
    expect(got.body.warnings).toEqual([]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("flags, profile and all-or-nothing", () => {
  it("--run x gives FLAG_UNKNOWN", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    const before = snapshot(root);
    const got = await adopt(root, ["strategy.md"], ["--run", "x"]);
    expect(got.code).toBe(2);
    expect(got.body.errors.map((e) => e.code)).toEqual(["FLAG_UNKNOWN"]);
    expect(snapshot(root)).toEqual(before);
  });

  it("--profile readonly gives PROFILE_DENIED", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    const before = snapshot(root);
    const got = await adopt(root, ["strategy.md"], ["--profile", "readonly"]);
    expect(got.code).toBe(2);
    expect(got.body.errors.map((e) => e.code)).toEqual(["PROFILE_DENIED"]);
    expect(snapshot(root)).toEqual(before);
  });

  it("one adoptable path and one refused path: only the refused error, nothing adopted", async () => {
    const root = makeBook();
    editStrategy(root, "# edited\n");
    writeFileSync(path.join(root, "policy.yaml"), "edited: 1\n");
    await refuses(
      root,
      ["strategy.md", "policy.yaml"],
      [notAdoptable("policy.yaml", ROW.policy)],
    );
  });
});
