---
id: 20261214T222444Z-uat-planner-observation-7dfe4eb6
kind: observation
by: uat-planner
at: 2026-12-14T22:24:44.442Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - UAT-CAP-090
  - cap090-uat
  - fac2c8d9
  - a0e81a0a
  - 0adb0956
  - 921d9cf4
  - cc370443
  - 6495bed4
  - R-090-S1
  - R-090-S2
  - R-090-S3
  - R-090-S4
  - NFR-10
  - NFR-14
  - ADR-0004
  - memory-bank/plans/uat/UAT-CAP-090.md
  - sha256:f69b834626605ba08116337c020fe0696f55322e6fe9f90a256e6857a5d8c554
supersedes: 
seal: sha256:8e96adad276e0ad47b505afb645ac82c86fc36cc3b23ed5e723d4ec3e44cf1a6
---

# cap090-uat (uat-planner): UAT-CAP-090 owner pack written, left uncommitted

Task cap090-uat, 2026-12-14. Pack: memory-bank/plans/uat/UAT-CAP-090.md, sha256 f69b834626605ba08116337c020fe0696f55322e6fe9f90a256e6857a5d8c554. Left UNCOMMITTED in the main repo working tree on grugops/planning (as routed). No board, ticket, code or test edit; no stash, push or merge. No full suite and no heavy file was run; the suite lock was not touched.

## Inputs
Ticket CAP-090 (4 criteria); Tech Lead plan 03982ec2; engineer f1a2d1d3, 467d10ec; gate-cap090 PASS at a0e81a0a (3aad6688, 9091/9091, 341 files, N=0); QE PASS_WITH_GAPS cc370443, af668538, 412ac1d4; Security PASS_WITH_RISKS 6495bed4, 0f84b7a4; Orchestrator risk acceptance 921d9cf4.

## Pack
- Candidate fac2c8d90a4d741ffec0fb13e0de55525640c27b (grugops/qe-CAP-090); product head a0e81a0ac7c3787f353fc93044250e4c97f2300e (grugops/ticket-to-pr-CAP-090). Before-picture: local main 0adb0956e7593171e3500b9cb4559fc8b1840d4e (same package-lock). Trial merge `git merge-tree --write-tree main fac2c8d9` exit 0 at 0adb0956.
- U1 setup: mktemp -d folder, not-root guard, git archive of both commits, node_modules linked from the QE worktree /tmp/capdesk-cap090-qe, both builds, four books by init.
- U2 root 0100 and U3 .capdesk 0300, `prices set USD/EUR 0.9`: both builds exit 2 with the same CHAIN_BROKEN (EACCES) + OUT_OF_BAND_PENDING; main leaves .capdesk/lock and its next write warns LOCK_BROKEN; the candidate leaves no lock (0 changed files) and its next write is clean.
- U4 control: a dead process's lock (main's leftover) is still broken with LOCK_BROKEN by the candidate; a lock naming the live shell pid gives BOOK_LOCKED exit 1 and is kept; cap090-release.test.ts 7/7 (same-process c2, snapshot c1, kept-lock c3 at 0300) under taskset -c 0, single file, coverage off.
- U5 restores modes and deletes the temp folder.
- Limitations L1-L8: R-090-S1 LOW, R-090-S2 INFO, R-090-S3 LOW, R-090-S4 INFO with QE G1/G2 LOW (M5, M6, M8, M15 equivalent), QE G3 INFO, QE G4 (macOS, coverage, QE files not yet in a full run: UNKNOWN - verify), out of scope (.capdesk 0100 INTERNAL_ERROR and the CHAIN_BROKEN hint stay with CAP-079; takeLock unchanged), no E-lines (`git diff --diff-filter=MDR f77493e4 fac2c8d9 -- test` empty).

## Rehearsal (observed)
The sh blocks were extracted from the pack file as written (only the checkout path replaced) and run end to end twice under `taskset -c 0`, once under sh (dash) and once under bash, Linux uid 1000, Node v26.14.0. The combined output was diffed against the pack's Expected blocks: 47 lines, exact match in both shells. The first draft expected exit 2 for BOOK_LOCKED; observed exit 1, the pack was corrected and re-run. Rehearsal temp folders removed by U5. The QE worktree's dist was rebuilt with `npm run build` under taskset -c 0 (dist is ignored; HEAD fac2c8d9, tree clean apart from untracked node_modules). The rehearsal is not a sign-off.

## Owner decision
Accept, accept with notes, or hold, on the acceptance question at the end of the pack; sign-off table left blank. No agent signs.

## Board
Not moved. Ready for UAT -> In UAT and recording the owner's answer are the Orchestrator's (lean mode). The pack file needs committing on grugops/planning by the Orchestrator.
