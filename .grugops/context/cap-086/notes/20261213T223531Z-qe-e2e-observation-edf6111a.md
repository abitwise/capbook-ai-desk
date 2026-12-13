---
id: 20261213T223531Z-qe-e2e-observation-edf6111a
kind: observation
by: qe-e2e
at: 2026-12-13T22:35:31.183Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - UAT-CAP-086
  - cap086-qe2
  - 20374b11
  - 3999d4f3
  - 39721050
  - commit:58c767fe
  - commit:e79ff211
  - branch:grugops/qe-CAP-086
supersedes: 
seal: sha256:cb6d0d48056e92fb8e6978218f32fb6563c82afba0ab6cb22fa537bc5c14b6d2
---

# QE (cap086-qe2): CAP-086 delta check of the L10 + F-1 docs fix, candidate e79ff211 - PASS

Routed by Orchestrator 20374b11; change from engineer note 3999d4f3; owner decision 39721050.

## Diff check
- `git diff 10a71871 e79ff211`: 1 file, `docs/commands.md`, 2 insertions, 2 deletions. Exactly the 2 routed lines.
- L10: the `ledger adopt` "Accepted:" sentence now reads `the rows above), and `, matching base `0e3cab54` (`git show 0e3cab54:docs/commands.md`). At e79ff211, `grep -c 'the rows above), and '` = 1 and `grep -c 'the rows above),,'` = 0.
- F-1: under `instruments set`, after "... and nothing is deleted.", the sentence "Replacing an entry may change its `currency`. Recorded closes keep the currency they were written in." is verbatim per 39721050 (grep count 1).
- `git diff --stat 10a71871 e79ff211 -- src examples test package.json vitest.config.ts`: empty. The E-1..E-10 diff stat at 58c767fe is unchanged (9 files, +128 -57).

## Tests (Node v26.14.0, worktree /tmp/capdesk-cap086-qe at e79ff211, each `taskset -c 0 npx vitest run <file>`, none on HEAVY_TEST_FILES, no full or heavy run: CAP-128 holds the suite lock)
- test/cli/cap086-qe.test.ts 23/23, plus the 15 files that read docs/commands.md: approval-surrogate-qe 14, cap009-qe 11, cap010-qe3 6, cap086-hints 11, cap097-docs 8, cap105-hints 17, cap105-qe 30, cap107-chain-hint 14, cap107-replace-refs 3, cap116-docs 3, commit-check 6, contract-qe 9, positions-import 63, codes 18, escape-source 11. 16 files, all exit 0, 247/247, 0 skipped.
- The pack's optional 3 CAP-086 files: cap086-adopt-prices 27, cap086-seam-timeout 4, core/book/adopt-prices 45. 76/76, exit 0.

## Trial merges (git merge-tree --write-tree, no worktree touched)
- e79ff211 with local main 13df09c3 (batch 46 633230d0 now in main), CAP-128 head 3f113aeb, CAP-023 d6702c50, batch-46 633230d0: all exit 0, no conflict.

## UAT pack changes (memory-bank/plans/uat/UAT-CAP-086.md, in place)
- Candidate e79ff211 / product head 58c767fe (full shas) in the header, U1 `git archive`, the E-file diff commands and the owner question; a "Candidate update" bullet explains the move from 10a71871/cefeeb2b.
- Rehearsal line: scenarios rehearsed at 10a71871, not re-run end to end at e79ff211 (code identical); U13 docs greps checked against the file at e79ff211.
- U13: title, the `,,` grep replaced by two greps (L10 fixed wording, F-1 sentence), expected `1` `1`, judging text updated. No other scenario changed.
- L3: F-1 approved; sentence in this candidate; ADR-0009 pointer applied by the Architect on grugops/planning, not yet applied when checked. L6 notes the full runs predate 58c767fe. L10 marked fixed (QE-checked). Before-merge 4 to 6 updated with the re-checked trial merges (batch 46 landed); item 8 met. Checklist, owner question and sign-off table row L10 updated.

## Not checked
- U1 to U13 not re-run end to end at e79ff211 (docs-only delta). No full suite; no hosted CI (still for the integration batch, L6). `npx prettier --check docs/commands.md` not re-run (engineer: pre-existing table-width warnings, unchanged).

Result: PASS. CAP-086 stays In UAT; candidate e79ff211 awaits the owner's answer and the E-1..E-10 signature.
