// CAP-011 T5: `capdesk instruments set` through run() with DEFAULT_COMMANDS
// (criteria 1, 2, 3, 4, 6, 8 first half, 9, 10, 13, 14, 19, 20 and 22; readonly
// and a missing approval). Every refusal carries the NFR-10 compare: file hashes,
// the ledger, git HEAD, the commit count and `git status`. Invisible characters
// are built in code (CAP-058). yaml's parseDocument is wrapped: it refuses any
// text over 1 MiB, so this light file never parses a large fixture.
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import {
  PARSE_WORK_MAX,
  parseBook,
  parseWork,
} from "../../src/core/model/yaml.js";
import {
  git,
  HOST,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import {
  full,
  gapFree,
  iid,
  listText,
  minimal,
  setHead,
} from "../helpers/instruments.js";
import { unapprovedEntries } from "../helpers/ledger-replay.js";
import { mostEntriesWithin } from "../helpers/policy.js";

const spy = vi.hoisted(() => ({ large: 0 }));

vi.mock("yaml", async (importOriginal) => {
  const real = await importOriginal<typeof import("yaml")>();
  return {
    ...real,
    parseDocument: (...a: Parameters<typeof real.parseDocument>) => {
      const [text] = a;
      if (typeof text === "string" && text.length > 1 << 20) {
        spy.large++;
        throw new Error(
          "instruments-set: parseDocument reached on a large text",
        );
      }
      return real.parseDocument(...a);
    },
  };
});

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}
interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

function workDir() {
  const cwd = tempDir();
  const io: Io = {
    now: new Date(NOW),
    env: {},
    cwd,
    host: HOST,
    pid: process.pid,
  };
  const put = (name: string, text: string | Uint8Array) => {
    writeFileSync(path.join(cwd, name), text);
    return name;
  };
  const runJson = async (argv: string[]) => {
    const r = await run([...argv, "--json"], io);
    return {
      code: r.code,
      stdout: r.stdout,
      stderr: r.stderr,
      body: JSON.parse(r.stdout) as Envelope,
    };
  };
  const runText = (argv: string[]) => run(argv, io);
  return { cwd, io, put, runJson, runText };
}

/** The NFR-10 compare: every file hash, HEAD, the commit count and git status. */
function state(root: string) {
  return { ...snapshot(root), status: git(root, "status", "--porcelain") };
}

const read = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");
const set = (file: string, root: string) => [
  "instruments",
  "set",
  file,
  "--approval",
  "approved",
  "--book",
  root,
];
const dry = (file: string, root: string) => [
  "instruments",
  "set",
  file,
  "--dry-run",
  "--book",
  root,
];

describe("instruments set: the apply", () => {
  it("criterion 1: a new instrument lands in sorted order, the others byte-identical, one ledger entry carrying the approval", async () => {
    const w = workDir();
    const root = makeBook();
    expect(
      (
        await w.runJson(
          set(w.put("a.yaml", listText([full("C"), full("A")])), root),
        )
      ).code,
    ).toBe(0);
    const before = read(root, "instruments.yaml");
    const count = readLedger(root).length;
    const r = await w.runJson(
      set(w.put("b.yaml", listText([full("B")])), root),
    );
    expect(r.code).toBe(0);
    expect(r.body.data.added).toEqual(["B"]);
    const after = read(root, "instruments.yaml");
    const [a, c] = before.split(/^(?=- )/m);
    const parts = after.split(/^(?=- )/m);
    expect([parts[0], parts[2]]).toEqual([a, c]);
    expect(parts[1]).toContain('"id": "B"');
    const entries = readLedger(root);
    expect(entries).toHaveLength(count + 1);
    expect(entries.at(-1)?.approval?.instruction).toBe("approved");
    expect(unapprovedEntries(readLedger(root))).toEqual([]);
    expect(git(root, "status", "--porcelain")).toBe("");
  });

  it("criteria 2 and 19: no sleeve gives one unknown with the six keys; renamed it is byte-identical; a sleeve clears it; reopened it has the new seq", async () => {
    const w = workDir();
    const root = makeBook();
    const r = await w.runJson(
      set(w.put("a.yaml", listText([gapFree("A", null)])), root),
    );
    expect(r.code).toBe(0);
    const s = readLedger(root).at(-1)?.seq;
    const parsed = parseBook(read(root, "unknowns.yaml"));
    expect(parsed.ok && parsed.value).toEqual([
      {
        id: expect.stringMatching(/^[0-9a-f]{16}$/) as string,
        subject: "instrument:A",
        field: "sleeve",
        reason: "not in the instrument entry",
        raised_in: "instruments set",
        first_seen: s,
      },
    ]);
    const [only] = (parsed.ok ? parsed.value : []) as Record<string, unknown>[];
    expect(Object.keys(only ?? {})).toEqual([
      "id",
      "subject",
      "field",
      "reason",
      "raised_in",
      "first_seen",
    ]);
    const first = read(root, "unknowns.yaml");
    await w.runJson(
      set(
        w.put("b.yaml", listText([{ ...gapFree("A", null), name: "x" }])),
        root,
      ),
    );
    expect(read(root, "unknowns.yaml")).toBe(first);
    await w.runJson(set(w.put("c.yaml", listText([gapFree("A")])), root));
    expect(read(root, "unknowns.yaml")).toBe("[]\n");
    await w.runJson(set(w.put("d.yaml", listText([gapFree("A", null)])), root));
    const t = readLedger(root).at(-1)?.seq;
    expect(read(root, "unknowns.yaml")).toBe(
      first.replace(`"first_seen": ${String(s)}`, `"first_seen": ${String(t)}`),
    );
  });

  it("criterion 3: no exposures.sector map gives one unknown for it, first_seen the new seq", async () => {
    const w = workDir();
    const root = makeBook();
    const e = {
      ...gapFree("A"),
      exposures: { country: { a: 1 }, currency: { a: 1 } },
    };
    expect(
      (await w.runJson(set(w.put("a.yaml", listText([e])), root))).code,
    ).toBe(0);
    const parsed = parseBook(read(root, "unknowns.yaml"));
    expect(parsed.ok && parsed.value).toEqual([
      expect.objectContaining({
        subject: "instrument:A",
        field: "exposures.sector",
        reason: "not in the instrument entry",
        raised_in: "instruments set",
        first_seen: readLedger(root).at(-1)?.seq,
      }) as unknown,
    ]);
  });

  it("criterion 9: U+202E, U+200B and U+0085 in the name, NO as symbol and country key, a U+200B key: read back exactly, none raw, NO quoted", async () => {
    const w = workDir();
    const root = makeBook();
    const [rlo, zwsp, nel] = [0x202e, 0x200b, 0x85].map((c) =>
      String.fromCodePoint(c),
    );
    const name = `a${rlo}b${zwsp}c${nel}d`;
    const key = `k${zwsp}`;
    const e = {
      ...gapFree("A"),
      name,
      symbol: "NO",
      exposures: {
        sector: { a: 1 },
        country: { NO: 0.5, [key]: 0.5 },
        currency: { a: 1 },
      },
    };
    const r = await w.runJson(set(w.put("a.yaml", listText([e])), root));
    expect(r.code).toBe(0);
    const text = read(root, "instruments.yaml");
    const parsed = parseBook(text);
    const back = (parsed.ok ? parsed.value : []) as Record<string, unknown>[];
    expect(back[0]?.name).toBe(name);
    expect(back[0]?.symbol).toBe("NO");
    expect(back[0]?.exposures).toEqual({
      sector: { a: 1 },
      country: { NO: 0.5, [key]: 0.5 },
      currency: { a: 1 },
    });
    for (const c of [rlo, zwsp, nel]) expect(text).not.toContain(c);
    expect(text).toContain('"symbol": "NO"\n');
    expect(text).toContain('      "NO": 0.5\n');
  });

  it("criterion 6: a file equal to the current entries exits 0 with NO_CHANGE and writes nothing", async () => {
    const w = workDir();
    const root = makeBook();
    const f = w.put("a.yaml", listText([full("A"), full("B")]));
    await w.runJson(set(f, root));
    const before = state(root);
    const r = await w.runJson(set(f, root));
    expect(r.code).toBe(0);
    expect(r.body.warnings.map((x) => x.code)).toEqual(["NO_CHANGE"]);
    expect(state(root)).toEqual(before);
  });

  it("text mode lists the ledger entry, the ids and the unknowns", async () => {
    const w = workDir();
    const root = makeBook();
    const r = await w.runText(
      set(w.put("a.yaml", listText([gapFree("A", null)])), root),
    );
    expect(r.code).toBe(0);
    expect(r.stdout).toBe(
      `ledger entry: ${String(readLedger(root).at(-1)?.seq)}\ninstrument added: A\nunknown added: instrument:A sleeve\n`,
    );
    const again = await w.runText(
      set(w.put("b.yaml", listText([gapFree("A")])), root),
    );
    expect(again.stdout).toMatch(
      /^ledger entry: \d+\ninstrument changed: A; fields: sleeve\nunknown cleared: [0-9a-f]{16}\n$/,
    );
  });
});

describe("instruments set: refusals (book unchanged)", () => {
  it("criterion 4: a sleeve not in the policy head exits 2 with SLEEVE_UNKNOWN", async () => {
    const w = workDir();
    const root = makeBook();
    setHead(root, ["growth", "income"]);
    const before = state(root);
    for (const argv of [set, dry]) {
      const r = await w.runJson(
        argv(w.put("a.yaml", listText([gapFree("A", "other")])), root),
      );
      expect(r.code).toBe(2);
      expect(r.body.errors.map((e) => [e.code, e.field])).toEqual([
        ["SLEEVE_UNKNOWN", "[0].sleeve"],
      ]);
    }
    expect(state(root)).toEqual(before);
  });

  it("readonly gives PROFILE_DENIED; an apply with no approval gives APPROVAL_REQUIRED", async () => {
    const w = workDir();
    const root = makeBook();
    const f = w.put("a.yaml", listText([minimal("A")]));
    const before = state(root);
    const ro = await w.runJson([...set(f, root), "--profile", "readonly"]);
    expect([ro.code, ro.body.errors.map((e) => e.code)]).toEqual([
      2,
      ["PROFILE_DENIED"],
    ]);
    const none = await w.runJson(["instruments", "set", f, "--book", root]);
    expect([none.code, none.body.errors.map((e) => e.code)]).toEqual([
      2,
      ["APPROVAL_REQUIRED"],
    ]);
    const dryApproval = await w.runJson([...dry(f, root), "--approval", "x"]);
    expect(dryApproval.body.errors.map((e) => e.code)).toEqual([
      "APPROVAL_NOT_APPLICABLE",
    ]);
    expect(state(root)).toEqual(before);
  });

  it("criterion 8: a file of 1048577 bytes is exactly one INPUT_FILE_TOO_LARGE naming the argument, no line or field", async () => {
    const w = workDir();
    const root = makeBook();
    const f = w.put("big.yaml", "#".repeat(1048576) + "\n");
    const before = state(root);
    const r = await w.runJson(dry(f, root));
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([
      {
        code: "INPUT_FILE_TOO_LARGE",
        message: "input file is larger than 1048576 bytes",
        file: f,
        hint: "the limit is 1048576 bytes (1 MiB); split the file, for example one import per account",
      },
    ]);
    expect(r.body.data).toEqual({ errors_total: 1 });
    expect(state(root)).toEqual(before);
  });

  it("criterion 10: 300 entries with type x give 200 errors, errors_total 300, byte-identical stdout twice, and the cut line after the last error", async () => {
    const w = workDir();
    const root = makeBook();
    const bad = (n: number) =>
      listText(
        Array.from({ length: n }, (_, i) => ({
          ...minimal(iid(i)),
          type: "x",
        })),
      );
    const f = w.put("bad.yaml", bad(300));
    const before = state(root);
    const first = await w.runJson(dry(f, root));
    expect(first.code).toBe(2);
    expect(first.body.errors).toHaveLength(200);
    expect(first.body.data).toEqual({ errors_total: 300 });
    expect((await w.runJson(dry(f, root))).stdout).toBe(first.stdout);
    const text = await w.runText(dry(f, root));
    const lines = text.stderr.split("\n");
    const last = lines.findLastIndex((l) =>
      l.startsWith("capdesk: VALUE_INVALID: "),
    );
    expect(lines[last + 1]).toBe("  hint: correct the value");
    expect(lines[last + 2]).toBe(
      "  shown: 200 of 300 errors; fix these and run the command again to see the rest.",
    );
    expect(state(root)).toEqual(before);
    const one = await w.runJson(dry(w.put("one.yaml", bad(1)), root));
    expect(one.body.data).toEqual({ errors_total: 1 });
    const pass = await w.runJson(
      dry(w.put("ok.yaml", listText([minimal("A")])), root),
    );
    expect(pass.code).toBe(0);
    expect(pass.body.data).not.toHaveProperty("errors_total");
  });

  it("criterion 14: an alias is exactly one YAML_MALFORMED at its line on the dry run and the apply, ZZMARK nowhere; the written-out copy passes", async () => {
    const w = workDir();
    const root = makeBook();
    const lines = [
      "- id: A",
      "  name: n",
      "  type: etf",
      "  currency: EUR",
      "  sleeve: &ZZMARK growth",
      "- id: B",
      "  name: n",
      "  type: etf",
      "  currency: EUR",
      "  sleeve: *ZZMARK",
      "",
    ];
    const f = w.put("alias.yaml", lines.join("\n"));
    const before = state(root);
    for (const argv of [dry(f, root), set(f, root)]) {
      const r = await w.runJson(argv);
      expect(r.code).toBe(2);
      expect(r.body.errors).toHaveLength(1);
      const e = r.body.errors[0] as Problem;
      expect([e.code, e.file, e.line, e.field]).toEqual([
        "YAML_MALFORMED",
        f,
        10,
        undefined,
      ]);
      expect(e.message).toContain("YAML aliases (*name) are not allowed");
      expect(r.body.data).toEqual({ errors_total: 1 });
      expect(r.stdout + r.stderr).not.toContain("ZZMARK");
    }
    expect(state(root)).toEqual(before);
    const copy = w.put(
      "copy.yaml",
      lines.join("\n").replace("*ZZMARK", "growth"),
    );
    expect((await w.runJson(dry(copy, root))).code).toBe(0);
  });

  it("criterion 22: each unknowns.yaml fault is exactly one error naming unknowns.yaml, with its code and message", async () => {
    const w = workDir();
    const f = w.put("a.yaml", listText([minimal("A")]));
    const make = (n: number) => `[${"[],".repeat(n)}]\n`;
    const count = (t: string) => parseWork(t, Number.MAX_SAFE_INTEGER);
    const p4 = make(mostEntriesWithin(make, count, PARSE_WORK_MAX) + 1);
    expect(count(p4)).toBeGreaterThan(PARSE_WORK_MAX);
    expect(Buffer.byteLength(p4)).toBeLessThanOrEqual(16777216);
    const entry = {
      id: "0000000000000001",
      subject: "s",
      field: "f",
      reason: "r",
      raised_in: "x",
      first_seen: 1,
    };
    const cases: [string, string, (p: string) => void][] = [
      ["FILE_MISSING", "the unknowns list is missing", (p) => rmSync(p)],
      [
        "FILE_MODIFIED",
        "the unknowns list is not a regular file",
        (p) => {
          rmSync(p);
          mkdirSync(p);
        },
      ],
      [
        "FILE_MODIFIED",
        "the unknowns list is larger than 16777216 bytes",
        (p) => {
          const b = Buffer.alloc(16777217, 0x20);
          b[16777216] = 0xff;
          writeFileSync(p, b);
        },
      ],
      [
        "FILE_MODIFIED",
        "the unknowns list cannot be read (EACCES)",
        (p) => chmodSync(p, 0o000),
      ],
      [
        "FILE_MODIFIED",
        "the unknowns list is not valid UTF-8",
        (p) => writeFileSync(p, Buffer.from([0x5b, 0xff, 0x5d, 0x0a])),
      ],
      [
        "FILE_MODIFIED",
        "the unknowns list needs more parse work than the limit allows",
        (p) => writeFileSync(p, p4),
      ],
      [
        "FILE_MODIFIED",
        "the unknowns list is not valid YAML",
        (p) => writeFileSync(p, "[\n"),
      ],
      ...[
        [{ ...entry, extra: 1 }],
        [{ ...entry, id: "0000000000000002" }, entry],
        [{ ...entry, reason: "" }],
        [{ ...entry, first_seen: 0 }],
      ].map((list): [string, string, (p: string) => void] => [
        "FILE_MODIFIED",
        "the unknowns list does not fit the unknowns schema",
        (p) => writeFileSync(p, listText(list)),
      ]),
    ];
    for (const [code, message, place] of cases) {
      const root = makeBook();
      const at = path.join(root, "unknowns.yaml");
      place(at);
      const readable = code !== "FILE_MODIFIED" || !message.includes("EACCES");
      const before = readable ? state(root) : undefined;
      const r = await w.runJson(dry(f, root));
      expect(r.code).toBe(2);
      expect(r.body.errors).toHaveLength(1);
      const e = r.body.errors[0] as Problem;
      expect([e.code, e.message, e.file, e.field, e.line]).toEqual([
        code,
        message,
        "unknowns.yaml",
        undefined,
        undefined,
      ]);
      if (before === undefined) chmodSync(at, 0o644);
      else expect(state(root)).toEqual(before);
      expect(readLedger(root)).toHaveLength(1);
      expect(readdirSync(path.join(root, "runs"))).toEqual([]);
    }
    expect(spy.large).toBe(0);
  }, 120_000);
});

describe("instruments set: the dry run", () => {
  it("criterion 13: a file whose merged master equals instruments.yaml gives exactly NO_CHANGE and an empty diff; nothing written, nothing under runs/", async () => {
    const w = workDir();
    const root = makeBook();
    const f = w.put("a.yaml", listText([full("A"), gapFree("B", null)]));
    await w.runJson(set(f, root));
    const before = state(root);
    const r = await w.runJson(dry(f, root));
    expect(r.code).toBe(0);
    expect(r.body.errors).toEqual([]);
    expect(r.body.warnings.map((x) => x.code)).toEqual(["NO_CHANGE"]);
    expect(r.body.data).toEqual({
      added: [],
      changed: [],
      unknowns_added: [],
      unknowns_cleared: [],
    });
    expect(state(root)).toEqual(before);
    expect(readdirSync(path.join(root, "runs"))).toEqual([]);
  });

  it("criterion 20: A gets a sleeve and B arrives with none: 1 unknown to add without first_seen, 1 id to clear, book unchanged", async () => {
    const w = workDir();
    const root = makeBook();
    await w.runJson(set(w.put("a.yaml", listText([gapFree("A", null)])), root));
    const cleared = (
      parseBook(read(root, "unknowns.yaml")) as { value: { id: string }[] }
    ).value[0]?.id;
    const before = state(root);
    const r = await w.runJson(
      dry(w.put("b.yaml", listText([gapFree("A"), gapFree("B", null)])), root),
    );
    expect(r.code).toBe(0);
    expect(r.body.data.unknowns_added).toEqual([
      {
        id: expect.stringMatching(/^[0-9a-f]{16}$/) as string,
        subject: "instrument:B",
        field: "sleeve",
        reason: "not in the instrument entry",
        raised_in: "instruments set",
      },
    ]);
    expect(r.body.data.unknowns_cleared).toEqual([cleared]);
    expect(state(root)).toEqual(before);
  });
});
