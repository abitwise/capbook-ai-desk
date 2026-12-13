---
id: 20261213T131437Z-uat-planner-observation-f250e6f2
kind: observation
by: uat-planner
at: 2026-12-13T13:14:37.780Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - UAT-CAP-039
  - memory-bank/plans/uat/UAT-CAP-039.md
  - memory-bank/plans/tickets/CAP-039.md
  - commit:1e36a425
  - commit:9beae704
  - branch:grugops/qe-CAP-039
  - branch:grugops/ticket-to-pr-CAP-039
  - ADR-0031
  - ADR-0005
  - ADR-0012
  - NFR-01
  - NFR-02
  - NFR-09
  - CAP-041
  - CAP-043
  - CAP-136
  - 20261213T132800Z-orchestrator-decision-15c84b06
  - 20261213T130934Z-security-nfr-decision-a1f8d461
  - 20261213T130917Z-security-nfr-observation-ad8cd6fe
  - 20261213T130302Z-qe-e2e-decision-2ca85bff
  - 20261213T130256Z-qe-e2e-claim-6ca38025
  - 20261213T154500Z-orchestrator-decision-1606978b
supersedes: 
seal: sha256:7c11909d0c9fa41d4f6c23a19af2f59359ef74d0cefebacf5ee349a3cac94b0c
---

# UAT-CAP-039 pack written: memory-bank/plans/uat/UAT-CAP-039.md (candidate 1e36a425); Ready for UAT -> In UAT

UAT Planner, task cap039-uat, 2026-12-13. Brief: Orchestrator 15c84b06. Modelled on UAT-CAP-022. Accepting human: the owner, Olger Oeselg. No agent signs it.

- Candidate: 1e36a42598b01719733d8543ae37dc912cd554e6 on grugops/qe-CAP-039. It holds product commit 9beae704903a3386a6013f2e16888ea6af598f9c (grugops/ticket-to-pr-CAP-039) and adds only test/core/adapters/claude-code-qe.test.ts. All bytes read in the pack come from 9beae704.
- Owner time: about 20 minutes, read-only; no build, no install, no capdesk command (no command writes adapter files until CAP-041).
- Data: the repository's own kit at 9beae704 (charter, 5 roles, passive-core preset). Scratch folder ~/capdesk-uat-039 holds one copy of the golden file.
- Scenarios and criteria:
  - U1 setup and file list: 34870 bytes, 16 records (8 kit copies, 5 agents, settings, AGENTS.md, CLAUDE.md), no skill file (kit has no workflows), no instruction-file name under .capdesk/, no capabilit path (1, 4, 10);
  - U2 AGENTS.md: the 13 W-1 lines, 2 comment lines, `capdesk:` only in the markers; owner judges the wording (5, 10, 11);
  - U3 CLAUDE.md is `@AGENTS.md` (scope);
  - U4 settings.json exact bytes; the 8 asking and 8 non-asking lines shown as a table for the owner's business judgement (3);
  - U5 5 agents, each description equal to the role's job, pointer-only body (7);
  - U6 the 8 kit copies byte-identical to kit/ at 9beae704 (scope, 1).
- On engineer/QE evidence only: 1 (determinism, shuffled input), 2 (repo scan; test exempts kit/workflows and non-capdesk root .claude/.agents, criterion text not yet reworded), 6, 8, 9. Optional owner step: the three CAP-039 test files, single-file under taskset/timeout; not run by the UAT Planner, counts are the engineer's and QE's (52, 47, 38).
- Limitations L1-L10: L1 live harness unverified (CAP-043 preflight H1-H4 plus interactive check; R3 compound line in H3 and the "don't ask again" observation, not yet on CAP-043); L2 double-quoted keys (G4, proposed H5, not yet on CAP-043); L3 R1 speed bump; L4 `-p`/dontAsk deny approved writes (fail closed); L5 R2/G3 paths, CAP-041 condition; L6 R4 tools inherited; L7 accepted over-ask; L8 description may invite auto-delegation; L9 G1/G2/G5/G6; L10 full gate and coverage not run.
- Before merge (separate from the UAT answer): owner's answer; full gate twice in the integration batch, green, 0 skipped; CAP-136 merge-order condition (1606978b): CAP-136 is Ready and unbuilt, so if CAP-039 merges first it carries nothing, else CAP-039 adds its names to the CAP-136 test before merge with a QE delta check; base drift (cut from f891394a; local main 60aa1abb has no src/test/kit/package.json change since; at merge UNKNOWN - verify); hosted CI green before Done, then branch delete. No test edit to sign.
- Rollback: rm -rf ~/capdesk-uat-039. Product: 6 new files, no caller; revert the merge commit; no book holds these files until CAP-041.
- Acceptance question (verbatim in the pack): "Olger, do you accept CAP-039 (adapter generator core and Claude Code adapter) at candidate 1e36a42598b01719733d8543ae37dc912cd554e6 on grugops/qe-CAP-039 (product commit 9beae704903a3386a6013f2e16888ea6af598f9c on grugops/ticket-to-pr-CAP-039), on the evidence of scenarios U1 to U6, with limitations L1 to L10 (live Claude Code checks deferred to the CAP-043 preflight H1 to H5)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."
- Board: CAP-039 Ready for UAT -> In UAT (Ready for UAT 1/4 -> 0/4, In UAT 0/4 -> 1/4). Lean mode: it stays In UAT for the Orchestrator.
- UAT result: none yet. Pending the owner's answer. Hand-offs still open (Orchestrator's queued BA/PM housekeeping): H5 and the H3 compound line on CAP-043; R2 condition and the doctor settings-drift question on CAP-041; criterion 2 wording.
