---
id: 20261206T205414Z-uat-planner-observation-d9491484
kind: observation
by: uat-planner
at: 2026-12-06T20:54:14.941Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - UAT-CAP-017
  - CAP-123
  - FR-02
  - NFR-10
  - NFR-01
  - 8c06b4081623135b88150bbe7d73150a3e229587
  - 20261206T204342Z-qe-e2e-observation-9a5bb569
  - 20261206T204342Z-qe-e2e-observation-9df483c9
  - 20261206T204342Z-qe-e2e-observation-573e1584
  - 20261206T204801Z-security-nfr-decision-5f89c82a
  - 20261206T204805Z-security-nfr-observation-7855c858
  - 20261206T192559Z-orchestrator-decision-e38bebcc
  - 20261206T122019Z-compliance-officer-observation-aa257dc4
supersedes: 
seal: sha256:487f0d6793214722c4675956259d6735bb30444fbf94012c93e330d38198968f
---

UAT Planner, task cap-017-uat-pack, 2026-12-06. UAT-CAP-017: the owner acceptance pack for CAP-017 (`positions import`) at candidate 8c06b4081623135b88150bbe7d73150a3e229587 on grugops/ticket-to-pr-CAP-017 (cut from local main 43bc461). This is an artifact pointer, recorded as an observation because a scripted install has no gate stamp, so an artifact-ref is refused (Workflow 16 step 3, residual R-41-10).

## Pack
- Path: memory-bank/plans/uat/UAT-CAP-017.md. It is uncommitted, and it is the first file in memory-bank/plans/uat/: the earlier packs (CAP-014, CAP-021, CAP-122, CAP-035) were notes only.
- Accepting human: Olger Oeselg, owner. No agent signs.
- Owner time: about 45 minutes, made up of about 5 minutes of setup (npm ci and build) and about 40 minutes for 12 scenarios.

## What the owner runs
He runs it on a scratch book outside the repo (~/capdesk-uat-017). The book is built with `init` plus `instruments set` from examples/book at the SHA, with a `capdesk` wrapper on PATH over the candidate's dist. Every command passes `--as-of` explicitly (NFR-01).
- U1 setup.
- U2 dry run: nothing written.
- U3 the apply needs `--expect-head` and an approval: FLAG_MISSING, then APPROVAL_REQUIRED.
- U4 approved apply: one version and one commit; imports/540c14699881b059.csv equals the export byte for byte; origin has no file name.
- U5 account B added, A untouched.
- U6 stale head: HEAD_MOVED.
- U7 the same export again: NO_CHANGE, both modes.
- U8 a later export replaces only A, and the diff shows the new as_of.
- U9 refused import (unknown fund on line 5): exit 2 on the dry run and the apply; every row listed; add, map, draft and retry lines; 0 bytes changed.
- U10 the pasted retry line (plus `--book ../book`) repeats the refusal. The map line gives FLAG_UNKNOWN (interim, CAP-018). The draft is filled and `instruments set` applied; the retry then passes and the apply stores version 0004.
- U11 G-1: a file `-statement.csv` passed after `--`, and an account `-A`. Each retry line carries `./-statement.csv` or `'--account=-A'` and re-runs the same refusal, with no FLAG_VALUE_INVALID or FLAG_UNKNOWN.
- U12 G-2: a hand-added twin EQ-WORLD-A entry. Both the WRLU row and the owner's normal EQ-WORLD-A row give AMBIGUOUS_ID with the restore hint, OUT_OF_BAND_PENDING and no map line. The apply is refused by the scan (FILE_MODIFIED instruments.yaml). After `git checkout -- instruments.yaml`, the retry gives NO_CHANGE and doctor gives `no findings (7 ledger entries, 14 ledgered paths)`.

## Rehearsal (not a sign-off)
- I extracted every `sh` block of the pack verbatim and ran it with bash in a fresh scratchpad folder. The source came from `git archive` of the SHA, then npm ci and build; Node 26.12.1, npm 11.20.0, Linux.
- The script exited 0 in 6 s of command time. Every expected line, exit code, version id, file name and commit count (2 -> 7) in the pack was seen. The twin-entry refusals printed no `  map:` line.
- The engineer's and QE's worktrees were not touched. The scratch folders are under the session scratchpad.
- zsh was not run: UNKNOWN - verify.

## Criteria shown by a scenario
1, 2, 3, 4, 5, 12 (part), 25, 26 (origin), 30, 31 (diff), 33 (part), 36 and 37. The rest rest on QE 9a5bb569 and 9df483c9 (34/34 at 8c06b40, 8604/8604, 0 skipped) and on Security/NFR d3275519 and 5f89c82a.

## Entry criteria
All met:
- QE 9a5bb569, 9df483c9 and 573e1584;
- Security/NFR PASS_WITH_RISKS: d3275519 and c1743028, delta 5f89c82a and 7855c858;
- R-017-1 and R-017-2 accepted (e38bebcc);
- compliance aa257dc4.
