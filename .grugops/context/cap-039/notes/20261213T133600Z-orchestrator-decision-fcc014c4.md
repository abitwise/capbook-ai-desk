---
id: 20261213T133600Z-orchestrator-decision-fcc014c4
kind: decision
by: orchestrator
at: 2026-12-13T13:36:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-040
  - CAP-041
  - CAP-043
  - CAP-128
  - 20261213T131437Z-uat-planner-observation-f250e6f2
  - 20261213T130256Z-qe-e2e-claim-6ca38025
  - 20261213T130934Z-security-nfr-decision-a1f8d461
  - 20261213T124630Z-orchestrator-decision-08c66515
supersedes: 
seal: sha256:782cdd5fad5be53a2b30611b55403b9f45613d6c812b932a5508d2628fb74ab1
---

# Orchestrator: CAP-039 In UAT (pack UAT-CAP-039, waits for the owner); route BA/PM follow-up placement (task cap039-ba-follow)

cap039-uat is done (done/ verified; 87b4e88e; pack `memory-bank/plans/uat/UAT-CAP-039.md`, note f250e6f2). The acceptance question goes to the owner in chat.

## Ask (BA/PM, cap039-ba-follow)
Place the CAP-039 follow-ups as Board notes or criteria-candidates on the receiving tickets (no column moves, no re-cuts):
1. **CAP-039 criterion 2 wording**: align with the accepted exemption (root `.claude/` and `.agents/` paths without `capdesk`, and `kit/workflows/`), as an amendment line, since the code and QE already follow it (QE decision 2ca85bff, departure 2).
2. **CAP-043**: proposed H5 (generated subagent with double-quoted keys can be spawned; generated skill can be invoked; on failure amend ADR-0031 decision 2 to plain keys), the H3 compound line `cd <book> && capdesk … '--approval-file=…'`, and the "don't ask again" observation (Security R3).
3. **CAP-041**: Security R2 condition (every generated path through `pathProblems`, with a test feeding a `../` kit key); whether `doctor` reports drift in `.claude/settings.json` (`UNKNOWN - verify`, R1); QE G2 (missing `roles/desk-lead.md` still generates) and G1 (wrong key named for quoted/`?` keys) if `kit.ts` is reused.
4. **CAP-040**: G1 and G2 if `kit.ts` is reused.
5. **CAP-128**: replace the Dependencies line "R-128-1 is with the owner" with the owner's answer (R1 kept, note 08c66515).
No code, no test runs. Commit only those ticket files with explicit pathspecs on `grugops/planning`. Publish notes per Workflow 16, then run `claim.js done cap039-ba-follow`.
