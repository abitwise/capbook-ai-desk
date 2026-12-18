---
id: 20261218T214312Z-ba-pm-observation-92e7def0
kind: observation
by: ba-pm
at: 2026-12-18T21:43:12.384Z
verified_by: 
confidence: high
refs:
  - CAP-152
  - CAP-150
  - NFR-15
  - 465f445d
  - 60144f04
  - a640c041
  - d4c6fd9f
  - a1eb1fcd
supersedes: 
seal: sha256:f482d49d40eca52187545a17682250afe21b9fd600a3c003cd72a1cb5b6bac98
---

CAP-152 wording corrections, DRAFT for the owner. Nothing is applied: ticket, board and all other files are unedited. Text checked against `memory-bank/plans/tickets/CAP-152.md` as of b0452ccc.

## Summary for the owner
1. These edits correct references in the CAP-152 ticket. No test, code or limit changes, and the 46 s saving target stays.
2. Base: the ticket compares against an old commit (aadbce40). The work was cut from, and measured against, 0bf5db89. The text should say so.
3. Fault check: the ticket adds 1,000,000 to a count to prove the test notices. For one test (prices-heap case 2) that is too small to notice, before or after this change. The text would use 10,000,000 there.
4. **Item 3 is the one edit that makes a criterion easier to pass**: that one test only has to catch a larger error. The test itself is not weakened.
5. Full-run time: compare with batch 52 (2172 s), not batch 53 (2364 s). Batch 52 ran exactly this ticket's base code. The number is recorded only; it cannot pass or fail the ticket.
6. Question: do you approve edits 1 to 5 as written? BA/PM recommends yes.

## Edits (exact text)

### Edit 1: the definition of "Base" (line 58). Serves criteria 1 to 5
Before:
> "Base" is a throwaway worktree at aadbce40 (`git worktree add`, never `git stash`), built with `npm ci` and `npm run build`.

After:
> "Base" is a throwaway worktree at 0bf5db89, the branch's merge base with local `main` (`git worktree add`, never `git stash`), built with `npm ci` and `npm run build`.

**Reference only.** The candidate is still compared with the commit it was cut from. No threshold or count changes. Criteria 1 and 3 do not contain the hash themselves; they say "base", so this one edit corrects both.
Evidence: `git merge-base main grugops/ticket-to-pr-CAP-152` is 0bf5db89. `src/` differs between aadbce40 and 0bf5db89 (for example `src/cli/commands.ts`, `src/core/instruments/master.ts`), so the old base would mix product changes into the comparison (a640c041).

### Edit 2: criterion 6 (line 87)
Before:
> **Given** `git diff aadbce40 -- test src scripts vitest.config.ts package.json package-lock.json .github` at the candidate

After:
> **Given** `git diff 0bf5db89 -- test src scripts vitest.config.ts package.json package-lock.json .github` at the candidate

**Reference only, but it decides the result.** Read literally, the old command cannot pass: at ea8050cf it lists 126 files, nearly all from other tickets. With 0bf5db89 it lists exactly the 4 files. The demand ("only the 4 files above change") is the same.

### Edit 3: assumptions A1 and A2 (lines 37 and 38)
A1 before:
> - (A1) Base is local `main` **aadbce40**. Its code tree equals batch 47's `eb430dec` (`git diff eb430dec aadbce40 -- src test scripts vitest.config.ts package.json package-lock.json` is empty). So batch 47's per-file times are the base.

A1 after:
> - (A1) Base is **0bf5db89**, the branch's merge base with local `main`. Its code tree equals batch 52's `3b73ece3` (`git diff 3b73ece3 0bf5db89 -- src test scripts vitest.config.ts package.json package-lock.json` is empty). So batch 52's per-file times are the base: 165.5, 77.2, 61.1 and 270.7 s (574.5 s). The table under Problem keeps batch 47's times, which the estimates were made from.

A2 before:
> - (A2) The 4 files, `test/helpers/` and `vitest.config.ts` are byte-identical between the plan's base f77493e4 and aadbce40 (BA/PM checked with `git diff --stat`, empty). So the note's line numbers hold at aadbce40.

A2 after:
> - (A2) The 4 files are byte-identical between the plan's base f77493e4 and 0bf5db89 (BA/PM checked with `git diff --stat`, empty). So the note's line numbers hold at 0bf5db89. `test/helpers/` gained 4 new files, which the 4 test files do not import, and `vitest.config.ts` changed; neither touches the plan (note a640c041).

**Reference only; assumptions, not criteria.** Swapping only the hash in A2 would make it false, because `test/helpers/` and `vitest.config.ts` did change between aadbce40 and 0bf5db89.

### Edit 4: criterion 5, first bullet (line 83)
Before:
> - a temporary edit that makes a builder child report its master count plus 1000000 turns its expect red;

After:
> - a temporary edit that makes a builder child report its master count plus 1000000 turns its expect red. In `prices-heap.test.ts` case 2 the edit adds 10000000 instead: that master count is 135181556, which is 8997644 under `PARSE_WORK_MAX`, so plus 1000000 stays inside the bound at base and candidate alike;

**Changes what the criterion demands, and makes it easier to pass for this one count**: the fault is ten times larger. The test's sensitivity is the same as at base, because the bound and the count are unchanged. The other counts keep + 1000000; do not replace the number everywhere, as the ticket's 2026-12-18 board note suggests.
Evidence: bound 144179200 (`src/core/model/yaml.ts` line 82). 135181556 + 1000000 = 136181556, inside the bound. The engineer's saved logs show red for instruments-heap criterion 16 (+ 1000000: 145178891), prices-heap case 2 (+ 10000000: 145181556), and two counts that are not master counts: prices-heap case 1 and positions-diff-heap (both + 1000000).
If the owner says no: "a builder child" can be read as one child being enough, and instruments-heap criterion 16 then already meets the old text. Case 2 would stay a known insensitivity that predates this ticket.

### Edit 5: criterion 7, second bullet (line 95)
Before:
> its wall time is recorded against the base (2358.70 s, or the Part A candidate's if CAP-151 merged first; recorded, not asserted);

After:
> its wall time is recorded against the base (2172 s, batch 52's T2 on the base's code; recorded, not asserted);

**Reference only**; no pass or fail hangs on it. CAP-151 did merge first, so the old text points to CAP-151's own gate run, not to 2358.70 s. That run took 2071.40 s (`gate-gate-cap151/vitest.log`: 365 files, 9396 tests). 2172 s is therefore about 100 s more lenient as a comparison figure. It is the fairer one: batch 52 ran the base's 413 files and 10303 tests.

**Batch 52 or batch 53? Use batch 52.**
- Note d4c6fd9f does not give batch 53's wall. The gate log does: 2363.67 s (`gate-batch53/vitest.log`; 2364 s in `gate-batch53.out`). Both are in session scratch /tmp/claude-1000/s/504679386370/scratchpad/gate/, so the figure is not yet in any durable note except this one.
- Batch 52's code equals 0bf5db89 (empty diff). Batch 53 adds CAP-148 and CAP-166, which this branch does not contain.
- Batch 53 is 192 s slower. Two files account for 160 s of that: positions-import-heap 357.8 s against 270.7 s, and render-heap 232.2 s against 159.3 s. The cause is UNKNOWN - verify. The engineer's base run of positions-import-heap (275.30 s) agrees with batch 52.
- Using 2364 s would make this ticket's saving look about 190 s larger than it is.

## Outside the routed points (no text proposed; for the Orchestrator)
- **Criterion 7, "one gate-form full run".** A T1 leaves out the calibration files (541 s at batch 52), so setting a T1 wall of about 1550 s beside 2172 s would overstate the saving. Either record the excluded files' 541 s next to it, or take the figure from the batch T2. Whether a T1 counts as the "full run" is not settled by the ticket text.
- **Criterion 3, "every `fixture: …` line is byte-identical".** The two positions-import-heap lines end in `builder N ms`, a timing that differs on every run (17805/17852 and 151334/153245 ms). The bytes, counts, entries and rows the criterion names are identical; I diffed the saved logs. Read literally, the whole line is not. If the owner is asked once, this could be asked too: "byte-identical apart from the `builder N ms` time".
- Line 152 (Tech Lead plan, "Base: aadbce40") is the Tech Lead's and is already superseded by the 2026-12-18 update in the ticket. I left it out.
- If the branch takes in a newer `main` before merge, the merge base moves and edits 1 to 3 need the new hash.

Checked by reading git, notes and saved logs only; no test was run.
