---
id: 20261130T154650Z-software-engineer-decision-368b0ceb
kind: decision
by: software-engineer
at: 2026-11-30T15:46:50.784Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - CAP-009
  - ADR-0006
supersedes: 
seal: sha256:cdce644ee224a47dfe6cfb54461b654170490ae3e54f28ce2c03c8bd55e8e8e3
---

Software Engineer (senior), subtask cap-010-rework, follow-up on the Orchestrator ruling (b) for the one failing gate row in note 20261130T154134Z-software-engineer-decision-3d30e708. Branch grugops/ticket-to-pr-CAP-010, head f1fadf5 (parent 00d3ab2). One commit, test-only. Not pushed; main not touched; board and ticket not edited.

## Setup change (assertion unchanged)
test/core/policy/commands.test.ts, "setPolicy: a broken file named with the built id16 (A2, ADR-0006 gf-arch42) > apply". The arrange now calls `if (!dryRun) recordHandEdit(root, broken)` (test/helpers/book.ts, the CAP-009 helper that ledgers a hand edit, as in the positions tests). This runs after the broken file is written and before the snapshot. The dry-run row keeps the untracked file, because a read has no step 2a. The assertion is unchanged: ok false, errors exactly the single FILE_MODIFIED "the stored version does not match the id in its name" naming the file, data {}, snapshot unchanged. The ledgered file is not refused earlier for any other reason: step 2a passes it, and A2 refuses it.

## New row
Same describe: "apply, the file not in the ledger: step 2a refuses it with FILE_UNTRACKED before the A2 check, nothing written". Measured values, asserted exactly:
- errors [{code FILE_UNTRACKED, message "the entry is not in the ledger", file policy/0001-<id16>.yaml, hint "the core manages this location: record it with capdesk ledger adopt, or remove it"}]
- warnings [{code OUT_OF_BAND_PENDING, message "nothing was written: changes made outside capdesk are pending", hint "run capdesk doctor; record an allowed edit with capdesk ledger adopt <path>, or restore the path from git; then run the command again"}]
- ok false, data {}, snapshot equal to before.

## Mutant
In src/core/policy/commands.ts the A2 guard `!stored.ok && stored.errors[0].code !== "FILE_MISSING"` was changed to `(... as string) === "MUTANT_NEVER"`. The first plain-`false` try did not compile. Result: the A2 apply row fails at `expect(r.ok).toBe(false)` with received true, so without A2 the apply writes. The dry-run row also fails. The new step-2a row still passes. The source was restored with git checkout and the file then passed 22/22.

## Gate at f1fadf5
npm ci 0; lint 0; typecheck 0; build 0. vitest --coverage: 237 files, 5487 passed, 0 failed, 0 skipped, 0 todo; lines 98.76%. No timeout, so CAP-093 H3 did not need a re-run. check-licences ok. skip-integrity --skip-count 0: No findings.
