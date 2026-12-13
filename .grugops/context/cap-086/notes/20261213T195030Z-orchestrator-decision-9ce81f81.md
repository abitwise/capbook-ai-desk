---
id: 20261213T195030Z-orchestrator-decision-9ce81f81
kind: decision
by: orchestrator
at: 2026-12-13T19:50:30Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - cap086-qe
  - grugops/ticket-to-pr-CAP-086
supersedes: 
seal: sha256:cde2dbf4b8b67e0d444667053b25cab7dc7456d540428cb12f102ef1184eb202
---

Routing cap086-qe -> grugops-qe-e2e.

CAP-086 is In Review at cefeeb2b on `grugops/ticket-to-pr-CAP-086` (engineer notes 5c160a69, 5728c6f6, 8acad316, 0891a910). Verify against every acceptance criterion in `memory-bank/plans/tickets/CAP-086.md` and its Tech Lead plan. Put QE tests on a new branch `grugops/qe-CAP-086` cut from cefeeb2b, in your own worktree under /tmp.

Run limits (AGENTS.md): every vitest under `taskset -c 0`; single-file runs only. Integration batch 46 will hold the suite lock for its gate runs, so no full-suite run and no heavy-file run (HEAVY_TEST_FILES); state in your note that no QE full run was made. Never `git stash`, never push, never edit an existing merged test (if one must change, name it as an E-line for the owner, do not commit it).

Note the git-stash incident (repair note 0891a910): confirm the CAP-086 branch diff from its base holds only CAP-086 files.

Outcome: PASS/FAIL note with gaps; move the ticket In Review -> In Security/NFR (CURRENCY_MISMATCH, D-086-1, P-2, criterion 14 are for Security/NFR) or back to Ready for Dev on FAIL; Board-notes line; `node tools/grugops/claim.js done cap086-qe`.
