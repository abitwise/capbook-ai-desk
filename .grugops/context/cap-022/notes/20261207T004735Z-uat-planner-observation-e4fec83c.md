---
id: 20261207T004735Z-uat-planner-observation-e4fec83c
kind: observation
by: uat-planner
at: 2026-12-07T00:47:35.981Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - UAT-CAP-022
  - memory-bank/plans/uat/UAT-CAP-022.md
  - memory-bank/plans/tickets/CAP-022.md
  - 5636c17e58f8cdf090d79cc6f1c9669b70eec5cc
  - FR-04
  - NFR-01
  - NFR-10
  - R-022-1
  - G-QE3-1
  - CAP-129
  - 20261207T003712Z-orchestrator-decision-1d02db19
  - 20261207T002753Z-qe-e2e-claim-bf0369a9
  - 20261207T003616Z-security-nfr-observation-00327148
  - 20261207T003707Z-orchestrator-decision-02e3d008
supersedes: 
seal: sha256:73ef0a749d14bc4b3945615f5769eb6797909b10bbb9fcca9c4969c352f378c8
---

# UAT-CAP-022 pack written: memory-bank/plans/uat/UAT-CAP-022.md (candidate 5636c17e)

UAT Planner, task cap-022-uat, 2026-12-07. Brief: Orchestrator 1d02db19. Modelled on UAT-CAP-017. Accepting human: the owner, Olger Oeselg. No agent signs it.

- Candidate: 5636c17e58f8cdf090d79cc6f1c9669b70eec5cc on grugops/ticket-to-pr-CAP-022 (holds local main 66365c9e, CAP-017).
- Owner time: about 55 minutes (setup 5-10, 13 scenarios about 45).
- Scratch books outside the repo in ~/capdesk-uat-022, built from the candidate by git archive, npm ci, npm run build. `book` = the example book (preset policy, 5 instruments, accounts A and B, the 2026-11-27 closes and rate); `book2` = a hand-checkable book (equity 0.90 / cash 0.10, EQF in two accounts, a money-market fund in the cash sleeve, EUR cash 100).
- Scenarios and criteria:
  - U1 setup; U2 missing heads, POLICY_HEAD_NONE then POSITIONS_HEAD_NONE, nothing written (7);
  - U3 load the example book; U4 example figures against README and the golden text, one drift_rel breach on equity-em, no cap breach, excess 1323.22 with no breach, no "Excludes" line (2, 12, 4);
  - U5 byte-identical --json across runs, TZ/locale and --profile readonly, book unchanged (1, 16);
  - U6 dates, ages 7/8, stale flag, a later close never used, prices id unchanged/changed (3, 15);
  - U7 PRICE_NEVER and FX_NEVER rows, coverage 7 of 10 then 9 of 10, the inverse pair never used (4, 5, 14);
  - U8 a damaged superseded prices file fails closed (exit 2, one FILE_MODIFIED); a later damaged file and stray names only warn, figures byte-identical (17, 30);
  - U9 the criterion 33 core test (prices/ listed once at 64 files), run by the owner with vitest (33);
  - U10 criterion 8 figures by hand (V 1000.00, cash sleeve 15% with drift_rel breach, buckets 100/50/50/0) (8);
  - U11 cap at market summed over two accounts (EQF 85% against 80%) (31);
  - U12 EXCESS_LABELS_UNAVAILABLE with the new message on policy set (dry run and apply), policy validate and compute; one cash_excess breach (6, 26);
  - U13 V = 0.00: weights and buckets not computed; warnings OUT_OF_BAND_PENDING, EXCESS_LABELS_UNAVAILABLE, WEIGHTS_UNAVAILABLE in that order (21, 26).
- On QE/Security evidence only: 9, 10, 11, 13, 18, 19, 20, 22, 23, 24, 25, 27, 28, 29, 32, and the rest of 7, 16, 17 and 30.
- Listed limitations: R-022-1 (accepted, d21d5905); G-QE3-1 (accepted LOW until CAP-129, 02e3d008, with the Security/NFR timings as indicative); zsh, Node 24.11 and macOS not rehearsed (UNKNOWN - verify); CAP-128 (repeated id), CAP-023, CAP-030, FEAT-020, FEAT-006 and the floor breach out of scope; large weights just above V = 0 as designed.
- Separate merge item in the pack: E-1 (codes.test.ts :134-135, :169, :179, :195, :395) and E-4 (book.test.ts :188) still need the owner's name; the pack gives the git diff to view them (24 insertions, 2 deletions). The UAT answer does not sign them.
- Rollback: rm -rf ~/capdesk-uat-022; no branch, ticket, board or real book is touched.
- Acceptance question (verbatim in the pack): "Olger, do you accept CAP-022 (compute: weights, drift, cash buckets and cap at market) at candidate 5636c17e58f8cdf090d79cc6f1c9669b70eec5cc on grugops/ticket-to-pr-CAP-022, on the evidence of scenarios U1 to U13, with the limitations listed in UAT-CAP-022 (R-022-1 accepted; G-QE3-1 accepted until CAP-129; zsh and Node 24.11 not rehearsed)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."
- Not done by me: the board move Ready for UAT -> In UAT (board.md is being edited by BA/PM in parallel; the Orchestrator moves it when the owner starts). Ticket and board untouched. Nothing committed; the pack file is untracked in the planning checkout. state-check: "No findings".
- UAT result: none yet. Pending the owner's answer.
