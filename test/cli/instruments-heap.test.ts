// CAP-011 T7, the heavy file (ADR-0001 "Heavy-child test harness", gf-arch72):
// `instruments set` at the real bounds, each run in a child process from dist
// under `node --max-old-space-size=1536`, one at a time, with a 120 s SIGKILL
// safety timer. Criteria 15 (VERSION_TOO_LARGE check 1 and exactly 16777216
// bytes), 16 (check 2, over both limits, the largest master within the budget),
// 18 (NFR-15 instruments evidence of record: the largest master and the largest
// unknowns list the writer accepts, parsed together) and 23 (check 3). Every
// fixture is built at test time through the core writer (stringifyBook, written
// 1024 entries at a time as the writer writes) and never committed; every length
// and count is measured with the exported functions and asserted before the run.
// The child's exit is asserted; maxRSS and wall time are recorded, never asserted.
// A heap abort is an NFR-15 finding for the Architect, never a test edit.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { storedUnknown, syncUnknowns } from "../../src/core/book/unknowns.js";
import {
  PARSE_WORK_MAX,
  parseWork,
  stringifyBook,
} from "../../src/core/model/yaml.js";
import {
  git,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import { mostEntriesWithin } from "../helpers/policy.js";

const MAIN = fileURLToPath(new URL("../../dist/cli/main.js", import.meta.url));
const LIMIT = 16777216;
const INPUT_MAX = 1048576;
/** The child's SIGKILL timer: a safety net, not a speed claim (gf-arch72 rule 4). */
const KILL_MS = 120_000;
/** A test's timeout: its children's timers plus 60 s, plus the parent's fixture work. */
const timeout = (children: number) => children * KILL_MS + 60_000 + 120_000;

const BYTES_MSG =
  "the new instrument master would be larger than 16777216 bytes";
const WORK_MSG =
  "the new instrument master would need more parse work than the read limit allows";
const MASTER_HINT =
  "the instrument master holds every instrument; the limit is 16777216 bytes (16 MiB)";
const UNKNOWNS_MSG =
  "the new unknowns list would be larger than 16777216 bytes";
const UNKNOWNS_HINT =
  "each instrument with no sleeve or no exposure map adds unknowns; give those fields, or set fewer such instruments; the limit is 16777216 bytes (16 MiB)";

const count = (text: string) => parseWork(text, Number.MAX_SAFE_INTEGER);
const bytes = (text: string) => Buffer.byteLength(text);

/** Fixed-width ids under a prefix, so entries of one shape add the same bytes. */
const id = (prefix: string, i: number) =>
  `${prefix}${i.toString(36).toUpperCase().padStart(5, "0")}`;

type Entry = Record<string, unknown>;
/** The stored forms, keys in ADR-0006 order. */
const minimal = (i: string, name = "n"): Entry => ({
  id: i,
  name,
  type: "etf",
  currency: "EUR",
});
const withSleeve = (i: string, name: string): Entry => ({
  ...minimal(i, name),
  sleeve: "growth",
});
const gapFree = (i: string, name = "n"): Entry => ({
  ...withSleeve(i, name),
  exposures: { sector: { a: 1 }, country: { a: 1 }, currency: { a: 1 } },
});

/** stringifyBook of the whole list, written 1024 entries at a time (the writer's form). */
function bookList<T>(items: readonly T[], map: (t: T) => unknown): string {
  if (items.length === 0) return stringifyBook([]);
  const parts: string[] = [];
  for (let i = 0; i < items.length; i += 1024) {
    parts.push(stringifyBook(items.slice(i, i + 1024).map(map)));
  }
  return parts.join("");
}

const master = (entries: readonly Entry[]) => bookList(entries, (e) => e);

/** unknowns.yaml for `entries` as the writer builds it, first_seen 2. */
const unknownsOf = (entries: readonly Entry[]) =>
  bookList(
    syncUnknowns([], entries as { id: string }[], 2).unknowns,
    storedUnknown,
  );

/** A book holding these files, recorded in the ledger so the write scan passes. */
function bookWith(files: { master: string; unknowns: string }): string {
  const root = makeBook();
  writeFileSync(path.join(root, "instruments.yaml"), files.master);
  writeFileSync(path.join(root, "unknowns.yaml"), files.unknowns);
  recordHandEdit(root, "instruments.yaml", "unknowns.yaml");
  return root;
}

/** The NFR-10 compare: every file hash, HEAD, the commit count and git status. */
const state = (root: string) => ({
  ...snapshot(root),
  status: git(root, "status", "--porcelain"),
});

interface Ran {
  code: number;
  ms: number;
  maxRSS: number;
  out?: string;
}

/** Runs run(argv) from dist in a child under the 1536 MiB heap limit, SIGKILL at KILL_MS. */
function child(argv: string[], cwd: string) {
  const script = `
    const { run } = await import(${JSON.stringify(MAIN)});
    const t0 = Date.now();
    const r = await run(${JSON.stringify(argv)}, { now: new Date(${JSON.stringify(NOW)}), env: {}, cwd: ${JSON.stringify(cwd)}, host: "h", pid: process.pid });
    const ms = Date.now() - t0;
    process.stdout.write(JSON.stringify({ code: r.code, ms, maxRSS: process.resourceUsage().maxRSS, ...(r.code === 0 ? {} : { out: r.stdout + r.stderr }) }));
  `;
  const t0 = Date.now();
  const out = spawnSync(
    process.execPath,
    ["--max-old-space-size=1536", "--input-type=module", "-e", script],
    {
      encoding: "utf8",
      maxBuffer: 1 << 24,
      timeout: KILL_MS,
      killSignal: "SIGKILL",
    },
  );
  return {
    status: out.status,
    signal: out.signal,
    stdout: out.stdout,
    wallMs: Date.now() - t0,
  };
}

/** Records the run (never asserted) and returns what the child reported, or undefined. */
function record(
  label: string,
  r: ReturnType<typeof child>,
  annotate: (m: string) => unknown,
): Ran | undefined {
  const got = r.status === 0 ? (JSON.parse(r.stdout) as Ran) : undefined;
  const line =
    got === undefined
      ? `${label}: no result: child exit ${String(r.status)}, signal ${String(r.signal)}, ${r.wallMs} ms`
      : `${label}: exit ${got.code}, ${got.ms} ms in run, ${r.wallMs} ms wall, maxRSS ${Math.round(got.maxRSS / 1024)} MiB`;
  console.log(`CAP-011 ${line}`);
  void annotate(line);
  return got;
}

/** The one refusal of a write check, from the child's --json stdout. */
function refusal(got: Ran | undefined) {
  const body = JSON.parse((got?.out ?? "").split("\n")[0] ?? "{}") as {
    data: unknown;
    errors: unknown;
  };
  return { code: got?.code, data: body.data, errors: body.errors };
}

const dryRun = (file: string, root: string) => [
  "instruments",
  "set",
  file,
  "--dry-run",
  "--book",
  root,
  "--json",
];
const apply = (file: string, root: string) => [
  "instruments",
  "set",
  file,
  "--approval",
  "x",
  "--book",
  root,
  "--json",
];

describe("criterion 15: VERSION_TOO_LARGE check 1, and exactly 16777216 bytes", () => {
  it(
    "a merged master over 16777216 bytes refuses on the dry run and the apply, book byte-identical; exactly 16777216 bytes passes",
    ({ annotate }) => {
      // Long-string entries with no exposure maps: bytes bind long before the count.
      const NAME = 8000;
      const one = bytes(master([withSleeve(id("B", 0), "x".repeat(NAME))]));
      const n = Math.floor(16_500_000 / one);
      const book = Array.from({ length: n }, (_, i) =>
        withSleeve(id("B", i), "x".repeat(NAME)),
      );
      const text = master(book);
      const extra = withSleeve("ZZMARK-NEW", "ZZMARK".repeat(50_000));
      const merged = text + master([extra]);
      expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
      expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(bytes(merged)).toBeGreaterThan(LIMIT);
      expect(count(merged)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      const root = bookWith({ master: text, unknowns: unknownsOf(book) });
      const cwd = tempDir();
      const input = `${JSON.stringify([extra])}\n`;
      expect(bytes(input)).toBeLessThanOrEqual(INPUT_MAX);
      writeFileSync(path.join(cwd, "big.yaml"), input);
      const fixture = `fixture: instruments.yaml ${bytes(text)} bytes (${n} entries), input ${bytes(input)} bytes, merged ${bytes(merged)} bytes`;
      console.log(`CAP-011 criterion 15: ${fixture}`);
      void annotate(fixture);
      const before = state(root);
      for (const [label, argv] of [
        ["criterion 15 dry run", dryRun("big.yaml", root)],
        ["criterion 15 apply", apply("big.yaml", root)],
      ] as const) {
        const got = record(label, child([...argv], cwd), annotate);
        expect(refusal(got)).toEqual({
          code: 2,
          data: {},
          errors: [
            {
              code: "VERSION_TOO_LARGE",
              message: BYTES_MSG,
              hint: MASTER_HINT,
            },
          ],
        });
        expect(got?.out).not.toContain("ZZMARK");
        expect(got?.out).not.toContain(id("B", 0));
      }
      expect(state(root)).toEqual(before);

      // Exactly 16777216 bytes, gap-free (check 3 passes), within the budget.
      const exactBook = master(
        book.map((e) => gapFree(String(e.id), String(e.name))),
      );
      const root2 = bookWith({ master: exactBook, unknowns: "[]\n" });
      const base = bytes(master([gapFree("ZZMARK-NEW", "x")]));
      const fill = LIMIT - bytes(exactBook) - base + 1;
      const last = gapFree("ZZMARK-NEW", "x".repeat(fill));
      const exact = exactBook + master([last]);
      const unknowns = "[]\n";
      expect(bytes(exact)).toBe(LIMIT);
      expect(count(exact)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(bytes(unknowns)).toBeLessThanOrEqual(LIMIT);
      const exactInput = `${JSON.stringify([last])}\n`;
      expect(bytes(exactInput)).toBeLessThanOrEqual(INPUT_MAX);
      writeFileSync(path.join(cwd, "exact.yaml"), exactInput);
      const got = record(
        "criterion 15 exact-bound dry run",
        child(dryRun("exact.yaml", root2), cwd),
        annotate,
      );
      expect(got?.code).toBe(0);
    },
    timeout(3),
  );
});

describe("criterion 16: VERSION_TOO_LARGE check 2 (P4), over both limits, the largest master within the budget", () => {
  it(
    "bytes under and count over refuses with the parse-work message on the dry run and the apply; over both gets the byte message; the largest gap-free master within the budget passes",
    ({ annotate }) => {
      const cwd = tempDir();
      // The canonical minimal master with the most entries within the budget (B5).
      const minimals = (k: number) =>
        Array.from({ length: k }, (_, i) => minimal(id("M", i)));
      const n = mostEntriesWithin(
        (k) => master(minimals(k)),
        count,
        PARSE_WORK_MAX,
      );
      const book = minimals(n);
      const text = master(book);
      expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
      const extra = minimal("ZZMARK-NEW");
      const merged = text + master([extra]);
      expect(bytes(merged)).toBeLessThanOrEqual(LIMIT);
      expect(count(merged)).toBeGreaterThan(PARSE_WORK_MAX);
      // unknowns.yaml is [] here: check 2 refuses before the unknowns are built.
      const root = bookWith({ master: text, unknowns: "[]\n" });
      writeFileSync(path.join(cwd, "one.yaml"), `${JSON.stringify([extra])}\n`);
      const fixture = `fixture: instruments.yaml ${bytes(text)} bytes (${n} minimal entries, count ${count(text)}), merged count ${count(merged)}`;
      console.log(`CAP-011 criterion 16: ${fixture}`);
      void annotate(fixture);
      const before = state(root);
      for (const [label, argv] of [
        ["criterion 16 dry run", dryRun("one.yaml", root)],
        ["criterion 16 apply", apply("one.yaml", root)],
      ] as const) {
        const got = record(label, child([...argv], cwd), annotate);
        expect(refusal(got)).toEqual({
          code: 2,
          data: {},
          errors: [
            { code: "VERSION_TOO_LARGE", message: WORK_MSG, hint: MASTER_HINT },
          ],
        });
        expect(got?.out).not.toContain("ZZMARK");
        expect(got?.out).not.toContain(id("M", 0));
      }
      expect(state(root)).toEqual(before);

      // Over both: a name of U+0085, escaped to 6 bytes a character when written.
      const nel = String.fromCodePoint(0x85);
      const wide = minimal("ZZMARK-NEW", nel.repeat(520_000));
      const wideInput = `${JSON.stringify([wide])}\n`;
      const both = text + master([wide]);
      expect(bytes(wideInput)).toBeLessThanOrEqual(INPUT_MAX);
      expect(bytes(both)).toBeGreaterThan(LIMIT);
      expect(count(both)).toBeGreaterThan(PARSE_WORK_MAX);
      writeFileSync(path.join(cwd, "both.yaml"), wideInput);
      const got = record(
        "criterion 16 over both, dry run",
        child(dryRun("both.yaml", root), cwd),
        annotate,
      );
      expect(refusal(got)).toEqual({
        code: 2,
        data: {},
        errors: [
          { code: "VERSION_TOO_LARGE", message: BYTES_MSG, hint: MASTER_HINT },
        ],
      });
      expect(state(root)).toEqual(before);

      // The largest gap-free master within the budget (U1: a minimal one gets check 3).
      const frees = (k: number) =>
        Array.from({ length: k }, (_, i) => gapFree(id("F", i)));
      const gn = mostEntriesWithin(
        (k) => master(frees(k)),
        count,
        PARSE_WORK_MAX,
      );
      const all = frees(gn);
      const largest = master(all);
      expect(count(largest)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(count(largest + master([gapFree(id("F", gn))]))).toBeGreaterThan(
        PARSE_WORK_MAX,
      );
      expect(bytes(largest)).toBeLessThanOrEqual(LIMIT);
      const root2 = bookWith({
        master: master(all.slice(0, -1)),
        unknowns: "[]\n",
      });
      writeFileSync(
        path.join(cwd, "last.yaml"),
        `${JSON.stringify(all.slice(-1))}\n`,
      );
      const passFixture = `largest within the budget: ${gn} gap-free entries, ${bytes(largest)} bytes, count ${count(largest)}`;
      console.log(`CAP-011 criterion 16: ${passFixture}`);
      void annotate(passFixture);
      const pass = record(
        "criterion 16 largest within the budget, dry run",
        child(dryRun("last.yaml", root2), cwd),
        annotate,
      );
      expect(pass?.code).toBe(0);
    },
    timeout(4),
  );
});

describe("criterion 18: NFR-15 instruments evidence of record", () => {
  it(
    "the largest master and the largest unknowns list the writer accepts, one-entry dry run under 1536 MiB, exits 0",
    ({ annotate }) => {
      // G entries with all four gaps, the most whose unknowns.yaml fits the bound.
      const gaps = (k: number) =>
        Array.from({ length: k }, (_, i) => minimal(id("G", i)));
      // Fixed-width ids: each instrument adds the same unknowns bytes.
      const uPer =
        (bytes(unknownsOf(gaps(2000))) - bytes(unknownsOf(gaps(1000)))) / 1000;
      const G = Math.floor(LIMIT / uPer);
      const unknowns = unknownsOf(gaps(G));
      expect(bytes(unknowns)).toBeLessThanOrEqual(LIMIT);
      expect(bytes(unknowns) + uPer).toBeGreaterThan(LIMIT);
      // Then gap-free entries up to the budget or the byte bound, whichever binds
      // first; ids G... sort before H..., so the master is in the writer's order.
      const free = (k: number) =>
        Array.from({ length: k }, (_, i) => gapFree(id("H", i)));
      const base = gaps(G);
      const full = (k: number) => master([...base, ...free(k)]);
      const fPer = (count(full(2000)) - count(full(1000))) / 1000;
      const bPer = (bytes(full(2000)) - bytes(full(1000))) / 1000;
      const F = Math.min(
        1000 + Math.floor((PARSE_WORK_MAX - count(full(1000))) / fPer),
        1000 + Math.floor((LIMIT - bytes(full(1000))) / bPer),
      );
      const text = full(F);
      expect(
        count(text) + fPer > PARSE_WORK_MAX || bytes(text) + bPer > LIMIT,
      ).toBe(true);
      const entries = [...base, ...free(F)];
      expect(unknownsOf(entries)).toBe(unknowns);
      expect(bytes(unknowns)).toBeLessThanOrEqual(LIMIT);
      expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
      expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      const root = bookWith({ master: text, unknowns });
      const cwd = tempDir();
      // Replaces one gap-free entry with a same-length name: same bytes, same count.
      writeFileSync(
        path.join(cwd, "one.yaml"),
        `${JSON.stringify([gapFree(id("H", 0), "m")])}\n`,
      );
      const fixture = `fixture: instruments.yaml ${bytes(text)} bytes (${G} four-gap + ${F} gap-free entries, count ${count(text)} of ${PARSE_WORK_MAX}), unknowns.yaml ${bytes(unknowns)} bytes (${4 * G} entries)`;
      console.log(`CAP-011 criterion 18: ${fixture}`);
      void annotate(fixture);
      const got = record(
        "criterion 18 (NFR-15 instruments evidence of record) dry run",
        child(dryRun("one.yaml", root), cwd),
        annotate,
      );
      expect(got?.code).toBe(0);
    },
    timeout(1),
  );
});

describe("criterion 23: VERSION_TOO_LARGE check 3", () => {
  it(
    "a 1 MiB flow input of minimal entries on a fresh book builds an unknowns list over the bound: refused on the dry run and the apply, book byte-identical; cut under the bound it passes",
    ({ annotate }) => {
      const row = (i: number) =>
        `{id: Q${i.toString(36).toUpperCase().padStart(3, "0")},name: n,type: etf,currency: EUR}`;
      const input = (k: number) =>
        `[${Array.from({ length: k }, (_, i) => row(i)).join(",")}]\n`;
      const k = Math.floor((INPUT_MAX - 3) / (row(0).length + 1));
      const entries = (m: number) =>
        Array.from({ length: m }, (_, i) =>
          minimal(`Q${i.toString(36).toUpperCase().padStart(3, "0")}`),
        );
      const text = master(entries(k));
      const unknowns = unknownsOf(entries(k));
      expect(bytes(input(k))).toBeLessThanOrEqual(INPUT_MAX);
      expect(bytes(text)).toBeLessThanOrEqual(LIMIT);
      expect(count(text)).toBeLessThanOrEqual(PARSE_WORK_MAX);
      expect(bytes(unknowns)).toBeGreaterThan(LIMIT);
      const root = makeBook();
      const cwd = tempDir();
      writeFileSync(path.join(cwd, "flow.yaml"), input(k));
      const fixture = `fixture: input ${bytes(input(k))} bytes (${k} entries), built master ${bytes(text)} bytes, built unknowns.yaml ${bytes(unknowns)} bytes`;
      console.log(`CAP-011 criterion 23: ${fixture}`);
      void annotate(fixture);
      const before = state(root);
      for (const [label, argv] of [
        ["criterion 23 dry run", dryRun("flow.yaml", root)],
        ["criterion 23 apply", apply("flow.yaml", root)],
      ] as const) {
        const got = record(label, child([...argv], cwd), annotate);
        expect(refusal(got)).toEqual({
          code: 2,
          data: {},
          errors: [
            {
              code: "VERSION_TOO_LARGE",
              message: UNKNOWNS_MSG,
              hint: UNKNOWNS_HINT,
            },
          ],
        });
        expect(got?.out).not.toContain("Q000");
      }
      expect(state(root)).toEqual(before);

      // Fixed-width ids: each instrument adds the same unknowns bytes.
      const uPer =
        (bytes(unknownsOf(entries(2000))) - bytes(unknownsOf(entries(1000)))) /
        1000;
      const cut = Math.floor(LIMIT / uPer);
      const under = bytes(unknownsOf(entries(cut)));
      expect(under).toBeLessThanOrEqual(LIMIT);
      expect(under + uPer).toBeGreaterThan(LIMIT);
      writeFileSync(path.join(cwd, "cut.yaml"), input(cut));
      const got = record(
        `criterion 23 under the bound (${cut} entries), dry run`,
        child(dryRun("cut.yaml", root), cwd),
        annotate,
      );
      expect(got?.code).toBe(0);
    },
    timeout(3),
  );
});
