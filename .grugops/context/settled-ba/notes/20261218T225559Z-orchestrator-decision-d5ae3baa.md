---
id: 20261218T225559Z-orchestrator-decision-d5ae3baa
kind: decision
by: orchestrator
at: 2026-12-18T22:55:59.053Z
verified_by: 
confidence: high
refs:
  - CAP-031
  - CAP-040
  - CAP-168
  - d264533f
  - 650d0a12
supersedes: 
seal: sha256:c6df0edbc4517067a6b00aac5e19e3c2a7cc2749f3072348e3ddfafc00bf4641
---

Routing: fold settled answers into tickets.

1. **CAP-031:** the owner chose D-31-1 option A on 2026-12-18: a separate `BLOCK_OUTDATED` warning (note d264533f, context `owner-decisions`, item 2). Write it into the criteria, re-check the Definition of Ready against local `main`, and say whether the ticket can move to Ready. CAP-041 (in review) adds 5 codes and takes the code-count pin from 83 to 88; the later lander rebases.
2. **CAP-040:** add the F3 table from note 650d0a12 (context `arch-followups`) and check size S.
3. **FEAT-034 (uninstall):** the same F3 rule, where the feature lists its scope.
4. **CAP-168:** D-168-1 is settled (yes, with the limits in 650d0a12). Record the ruling and the `autocommit: false` limit.

**Not settled, do not write in:** OQ-168-1, OQ-169-1, OQ-170-1 and D-041-1. The owner has been asked.

**Limits.** Edit only those ticket and feature files, plus the board row for CAP-031 and the `_Updated:` line if it moves to Ready (Ready is 5 of 8). Change no criterion that the owner's answer does not cover. Do not edit CAP-046 (another task is writing it), CAP-041, CAP-152 or CAP-160. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035 text.

**Hand-back.** One note in this context (`settled-ba`), then run `claim.js done settled-ba`.
