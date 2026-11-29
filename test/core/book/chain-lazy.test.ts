// CAP-008 fix round, gap 2 (Tech Lead amendment 78ba28ac, T2-A; ADR-0004
// gf-arch24 item 3, gf-arch32): checkChain walks the disk ledger and HEAD's
// ledger lazily, line by line, and stops at the first failing line. The memory
// cases run in a child with a 256 MB heap (the config-race.test.ts child
// approach, on the built dist/ modules): a heap abort (SIGABRT or 134, no JSON)
// is the red result. The guards prove the ledger still has no byte bound.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkChain } from "../../../src/core/book/chain.js";
import {
  entryLine,
  GENESIS_PREV,
  makeEntry,
} from "../../../src/core/book/ledger.js";
import { makeBook } from "../../helpers/book.js";
import { fullSnapshot } from "../../helpers/doctor.js";

const dist = (rel: string) =>
  fileURLToPath(new URL(`../../../dist/${rel}`, import.meta.url));
const DIST_CHAIN = dist("core/book/chain.js");
const DIST_LEDGER = dist("core/book/ledger.js");
const BIN = dist("cli/index.js");
const HEAP = "--max-old-space-size=256";
const MIB = 1048576;
const CHILD_MS = 60_000;
const TIMEOUT = 120_000;
const H = "a".repeat(64);
const enc = (s: string) => new TextEncoder().encode(s);

/**
 * A valid ledger line built by hand for an ASCII command and path, so a big
 * ledger is made in seconds: the canonical key order (ADR-0002) and the hash of
 * the canonical body. Self-contained, so the child runs its source too; a wrong
 * line fails the chain check at line 1.
 */
function buildLine(
  hex: (text: string) => string,
  seq: number,
  prev: string,
  command: string,
  p: string,
): { hash: string; text: string } {
  const head = `{"at":"2026-11-28T12:00:00.000Z","command":"${command}","files":[{"op":"write","path":"${p}","sha256":"${"a".repeat(64)}"}],`;
  const tail = `"prev":"${prev}","profile":"interactive","run":null,"seq":${String(seq)}}`;
  const hash = hex(head + tail);
  return { hash, text: `${head}"hash":"${hash}",${tail}\n` };
}

const hex = (text: string) => createHash("sha256").update(text).digest("hex");

/** `n` valid ledger lines (command "test", paths f0.txt, f1.txt, ...), built by hand. */
function lines(n: number): string[] {
  const out: string[] = [];
  let prev = GENESIS_PREV;
  for (let i = 0; i < n; i++) {
    const made = buildLine(hex, i + 1, prev, "test", `f${String(i)}.txt`);
    out.push(made.text);
    prev = made.hash;
  }
  return out;
}

/** Runs `script` as an ES module in a child with a 256 MB heap. */
function child(script: string, timeout = CHILD_MS) {
  return spawnSync(
    process.execPath,
    [HEAP, "--input-type=module", "-e", script],
    { encoding: "utf8", timeout, killSignal: "SIGKILL" },
  );
}

/** The shared child preamble: the dist modules, an entry maker and the line builder. */
const PRELUDE = [
  `import { createHash } from "node:crypto";`,
  `import { checkChain } from ${JSON.stringify(DIST_CHAIN)};`,
  `import { entryLine, makeEntry } from ${JSON.stringify(DIST_LEDGER)};`,
  `const enc = (s) => new TextEncoder().encode(s);`,
  `const entry = (last, command, p) => makeEntry(last, { at: "2026-11-28T12:00:00.000Z", command, profile: "interactive", run: null, files: [{ op: "write", path: p, sha256: ${JSON.stringify(H)} }] });`,
  `const hex = (text) => createHash("sha256").update(text).digest("hex");`,
  `const buildLine = ${buildLine.toString()};`,
  `const line = (seq, prev, command, p) => buildLine(hex, seq, prev, command, p);`,
];

describe("an all-LF ledger fails at line 1 in bounded memory (QE gap 2)", () => {
  it(
    "checkChain gives line 1 for 48 MiB of LF on disk, and for 48 MiB of LF as HEAD's ledger, in a 256 MB heap",
    () => {
      const script = [
        ...PRELUDE,
        `const lf = new Uint8Array(${String(48 * MIB)}).fill(10);`,
        `const disk = checkChain(lf, null);`,
        `const one = enc(entryLine(entry(undefined, "test", "a.txt")));`,
        `const head = checkChain(one, lf);`,
        `process.stdout.write(JSON.stringify({ disk, head }));`,
      ].join("\n");
      const r = child(script);
      expect([r.signal, r.status]).toEqual([null, 0]);
      expect(JSON.parse(r.stdout)).toEqual({
        disk: { ok: false, line: 1 },
        head: { ok: false, line: 1 },
      });
    },
    TIMEOUT,
  );

  it(
    "the dist bin in a 256 MB heap gives exit 2 and exactly 1 CHAIN_BROKEN line 1 for a 48 MiB LF ledger, writing nothing",
    () => {
      const root = makeBook();
      writeFileSync(
        path.join(root, ".capdesk/ledger.jsonl"),
        new Uint8Array(48 * MIB).fill(10),
      );
      const before = fullSnapshot(root);
      const r = spawnSync(
        process.execPath,
        [HEAP, BIN, "doctor", "--book", root, "--json"],
        { encoding: "utf8", timeout: CHILD_MS, killSignal: "SIGKILL" },
      );
      expect([r.signal, r.status]).toEqual([null, 2]);
      const body = JSON.parse(r.stdout) as {
        errors: { code: string; line?: number }[];
      };
      expect(body.errors.map((e) => [e.code, e.line])).toEqual([
        ["CHAIN_BROKEN", 1],
      ]);
      expect(fullSnapshot(root)).toEqual(before);
    },
    TIMEOUT,
  );
});

describe("the ledger keeps no byte bound (gf-arch32 guard)", () => {
  // What this proves (QE e3ef6544 section 5): lines of 1 MiB each, 6 MiB in
  // all, pass the chain check, so no byte bound on a line or on the ledger cuts
  // in at that size; and a 256 MB heap holds them, so big lines keep the heap
  // bounded. That the ledger has no byte bound at all is a property of the
  // code (chain.ts has no size constant), which no finite test can prove; the
  // 10,001-entry case below covers the entry count.
  it(
    "no byte bound and a bounded heap for big lines: a valid 6-entry ledger of 1 MiB lines with HEAD's first 5 lines is ok with 6 entries in a 256 MB heap; a changed byte in HEAD's line 3 gives 3",
    () => {
      const script = [
        ...PRELUDE,
        `const big = "c".repeat(${String(MIB)});`,
        `const lines = [];`,
        `let prev = "0".repeat(64);`,
        `for (let i = 0; i < 6; i++) { const made = line(i + 1, prev, big, "f" + i + ".txt"); lines.push(made.text); prev = made.hash; }`,
        `const disk = enc(lines.join(""));`,
        `const head = enc(lines.slice(0, 5).join(""));`,
        `lines.length = 0;`,
        `const full = checkChain(disk, head);`,
        `const count = full.ok ? full.entries.length : -1;`,
        `let at = 0; for (let k = 1; k < 3; k++) at = head.indexOf(10, at) + 1;`,
        `head[at + 10] = head[at + 10] === 0x61 ? 0x62 : 0x61;`,
        `const changed = checkChain(disk, head);`,
        `process.stdout.write(JSON.stringify({ bytes: disk.length, ok: full.ok, count, changed }));`,
      ].join("\n");
      const r = child(script);
      expect([r.signal, r.status]).toEqual([null, 0]);
      const seen = JSON.parse(r.stdout) as Record<string, unknown>;
      expect(seen.bytes).toBeGreaterThan(6 * MIB);
      expect(seen).toMatchObject({
        ok: true,
        count: 6,
        changed: { ok: false, line: 3 },
      });
    },
    TIMEOUT,
  );

  it(
    "a valid 10,001-entry ledger is ok, in process; a hand-built line equals the writer's",
    () => {
      const all = lines(10_001);
      const e1 = makeEntry(undefined, {
        at: "2026-11-28T12:00:00.000Z",
        command: "test",
        profile: "interactive",
        run: null,
        files: [{ op: "write", path: "f0.txt", sha256: H }],
      });
      expect(all[0]).toBe(entryLine(e1));
      const r = checkChain(enc(all.join("")), null);
      expect(r.ok && r.entries.length).toBe(10_001);
    },
    TIMEOUT,
  );

  it("the smallest failing line is kept: a longer HEAD, a torn line, extra LF bytes", () => {
    const five = lines(5);
    // HEAD 2 lines longer than the disk: disk lines plus 1.
    expect(
      checkChain(enc(five.slice(0, 3).join("")), enc(five.join(""))),
    ).toEqual({ ok: false, line: 4 });
    // A torn disk line 3 with HEAD holding 3 lines: 3.
    const torn = five.slice(0, 2).join("") + (five[2] as string).slice(0, 20);
    expect(checkChain(enc(torn), enc(five.slice(0, 3).join("")))).toEqual({
      ok: false,
      line: 3,
    });
    // 1 valid line plus 3 extra LF bytes: 2.
    expect(checkChain(enc(`${five[0] as string}\n\n\n`), null)).toEqual({
      ok: false,
      line: 2,
    });
  });
});
