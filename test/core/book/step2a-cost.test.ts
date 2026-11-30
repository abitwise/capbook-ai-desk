// CAP-009 step 2a cost (ADR-0004 and ADR-0011 gf-arch54; Architect note
// e1ded031, cost tests a and b): every write runs doctor's full chain check, so
// the check must stay cheap on a large ledger. Each fixture is built in memory
// with makeEntry and entryLine, written once and committed once. The measured
// value is the median of 3 outOfBandScan calls. These are test bounds, not an
// NFR target (NFR-16 is an owner proposal in context gf-arch54).
import { appendFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { outOfBandScan } from "../../../src/core/book/doctor.js";
import {
  bareSha256,
  entryLine,
  makeEntry,
  readLedger,
  type LedgerEntry,
} from "../../../src/core/book/ledger.js";
import { git, makeBook, NOW } from "../../helpers/book.js";

const LEDGER = ".capdesk/ledger.jsonl";

function commitAll(root: string): void {
  git(root, "add", "-A");
  git(
    root,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t.invalid",
    "commit",
    "-q",
    "-m",
    "cost fixture",
  );
}

/** A fresh book whose ledger gets `extra` more entries, each writing w.txt; all committed. */
function bookWith(
  extra: number,
  approval?: (i: number) => LedgerEntry["approval"],
): string {
  const root = makeBook();
  const body = new TextEncoder().encode("w\n");
  writeFileSync(path.join(root, "w.txt"), body);
  const sha = bareSha256(body);
  let last = readLedger(root).at(-1);
  const lines: string[] = [];
  for (let i = 0; i < extra; i++) {
    const entry = makeEntry(last, {
      ...(approval === undefined ? {} : { approval: approval(i) }),
      at: NOW,
      command: "test write",
      profile: "interactive",
      run: null,
      files: [{ op: "write", path: "w.txt", sha256: sha }],
    });
    lines.push(entryLine(entry));
    last = entry;
  }
  appendFileSync(path.join(root, LEDGER), lines.join(""));
  commitAll(root);
  return root;
}

/** The median of 3 timed scans, in ms; each scan must find the book clean. */
function medianScanMs(root: string): number {
  const times: number[] = [];
  for (let i = 0; i < 3; i++) {
    const t0 = performance.now();
    const scan = outOfBandScan(root);
    times.push(performance.now() - t0);
    expect(scan.findings).toEqual([]);
    expect(scan.chain).not.toBeNull();
  }
  return times.sort((a, b) => a - b)[1] as number;
}

describe("step 2a's chain check stays cheap (gf-arch54 cost tests)", () => {
  it("(a) 20,000 committed entries: the median scan is under 2000 ms", () => {
    const root = bookWith(19_999);
    expect(readLedger(root)).toHaveLength(20_000);
    const ms = medianScanMs(root);
    expect(ms, `median ${ms.toFixed(0)} ms`).toBeLessThan(2000);
  }, 60_000);

  it("(b) one entry with a 1 MiB approval: the median scan is under 300 ms", () => {
    const root = bookWith(1, () => ({
      instruction: "x".repeat(1024 * 1024),
      items: [],
      mode: "chat",
    }));
    const ms = medianScanMs(root);
    expect(ms, `median ${ms.toFixed(0)} ms`).toBeLessThan(300);
  }, 60_000);
});
