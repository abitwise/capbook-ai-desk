---
id: 20261216T181019Z-tech-lead-decision-5ad1312b
kind: decision
by: tech-lead
at: 2026-12-16T18:10:19.667Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - d010ae15
supersedes: 
seal: sha256:e35f09cc6bd608446b30a33bb6ba688e80dfda11dafd305ba3fe6609b9b15f0b
---

# CAP-030 fix plan for Security R1 and Review F1 (cap030-tl2), base d010ae15

Level: **mid**, adapter `grugops-software-engineer-mid`. One engineer, 4 files. No owner item: no requirement, accepted ADR text or NFR target changes.

## Decision
1. **R1: `textEscape` keeps its loop, but collects runs.** It slices each unchanged run once and joins the parts, instead of adding one character at a time.
2. **The single regular expression Security proposed is dropped.** ADR-0002 Consequences (gf-arch54, line 1281) says: "The text-mode escapes (`escapeValue`, `escapeDocument`) keep their own loop". A regular expression would contradict accepted text and needs an owner answer. The run loop meets the heap limit without that. What we give up is speed on text above U+007E (table below).
3. **F1: `mdFence` takes the longest run in a loop.**
4. **`mdInline` stays as it is.** Its doubling and the name written twice do not break the limit once `textEscape` is fixed.

## Dev tasks
**T1. `src/core/model/escape.ts`, `textEscape`** (signature, callers and `inEscapeSet` unchanged):
```ts
function textEscape(s: string, keepLfAndTab: boolean): string {
  // Unchanged runs are sliced whole: adding one character at a time cost 30 or
  // more heap bytes per character on a whole block (NFR-15, CAP-030 R1).
  const parts: string[] = [];
  let from = 0;
  let at = 0;
  for (const c of s) {
    const cp = c.codePointAt(0) as number;
    const escaped =
      cp <= 0x1f
        ? !(keepLfAndTab && (cp === 0x0a || cp === 0x09))
        : cp >= 0x7f && inEscapeSet(cp);
    if (escaped) {
      parts.push(
        s.slice(from, at),
        cp <= 0x9f ? `\\x${hex(cp, 2)}` : `\\u{${hex(cp, 4)}}`,
      );
      from = at + c.length;
    }
    at += c.length;
  }
  parts.push(s.slice(from));
  return parts.join("");
}
```
**T2. Same file, `mdFence`**: replace the `Math.max(0, ...)` spread with
```ts
  let longest = 0;
  for (const [run] of text.matchAll(/`+/g)) longest = Math.max(longest, run.length);
```
**T3. `test/core/model/escape.test.ts`**, new describe, existing lines untouched. The oracle is a test-local copy of the old `textEscape` (d010ae15) over the file's own `ADR_RANGES`, not over the import. Compare `escapeValue` and `escapeDocument` with it:
- every code point 0 to 0x10FFFF as a one-code-point string, lone surrogates included;
- every code unit 0 to 0xFFFF between `a` and `b`, after U+D800 and before U+DC00;
- fast-check, 2000 runs: the three string kinds the file already uses, with all of C0 added to the pool;
- fixed cases: empty string; a member first, last, alone, and two in a row; LF and tab beside a member.
Collect mismatches in an array and assert it is empty, as the gf-arch54 test does. These pass on old and new code: they prove identity, not the defect.
**T4. `test/core/model/md-escape.test.ts`**: Given 200000 separate one-backtick runs followed by one run of 7, when `mdFence` runs, then it does not throw and the fence is 8 backticks. Red at d010ae15 (RangeError).
**T5. `test/cli/render-heap.test.ts`**, additions only:
- In `CHILD`, parse stdout for `summary` only when `argv` includes `--json`; otherwise `summary` stays null.
- (a), (b), (c): after the existing asserts, run a second `renderChild` on the same book without `--json`. Assert `code` 0 and `stdoutBytes` equal to the `--json` run's `summary.blockBytes` (these blocks are ASCII). stderr is `""` for (a) and (c), and starts with `capdesk: WEIGHTS_UNAVAILABLE: ` for (b).
- New (d), Security's shape: 16 held, priced instruments (close 1 EUR). Each has one sector name: a distinct letter, U+0101, then `"|".repeat(1048174)`. Policy is `POLICY` with `sector_max: 0`. Run `render concentration` in text mode. Before the run, assert the master is within 16777216 bytes and PARSE_WORK_MAX, that a 17th entry is over the bytes, and that each entry alone is at most 1048576 bytes (the input-file bound). Then assert `code` 0, stderr `""` and `stdoutBytes` at least 4 x 16 x 1048174.
- Update the header comment. Same KILL_MS and 900_000 timeouts.

**Existing assertions changed: none.** T5 edits a harness line and adds asserts in an existing file, so QE/E2E approves it in a note (AGENTS.md "Approvals").

## Proof the engineer records
1. Light, one file at a time: `taskset -c 0 npx vitest run --maxWorkers=1 <file>` for escape, md-escape, escape-source, canonical-escape and yaml-escape (test/core/model), test/cli/escape.test.ts, test/core/render/blocks.test.ts, and test/cli/render.test.ts, render-golden.test.ts, cap030-qe.test.ts. No golden file may change.
2. `npm run typecheck`; eslint and prettier on the 4 files.
3. Heavy: needs the suite lock (AGENTS.md). If it is held, stop and report. `npm run build` before each run, because the children use `dist`.
   - Red: with the d010ae15 `escape.ts` built, `-t "(d)"` must end in a heap abort.
   - Green: the whole file at the new head. Command: `taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/render-heap.test.ts --maxWorkers=1`. Record every maxRSS and wall line.
4. The ticket then needs its normal gate: this changes `src` and a heavy file.
An abort in the green run is an NFR-15 finding to report, never a test edit.

## Measurements (Node 26.14.0, scratch copies of `dist`, synthetic books)
Smallest passing `--max-old-space-size` in MiB, bisected to 16, text mode. 1536 at quarter scale is 384. Every file in a book is at a quarter of its size.

| Quarter-scale book | old | run loop | regex | regex `--json` |
|---|---|---|---|---|
| 4 names of 1 MiB of pipes, all in breach | 559 | 142 | 156 | 156 |
| the same plus U+0101 (two-byte strings) | aborts at 384 | 142 | 140 | 140 |
| LF and pipe names, U+0101 | not run | 87 | 94 | 94 |
| 4320 instruments, 400-pipe sector and country names | aborts at 384 | 175 | 175 | 175 |
| 21618 instruments, short names, parse budget full | 296 | not run | 296 | 296 |
| pipe and U+0101 names, 64000 cash rows, 50000 rates, policy at a quarter of its bound | aborts at 384 | passes at 320 | 307 | 318 |
| `unknowns`, 23000 entries | 219 | not run | 219 | 219 |

- Scaling is linear: the U+0101 book needs 140 at quarter scale and 273 at half scale (regex). The run loop passes the half-scale book at 768.
- **Full-size estimate with the fix:** about 570 MiB for R1's shape, and at most about 1280 MiB for the combined book. The old code needs about 2240 for R1's shape, so (d) should be red at d010ae15.
- With the regex, text mode never needed more heap than `--json` on the same book. What remains is the parse peak that `compute` shares.
- `mdInline` on one 8 MiB name of pipes makes about 300 MiB of short-lived garbage. An input file holds at most 1 MiB, so one name costs about 40 MiB.
- Bytes: old against run loop on every code point, every code unit in 3 contexts and 300000 random strings, through 4 functions: 6705024 comparisons, 0 differences. `mdFence`: 50000 random texts, 0 differences; 200000 runs throw on the old code and pass on the new.
- Time for `escapeDocument` on 8 MiB: ASCII 3300 ms old, 78 ms run loop, 5 ms regex. All U+0100: 3874, 2854 and 5 ms.
- The first row's `old` figure and the old and regex micro timings ran on core 15, before the Orchestrator's one-core correction. The rest ran on core 0.

Wall time of render-heap: 112 s in the last T2 record. The text runs of (a), (b) and (c) add about 26, 13 and 10 s (their `--json` child times), and (d) an estimated 10 s, so about 160 to 170 s.

## Scores
- F1 = 1: 4 files. F2 = 0: changes and cases named. F3 = 2: security (output escaping, NFR-14).
- F4 = 0: precedent is the gf-arch54 comparison test and case (b) of render-heap. F5 = 2: unit and heavy CLI child tests.
- F6 = 1: shared by `blocks.ts`, `main.ts` and `commands.ts`; no signature change.
- Sum 6 gives mid. Rule 7 (F3 = 2, at least mid) agrees.

## Out of scope (dropped)
The regular expression for text mode; any change to `mdInline`, `quoteValue`, `ESCAPE_SET`, `main.ts` or `blocks.ts`; a length limit on names; Security R2, R3 and R4; a text-mode heap test for other commands.
Never cut: byte-identical output, the escape set, and every existing assertion.

## Not proven
- No full-size run: the estimates are scaled, and T5 is the proof.
- The combined book is the heaviest I built, not proven to be the worst the writers accept. Very long instrument ids (written three times as gaps) need 140 at quarter scale in text mode with the regex; the run loop was not run on them.
- macOS: UNKNOWN - verify.
