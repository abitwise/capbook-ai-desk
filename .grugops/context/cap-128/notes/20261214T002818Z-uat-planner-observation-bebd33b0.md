---
id: 20261214T002818Z-uat-planner-observation-bebd33b0
kind: observation
by: uat-planner
at: 2026-12-14T00:28:18.224Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - UAT-CAP-128
  - cap128-uat
  - 20261214T001910Z-orchestrator-decision-4ce0b8b8
  - 024a44da
  - 3f113aeb
  - branch:grugops/qe-CAP-128
  - memory-bank/plans/uat/UAT-CAP-128.md
  - EPIC-001
  - FEAT-002
  - FR-02
  - FR-04
  - NFR-01
  - NFR-10
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:2a7196c398a95dfcd1e19657539b7bec4ea87b7da41040a66a86d0d5aaa39dcf
---

# UAT Planner (cap128-uat): UAT pack UAT-CAP-128 for candidate 024a44da; CAP-128 Ready for UAT -> In UAT

Routing 4ce0b8b8. Pack: `memory-bank/plans/uat/UAT-CAP-128.md` (sha256 06eff6c40a3170ef35cce2859e2809bd923b9b991e979a84e1c799b30b5a3205 at publish). Candidate `024a44da72f1a8814a2172992f151106074c0184` on `grugops/qe-CAP-128` (product `3f113aeb` on `grugops/ticket-to-pr-CAP-128`), base `633230d0`. Accepting human: the owner, Olger Oeselg. No sign-off recorded; no agent signs.

## Pack contents (house format of UAT-CAP-086)
- Goal in the owner's words, with the base figures (below) as the reason.
- Entry criteria (engineer 307b974c, TL 668803ba, R1 2abdd2f9 + owner "keep R1" 08c66515, QE 431ec8e4, Security 6372198c, LOW acceptance 4ce0b8b8), test data (scratch copy of the example book, synthetic twin lines), pass rule.
- 8 scenarios, U1 setup to U8 docs: U2 example book loaded and its answer kept; U3 a `bonds` twin of EQ-WORLD-A last and first (criteria 1, 2; NFR-01, NFR-10, NFR-14); U4 no-sleeve, `gold` and USD twins, last and first (M3 to M6); U5 eight read-only reader forms over three masters (criterion 3); U6 the four writes (criterion 5); U7 `git diff`, restore, compute byte-equal to U2, doctor clean (R-128-1 remedy); U8 the docs sentences (criterion 6). Criteria 4 and 7 and the read-order, no-lock and NFR-15 items on test evidence, with an optional 7-file single-file step.
- Limitations L1 to L13, before-merge list (7 items), exit criteria, rollback, sign-off checklist, the acceptance question and the empty sign-off table.

## Owner-facing points raised in the pack
- L5: the refusal's hint is the existing `fileModified` hint "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted"; it names other files and not `instruments.yaml`. Ticket-intended (no new hint). The owner may ask for a follow-up ticket; not a CAP-128 fail.
- L6: the id is never echoed (NFR-14); `git diff` finds the edit (U7).
- L7: UAT-CAP-017 U12 (per-row `AMBIGUOUS_ID` with an `add:` line), which the owner accepted, is replaced by the one master refusal. E-1 to E-3 are those test edits.

## Before merge (from the pack)
Owner signs "CAP-128 E-1..E-3" by name (`git diff --stat 633230d0 3f113aeb` on the two E-files: 2 files, 24 insertions, 29 deletions; commits 577c5e33, 269435ce, 38d8c263); gate twice in the batch with the QE files at N = 0 (G-1); R-128-4 (CAP-128 files in the gate of the first tree joining CAP-023 or CAP-086, no repeated-id pick test); merge order with CAP-023 and CAP-086 free; drift; hosted CI before Done.

## Board
CAP-128: Ready for UAT -> In UAT (In UAT 2/4, owner: Human owner). Lean mode: the ticket stays In UAT for the Orchestrator after the owner answers.
