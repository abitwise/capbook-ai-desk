---
id: 20261130T021759Z-architect-design-decision-e1ded031
kind: decision
by: architect-design
at: 2026-11-30T02:17:59.422Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - ADR-0004
  - ADR-0011
  - ADR-0002
supersedes: 
seal: sha256:6ba4b6a1c73710f5b5e02d32e74fc72df5dea2e0c73cade4908d11146b26a07a
---

Architect/Design, subtask gf-arch54, 2026-11-30. CAP-009 step 2a cost, and the two `ledger adopt` choices ADR-0026 does not give. Inputs: engineer note dbe42264 and Orchestrator ruling 7fdd0ffa (context `cap-009`), ADR-0004 rules a to f (gf-arch24, gf-arch48, gf-arch52), ADR-0011 (gf-arch24, gf-arch52), and code at 2c1ca22 (chain.ts, scan.ts, doctor.ts outOfBandScan, git.ts headLedger, writer.ts onLocked, model/canonical.ts, model/escape.ts).

## Verdict
- WITHIN THE RULES: keep step 2a as doctor's full check of every line, and make the check about 10 times cheaper. Nearly all of the cost was one helper, `replaceEscapeSet` in src/core/model/escape.ts. It walks every canonical string one code point at a time and scans 11 ranges for each one. One regular expression built from `ESCAPE_SET` gives the same bytes. No rule, stored format or output byte changes.
- The suggested HEAD-prefix skip (skip rules c and d over the bytes rule f proves equal to HEAD) is NOT safe within the rules. It is owner proposal P1 below, and I recommend declining it.
- ADR lines, all marked "(gf-arch54)":
  - ADR-0002: status line, a rule 4 "One module" bullet saying how the pass may find members, one Consequences line, one Rollback line;
  - ADR-0004: status line, a rule f bullet on what the prefix proof does not show, 3 Alternatives, 2 Consequences (with the timing table), one Rollback line;
  - ADR-0011: status line, a step 2a "No line is skipped" bullet, the NOTHING_TO_ADOPT text, the adopt result, 2 Alternatives, one Consequences line.
  - No owner-approved line was edited.

## Where the time goes (measured, 2c1ca22, Node v26.12.1, Linux)
- 20,000-entry ledger, 7.6 MB, committed:
  - JSON.parse with the well-formed reviver: 64 ms;
  - one canonicalJson per line: 2410 ms in all, of which replaceEscapeSet over the same text is about 2500 ms;
  - JSON.stringify per line: 6 ms;
  - sha256 per line: 20 ms.
- 1 MiB approval entry: one canonicalJson took 437 ms, and replaceEscapeSet alone took 388 ms.
- The chain check makes 2 canonicalJson calls per line (rules c and d), so about 4.8 s, almost all in the escape loop.
- After the change, one canonicalJson per line takes 110 ms on 20,000 entries and 2 ms on 1 MiB.

## Measured design (scratch: git archive of 2c1ca22, node_modules linked, tsc build; probes in scratchpad/a54-probe)
- Three runs each, host lightly loaded (load average about 1, 24 cores). "Write" is applyChanges of one new file, autocommit on, step 2a included. "Scan" is outOfBandScan alone.

| Book | Write before | Write after | Scan before | Scan after | doctor before | doctor after |
|---|---|---|---|---|---|---|
| 20,000 entries | 4718, 4674, 4836 ms | 517, 492, 496 ms | 4449, 4477, 4502 ms | 318, 294, 294 ms | 4453, 4565, 4593 ms | 361, 336, 334 ms |
| 1 MiB approval entry | 827, 855, 822 ms | 65, 63, 52 ms | 830, 808, 799 ms | 28, 23, 20 ms | 870, 825, 900 ms | 59, 46, 45 ms |

- At load average 11 to 14 (another suite was running), after: 20,000 entries, write 556 to 678 ms and scan 326 to 383 ms; 1 MiB, write 48 to 61 ms.
- Worst case for the new pass, a 1 MiB approval made only of U+00AD (524,000 code points, a 3 MB line): write 168 to 192 ms after, against 280 to 299 ms before, with the host busy.
- The engineer's figures before the change match mine: 4.5 s and 0.87 s.
- Equivalence: old loop against new pass, equal on all 1,114,112 code points as single strings (lone surrogates included), and on 200,000 random strings drawn from every member, each range bound plus or minus 1, astral and surrogate code points.
- Focused tests on the patched scratch were green: escape, escape-source (the CAP-055 bound guard), canonical, canonical-escape, yaml-escape, chain, step2a, rule-f and ledger, 140 of 140. `tsc --noEmit` and eslint on escape.ts were also clean. The full suite was not run (another engineer is running a suite on this host).

## The prefix skip, analysed (P1)
- What rule f proves: the disk's first N bytes are HEAD's bytes. It does not prove those bytes passed rules a to e.
  - HEAD can be any commit: rule f "does not need the commit to be a capdesk commit".
  - An owner's or agent's `git commit -am` of a hand-edited ledger moves HEAD onto it, and the proof then passes.
  - A capdesk commit's ledger was checked by that write's step 2a before the append, but nothing marks a commit as capdesk's.
  - The gf-arch52 SHA-1 residual is accepted because "the disk's bytes must still pass rules a to e".
- Built the skip on top of the new pass, as a scratch variant, and ran the tamper cases through applyChanges. 3 entries were seeded and committed in each book.

| Case | 2c1ca22 | New pass (chosen) | New pass + skip |
|---|---|---|---|
| T1 instruments.yaml changed, last entry's sha256 edited to match (no rehash), both git-committed | refused CHAIN_BROKEN@4 | refused CHAIN_BROKEN@4 | WRITTEN |
| T2 committed non-canonical line (a space after `{`, R-078-2 class), git-committed | refused CHAIN_BROKEN@3 | refused CHAIN_BROKEN@3 | WRITTEN |
| T3 committed line's sha256 edited, not committed | refused CHAIN_BROKEN@3 | same | same (proof fails, full check) |
| T4 appended uncommitted line, non-canonical | refused CHAIN_BROKEN@5 | same | same |
| T5 sha256 edited and the whole chain rehashed, git-committed | WRITTEN | WRITTEN | WRITTEN |
| T0 clean | WRITTEN | WRITTEN | WRITTEN |

- T1 is the laundering ADR-0011 guards against: an edit of a core-managed file recorded without an approval. With the skip, a `git commit` is enough to get it past step 2a. doctor would still report T1 and T2.
- T5 passes in every variant. The chain uses no key, so it never authenticated a ledger that someone rewrote and committed. Recorded in ADR-0004 gf-arch54 Consequences as an existing limit, not a new one.
- The skip's gain after the new pass is small. 20,000 entries, same session: scan 103 to 130 ms with the skip against 294 to 318 ms without, and write 294 to 350 ms against 492 to 517 ms. Parse, rule b, rule e and the replay stay O(ledger), so the cost per write is O(ledger) either way, with a smaller constant.
- Lines since HEAD in practice: under `git.autocommit: true` each write commits, so usually 0 (1 or more only after a failed commit). Under `autocommit: false` HEAD may never move, every line is outside the prefix, and the skip saves nothing.
- With no HEAD or an unborn branch there is no proof, so nothing is skipped. The chosen design does not depend on HEAD at all.
- doctor would keep the full check in either design.

## Owner proposals
- P1 (recommend DECLINE). Step 2a skips rules c and d for lines that end inside HEAD's proven prefix. This changes ADR-0011's "the same chain rules (item 3)" for step 2a, and ADR-0004 gf-arch24 Rollback says loosening the line rules needs an amendment. It loses write-time refusal of T1 and T2 above, for about 0.2 s per write at 20,000 entries.
  - If the owner accepts: headLedger returns the proven size N; checkChain takes a proven byte count; rules a, b, e and the seq and prev string links still run on every line; rules c and d are skipped only for a line whose LF lies before N; doctor passes 0.
  - Each skipped case then needs a test: T1 and T2 written by a step 2a write while doctor still reports them; T3, T4 and the no-HEAD case still refused.
- P2. A write-latency NFR. None exists, and design section 14's NFR list is the owner's.
  - Proposed: NFR-16 performance. On the CI Linux runner, one guarded write, step 2a included, completes in under 2 s on a book whose ledger holds 20,000 entries, and in under 1 s on a book whose ledger holds one entry with a 1 MiB approval. doctor on the same books completes in under 2 s.
  - Verified by the cost tests (a) and (b) below. Owner: architect-design (target), qe-e2e (evidence).
  - Open: a real book's entries per normal month are `UNKNOWN - verify`. A rough estimate of 50 to 200 writes a month gives 1,800 to 7,200 entries in 3 years, so 20,000 is a generous ceiling.
  - Not written as an NFR file, because this subtask edits ADRs only.

## The two adopt confirmations (ADR-0011 gf-arch54)
- NOTHING_TO_ADOPT: CONFIRMED as built. Message `there is no pending change at this path to adopt`, hint `run capdesk doctor to list the pending changes`, fixed ASCII, path in `file`, no `line` or `field`.
- Adopt output: data CONFIRMED as `{seq, adopted}`. `seq` is the new entry's seq; `adopted` is the entry's files[].path in entry order (byCodeUnit, each once). Warnings are the lock's only. The count line is CONFIRMED: `adopted <n> path|paths in ledger entry <seq>`.
- REPLACED: each path line is `  path: <value-escaped path>`, not a bare `  <path>`.
  - Reason: a mappings file name is free text, and every other text line that copies a value starts with fixed text and a label (ADR-0007 gf-arch31 `  entry: <name>`).
  - The line has one value at its end, so it is not quoted (gf-arch51). JSON is unchanged.

## Engineer tasks (CAP-009 integration round, after batch 15; Tech Lead sequences)
1. src/core/model/escape.ts only. Replace the body of `replaceEscapeSet`, building the pattern from `ESCAPE_SET` (no literal range bounds, so the CAP-055 escape-source guard stays green). Keep `inEscapeSet`, because textEscape uses it. Do not touch textEscape, canonical.ts, yaml.ts, chain.ts, scan.ts, doctor.ts, git.ts or writer.ts. Shape used in the measurement:
   ```ts
   const cp = (n: number) => `\\u{${n.toString(16)}}`;
   const ESCAPE_PATTERN = new RegExp(
     `[${ESCAPE_SET.map(([a, b]) => (a === b ? cp(a) : `${cp(a)}-${cp(b)}`)).join("")}]`,
     "gu",
   );
   export function replaceEscapeSet(s: string, write: (c: string) => string): string {
     return s.replace(ESCAPE_PATTERN, (c) => write(c));
   }
   ```
2. src/cli/commands.ts, the ledger adopt text renderer: each path line becomes `  path: ${escapeValue(p)}`. Update test/cli/ledger-adopt.test.ts (`  strategy.md` becomes `  path: strategy.md`). This is a test written in this ticket, so it is not a merged-test integrity edit.
3. docs/commands.md (C4-T12): the ledger adopt section gives the result shape, the text lines and the NOTHING_TO_ADOPT message and hint as above.
4. Re-measure write and scan alone on both fixtures, alone and under full-suite load, and report them in the dev note.

## Red-first and guard tests
- Red at 2c1ca22, green after: test/core/book/step2a-cost.test.ts (new). Build each fixture in memory with makeEntry and entryLine, write it once, then make one git commit. Per-test timeout 60000 ms. The measured value is the median of 3 outOfBandScan calls.
  - (a) 20,000 committed entries: median under 2000 ms. It was 4449 to 4502 ms before and is 294 to 318 ms after.
  - (b) One entry with a 1 MiB approval: median under 300 ms. It was 799 to 830 ms before and is 20 to 28 ms after.
- Characterisation, green before and after; run it on the old code first and record that it was green. test/core/model/escape.test.ts gains a differential test against a test-local copy of the old loop as the oracle:
  - every code point 0 to 0x10FFFF as a one-code-point string, lone surrogates included;
  - each ESCAPE_SET bound plus or minus 1;
  - U+E0000, U+E007F, U+E0080 and U+DFFFF;
  - a fast-check property over full-Unicode strings and strings built from the members.
- Escape-path chain tamper tests (step2a.test.ts or chain.test.ts), green before and after. They go red if the pattern drops a range or the u flag. Each pair has a good line (written by entryLine, member escaped) that gives no finding, and a bad line (the member raw, hash computed over the canonical body so only rule c fails) that gives exactly 1 CHAIN_BROKEN at that line:
  - (c) U+00AD in `command`;
  - (d) U+E0001 in `command` (escaped as `󠀁`);
  - (e) U+2028 in an approval instruction.
- No-skip guards (out-of-band-write.test.ts or step2a.test.ts), green before and after. Each gives a refused write, exit 2, exactly 1 CHAIN_BROKEN at the named line and an unchanged book. Add only those the R-078-2 x10 set lacks:
  - (f) T1: last entry's sha256 and the file edited, hash not recomputed, both git-committed;
  - (g) T2: a committed non-canonical line, git-committed;
  - (h) T3: committed line edited, not committed;
  - (i) T4: appended uncommitted non-canonical line;
  - (j) no HEAD commit (unborn branch) plus a non-canonical line.
  - In the scratch skip variant, (f) and (g) let the write through. These tests pin that no future optimisation skips committed lines without an owner decision.
- doctor keeps its existing full-check tests; no doctor code changes.

## Not checked
- The full suite, lint over the repo, and the build on the patched code. CAP-009's gate runs them.
- macOS and Node 24.11. The regex has no property escape and no i flag, so its matches do not depend on the Unicode tables (NFR-01, ADR-0016 matrix). The equivalence was measured on Node 26 only.
- Cold-cache and under-load times after the change on 20,000 entries are partly measured; CAP-009 re-measures them (task 4).
- The text-mode escapes (escapeValue, escapeDocument) have the same loop shape. They are off the ledger path, so this ADR leaves them alone. Flagged only.
