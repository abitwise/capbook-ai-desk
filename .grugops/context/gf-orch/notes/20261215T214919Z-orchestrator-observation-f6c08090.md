---
id: 20261215T214919Z-orchestrator-observation-f6c08090
kind: observation
by: orchestrator
at: 2026-12-15T21:49:19.656Z
verified_by: 
confidence: high
refs:
  - run:49644432890
  - 78fa2d03
  - CAP-112
  - CAP-144
  - CAP-158
  - CAP-159
supersedes: 
seal: sha256:85f0dbd890aaae6cd79a53b46d04890078b3043ea6b0033159ec05d4a4eeefd6
---

# PR #1 merged; hosted CI green on GitHub main; 12 tickets closed

The owner merged pull request #1 (merge commit 78fa2d03, 2026-12-15T20:51:19Z). Hosted run 49644432890 on 78fa2d03 is green: ubuntu 9603/9603 and macOS 9603/9603 in 384 files, and the totals job agrees. The pull request run 49632662945 was green on both legs too.

**Closed to Done:** CAP-023, CAP-060, CAP-083, CAP-086, CAP-090, CAP-091, CAP-112, CAP-128, CAP-133, CAP-136, CAP-145, CAP-146. Each has the owner's acceptance on record. The CAP-023 heap probe (R-023-1) was met before batch 48 (observation 192ba3c1).

**Branches:** on the owner's explicit instruction, the 29 merged branches (the 12 tickets, CI47 and batches 47 to 49) and their worktrees were deleted with `git branch -d` while the hosted run was still going, before the tickets moved to Done. None was refused. The owner deleted `grugops/pr-01` on GitHub.

**Timeout survey** (`scripts/survey-timeouts.mjs`, threshold 2500 ms):
- The parse count check reports MISMATCH on both legs, 4 unplaced lines each, all from one title that spans log lines. This is the known CAP-159 defect.
- ubuntu: 67 light rows, 0 UNDECLARED, 1 AMBIGUOUS.
- macOS: 170 light rows, 26 UNDECLARED, 1 AMBIGUOUS. Three of the 26 are declared on the CAP-144 or CAP-158 branch. **23 are in no ticket.** The slowest took 4811 ms of the 5000 ms default, so a hosted macOS run could time out on it.

The 23 (file, time, title):

- `test/cli/approval-qe.test.ts` 2937ms: QE: unusable instructions are no approval (ADR-0012 gf-arch20 ruling 2) > U+00A0, U+0085 and U+2028 alone count as text, not blank, and are stored verbatim
- `test/cli/compute.test.ts` 2529ms: usage > --as-of 2026-02-30 is AS_OF_INVALID
- `test/cli/compute.test.ts` 2579ms: criterion 6: the unlabelled excess > true, excess 0.01: exactly one cash_excess breach and the same single warning
- `test/cli/compute.test.ts` 2713ms: text mode > criterion 28: a target-0 sleeve, a sleeve named Cash (no sleeve) and the fixed line at 0.00
- `test/cli/compute.test.ts` 2835ms: criterion 30: which prices files are read > prices/ removed by hand: exit 0, no error, every holding PRICE_NEVER
- `test/cli/compute.test.ts` 3089ms: criterion 16: a pure read > --profile readonly gives the same data; a hand edit of strategy.md only adds its warning
- `test/cli/compute.test.ts` 3116ms: text mode > criterion 4: neither output contains Excludes; ids are quoted; the breach line names its sleeve
- `test/cli/compute.test.ts` 3268ms: criterion 30: which prices files are read > a prices/ that cannot be listed: exit 2, exactly 1 FILE_MODIFIED file prices
- `test/cli/compute.test.ts` 3349ms: usage > --approval is APPROVAL_NOT_APPLICABLE
- `test/cli/compute.test.ts` 3431ms: the read order: the first fault is the only error > a damaged policy version and a damaged prices file give only the policy FILE_MODIFIED
- `test/cli/compute.test.ts` 3676ms: usage > a positional is ARGUMENT_UNEXPECTED
- `test/cli/compute.test.ts` 4091ms: SA-Q77: a hand-edited instruments.yaml > names a sleeve the policy lacks: the instrument is in no_sleeve, never INTERNAL_ERROR
- `test/cli/compute.test.ts` 4811ms: SA-Q77: a hand-edited instruments.yaml > drops a held instrument: the instrument is in no_sleeve, never INTERNAL_ERROR
- `test/cli/doctor.test.ts` 2540ms: CAP-008 doctor: the gate and containment > S1 trigger 4: a mode-000 directory whose name holds LF is escaped the same way
- `test/cli/doctor.test.ts` 2842ms: CAP-008 doctor: the gate and containment > doctor never creates or removes the lock or the guard
- `test/cli/doctor.test.ts` 2927ms: CAP-008 doctor: the gate and containment > --book at a directory without a ledger gives NOT_A_BOOK; --profile readonly runs; --approval is not applicable
- `test/cli/doctor.test.ts` 3150ms: CAP-008 doctor: the install list shape (R2, gf-arch37) > a listed path that is not a regular file is INSTALL_DRIFT naming it
- `test/cli/doctor.test.ts` 3779ms: CAP-008 doctor: the gate and containment > S1 trigger 4: a forged ledger path holding LF is escaped, one capdesk: line per error, none forged
- `test/cli/positions-import-rules.test.ts` 3074ms: criterion 31: AS_OF_BEFORE_HEAD against the account's own as_of > an earlier as-of is exactly 1 AS_OF_BEFORE_HEAD on the dry run and the apply
- `test/cli/positions-import.test.ts` 2593ms: criteria 1 and 2: one unmapped row, apply and dry run > criterion 2: the dry run gives the same errors and unmapped entries as the apply
- `test/cli/positions-import.test.ts` 2847ms: criterion 4: HEAD_MOVED > an apply with the old head after the head moved exits 2 and changes nothing
- `test/cli/positions-import.test.ts` 4064ms: criterion 3: a scoped apply > replaces A's rows, keeps B byte-identical, stores the raw file once and records the approval
- `test/cli/run-seams.test.ts` 2544ms: criteria 7 and 13: a missing head reads nothing under policy/, positions/ or prices/ > criterion 13: one head alone: the command reads under policy/, positions/ and prices/ only what the scan reads
