---
id: 20261129T174930Z-software-engineer-decision-37ea6a51
kind: decision
by: software-engineer
at: 2026-11-29T17:49:30.930Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - CAP-012
supersedes: 
seal: sha256:d173b052dc6543360a973c5562bf291fffedff86b3350303f1fb5c8ed861c89e
---

Software Engineer (senior), subtask cap-072-dev2. Implements Tech Lead re-plan 20261129T174353Z-tech-lead-decision-a8d080a8 (T1-T5 + gate) for Security F-1 under pair condition M4 (20261129T173833Z-security-nfr-decision-4f838a18). Branch grugops/ticket-to-pr-CAP-072, not pushed, not merged. Board, tickets and queue not edited.

## T1 merge
- Pre-checks: grugops/ticket-to-pr-CAP-012 = 105f7f097a9bf6e380ff458e425fcb5a974d8059, HEAD = b12c8e9a8ceebf7cc87bf1fbfffbc5fbfb271569.
- `git merge --no-ff grugops/ticket-to-pr-CAP-012` with the plan's message: no conflict. Merge commit b5b1f1893b3def6d337d1a30c5b7505684a62275, parents b12c8e9 / 105f7f0, tree c42817437a27902fd122b7d231521181497d4787 (equals the merge-tree result). No other change in it.
- Baseline on b5b1f18 (npm ci, then `vitest run --coverage` + json): 2281 total, 2281 passed, 0 failed, skips N0 = 0 (pending 0, todo 0). Coverage passed: statements 97.7%, branches 93.88%, functions 100%, lines 98.41%.

## Commits after the merge
- 6c91658 fix(core): read the ledger entry back before the first write; refuse an unpaired surrogate in --approval (CAP-072 M4). Six files:
  - src/core/book/writer.ts (T2). readsBack helper above writeChangeSet. The entry is built from the sorted order after checkChanges and readLedger. A fixed TypeError "writeChangeSet: the ledger entry would not read back; nothing was written" is thrown before the step 4 loop. The loop only writes or removes, and the same entry is appended after it. The doc comment adds the M4 line and the init/applyChanges/applyChangesOrUnchanged caller line. No change to makeEntry, appendEntry, parseLedger or checkChanges.
  - src/core/book/approval.ts (T3). In the text branch, the `isWellFormed()` test comes before the blank test and gives required("the approval holds an unpaired surrogate", { field: "approval" }) with the default hint. The doc comment's order line is updated.
  - docs/commands.md (T4). The two lines exactly as the plan gives them.
  - Tests (T5): test/core/book/writer-roundtrip.test.ts (W1-W6), test/core/book/approval-surrogate.test.ts (A1 x4, A2), test/cli/approval-surrogate.test.ts (C1-C3). Every surrogate is built with String.fromCharCode, and the pair with String.fromCodePoint(0x1f600). There is no raw character and no \u escape.

## Red first (on the merge commit, the 3 test files added, src unchanged)
11 failed, 3 passed:
- W1-W5: "expected function to throw an error, but it didn't".
- A1 (all 4 cases): returned { ok: true, ... }.
- C1 and C2: "expected +0 to be 2".
- W6, A2 and C3 passed, as the plan expects.
After T2 and T3: 14/14 passed.

## Test integrity
- `git diff --name-status b5b1f18..HEAD -- test` lists exactly A test/cli/approval-surrogate.test.ts, A test/core/book/approval-surrogate.test.ts and A test/core/book/writer-roundtrip.test.ts.
- `git diff --quiet b5b1f18 HEAD -- test/core/positions test/helpers` exits 0.
- Against main 58227f0, the only modified tests are config.test.ts and codes.test.ts (both from CAP-012's 105f7f0, its own change) and positions/version.test.ts (T6 98d30fd, the only declared CAP-072 change).
- No skip was added, and no existing test was edited.

## Gate on head 6c91658
- npm ci 0; npm run lint 0; npm run typecheck 0; npm run build 0.
- Full suite once (`vitest run --coverage` + json): 2295 total, 2294 passed, 1 failed, 0 pending, 0 todo (2281 + 14 new). The one failure is a timeout under load: test/cli/approval-qe.test.ts "exactly 1048576 bytes of valid UTF-8 is accepted and stored verbatim", TestTimeoutError at 5000 ms. The machine load average was 6.8, with another engineer's suite running. Run alone: passed in 1285 ms. In the baseline full run it took 2682 ms.
- Coverage threshold on the final head: UNKNOWN - verify. Vitest printed no coverage report because the run had a failure, and I did not run the suite a third time.
- node scripts/check-licences.mjs: ok.
- prettier --check on the 6 changed files: clean.
- skip-integrity --skip-count 0: No findings. N = 0 equals N0 = 0.

## Deviation / finding (INFO, perf)
The read-back adds one more entryLine (canonicalJson) per write, because appendEntry builds the line again and the plan forbids changing appendEntry. Measured on the built dist with a 1 MiB approval instruction, Node 26, unloaded:
- makeEntry about 375 ms;
- entryLine about 380 ms;
- parseLedger about 1 ms.
So a 1 MiB gated write now pays about 380 ms more. The cost is linear and small for normal entries. This is the likely reason the 1 MiB test now crosses 5 s under heavy load.

Two options if it matters, both outside this plan:
- pass the checked line to appendEntry, which changes appendEntry;
- speed up canonicalJson for long strings.

No other deviation: the code, messages, placement and tests are as planned.

Not checked: the coverage threshold on the final head (see above), Node 24 and macOS.
