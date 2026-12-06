---
id: 20261130T022722Z-software-engineer-decision-c12f6dc1
kind: decision
by: software-engineer
at: 2026-11-30T02:27:22.025Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - ADR-0002
supersedes: 
seal: sha256:db9ca081945f77bbbf6548d7101ef038a9254e3369c17a199f7966d9085099f6
---

Software Engineer (senior), subtask cap-009-dev3, 2026-11-30. The gf-arch54 tasks that do not need batch 15 (Architect note gf-arch54/e1ded031, Orchestrator routing gf-arch54/f01bce0b; ADR-0002, ADR-0004 and ADR-0011 lines marked gf-arch54). Branch grugops/ticket-to-pr-CAP-009, from 2c1ca22 to 354b30f. Main was not merged (batch 15 is not on main yet).

## Commits
- e842b86 test: red-first step 2a cost tests, test/core/book/step2a-cost.test.ts. (a) 20,000 committed entries, median of 3 outOfBandScan calls under 2000 ms. (b) one entry with a 1 MiB approval, median under 300 ms. Each fixture is built in memory with makeEntry and entryLine, written once, committed once; each scan must also find the book clean.
- 5e51e1e test: green on the old loop.
  - test/core/model/escape.test.ts: the new pass against a test-local copy of the old loop, as the oracle. Every code point 0 to 0x10FFFF, lone surrogates included; each range bound plus or minus 1; U+E0000, U+E007F, U+E0080, U+DFFFF; a fast-check property with 2000 runs (full-Unicode strings, lone-surrogate strings, strings from the members and their neighbours); repeated calls (no lastIndex state).
  - test/core/book/chain.test.ts: rule c tamper pairs (c) U+00AD in command, (d) U+E0001 in command, (e) U+2028 in an approval instruction. The good line gives ok; the raw line, whose hash is still that of the canonical body, gives {ok:false, line:3}.
  - test/cli/out-of-band-write.test.ts: no-skip guards (f) T1 (b.txt edited, line 3 sha256 set to match, no rehash, git-committed), (g) T2 (committed non-canonical line 3), (h) T3 (line 2 edited, not committed), (i) T4 (appended uncommitted non-canonical line 4), (j) unborn branch plus non-canonical line 1. Each: exit 2, exactly 1 CHAIN_BROKEN at that line, the OUT_OF_BAND_PENDING warning, and the snapshot (files, HEAD, commit count) unchanged.
- ddee9d0 perf: only replaceEscapeSet in src/core/model/escape.ts, per the note's code. One regex built at module load from ESCAPE_SET with the g and u flags. inEscapeSet and textEscape are unchanged. The escape-source guard stays green.
- 64be026 feat: the ledger adopt text renderer in src/cli/commands.ts prints each path line as `  path: <escaped path>`. Declared edit to this ticket's own unmerged test test/cli/ledger-adopt.test.ts: `  strategy.md` becomes `  path: strategy.md`. It was red before the renderer change and green after. JSON is unchanged.
- 354b30f test: a typecheck fix in the cost test. The median index is cast under noUncheckedIndexedAccess.

## Red-first evidence
- At e842b86 on the old loop: (a) failed with median 4349 ms (bound 2000); (b) failed with median 790 ms (bound 300). Both books were clean, so only the time assertion failed.
- After ddee9d0 both are green.
- Mutation checks on the new pass, reverted before the commit:
  - Dropping the u flag makes the module fail to load, so every test is red.
  - Dropping the tag-character range turns (d) and 3 comparison tests red.

## Measured times (after; Node v26.12.1, Linux, 24 cores; probe of the dist build, 3 runs each)
- Fixture: 20,000-entry ledger, 7,349,480 bytes.
- Alone (load average 1.6):
  - 20,000 entries: write 461, 532, 464 ms; scan 304, 286, 305 ms; doctor 334, 331, 329 ms.
  - 1 MiB approval entry: write 87, 82, 85 ms; scan 32, 34, 37 ms; doctor 97, 90, 93 ms.
- During the full coverage suite (load average about 4):
  - 20,000 entries: write 1213, 1221, 1272 ms; scan 341, 307, 314 ms; doctor 532, 580, 854 ms.
  - 1 MiB: write 236, 203, 246 ms; scan 80, 74, 63 ms; doctor 232, 234, 197 ms.
- In the verbose full-suite run, cost test (a) took 3613 ms and (b) 335 ms, fixture build included. Both are under their bounds.
- Before (red run): scan 4349 ms and 790 ms. This matches the Architect's 4449 to 4502 ms and 799 to 830 ms.

## Gate (at 354b30f)
- npm ci: ok. The esbuild postinstall is held by the install-scripts policy, with no effect on the gate.
- lint, typecheck and build: clean.
- vitest run --coverage: 168 files, 3307 tests passed. The coverage report printed: statements 98.19%, branches 94.52%, functions 99.71%, lines 98.81%.
- The suite was run a second time (verbose): 3307 passed.
- The load-sensitive config-bounds and approval-qe tests did not fail in either run.
- check-licences: ok. prettier --check on the 7 changed files: clean. skip-integrity --skip-count 0: no findings, exit 0.

## Deviations
- The no-skip guards (f) to (j) are all added. R-078-2 covers committed non-canonical tampers only at line 1, as leading bytes. (g) covers a space after `{` on line 3, and (i) an appended line, so the overlap is partial and was kept.
- The tamper pairs are at checkChain level in chain.test.ts, with the line as the finding. They are not at write level.
- Not done in this round: C4-T12 (docs/commands.md, adopt section) and C2-T5b. Both wait until after batch 15.
- The text-mode escapes (escapeValue, escapeDocument) keep their loop, per ADR-0002 gf-arch54.
