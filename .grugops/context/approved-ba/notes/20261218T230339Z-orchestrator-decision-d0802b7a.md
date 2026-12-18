---
id: 20261218T230339Z-orchestrator-decision-d0802b7a
kind: decision
by: orchestrator
at: 2026-12-18T23:03:39.964Z
verified_by: 
confidence: high
refs:
  - CAP-152
  - CAP-041
  - CAP-043
  - CAP-169
  - CAP-170
  - 923afe36
supersedes: 
seal: sha256:776f1658a5fb7a56862a3069aab6d2cff305032f1e9456290f4959ad71d93760
---

Routing: write the owner's answers of note 923afe36 (context `owner-decisions`) into the tickets. Each change below is owner-approved; make no other criterion change.

1. **CAP-152:** edits 1 to 5 exactly as note 92e7def0 (context `cap152-ba`) gives them, and in criterion 3 "byte-identical apart from the `builder N ms` time" for the `fixture:` lines.
2. **CAP-041, FEAT-001, FEAT-008:** the scope lines that note 816fef2f (context `cap041-arch2`) names for D-041-1 option A.
3. **CAP-043:** CAP-168 on the M0 exit list.
4. **CAP-170:** G1 counts as history, G2 is a documented limit; drop criterion 2.
5. **CAP-169:** drop criteria 2 and 4; add the kit naming rule of note 650d0a12 (context `arch-followups`).
6. **CAP-045 criterion 4:** `BLOCK_STALE` becomes `BLOCK_OUTDATED`, following D-31-1 option A (note d264533f). Check that only the name changes; if the meaning does too, report it and leave the criterion.
7. **CAP-031:** one dependency line: CAP-046 lands first, and CAP-031 is planned against 10 block kinds, not 7 (note 56dab4a4, context `cap046-tl`).

**Limits.** Edit only those files. Do not move the board, do not commit, and leave the uncommitted `AGENTS.md` and ADR-0035 text.

**Hand-back.** One note in this context (`approved-ba`) with each change, then run `claim.js done approved-ba`.
