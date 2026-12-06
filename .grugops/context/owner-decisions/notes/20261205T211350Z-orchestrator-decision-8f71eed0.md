---
id: 20261205T211350Z-orchestrator-decision-8f71eed0
kind: decision
by: orchestrator
at: 2026-12-05T21:13:50.626Z
verified_by: 
confidence: high
refs:
  - CAP-125
  - CAP-035
  - grugops/integration-batch-38
  - grugops/bootstrap-greenfield-capdesk
supersedes: 
seal: sha256:ed63a0db50ed552c9630e98bb3208b6b00001ae8bce0583ac27110464bbe0c0e
---

On 2026-12-05 owner Olger set the branch and push practice: "continue to merge locally and push only main". Integration batches keep the current flow. Each batch is cut from local main as grugops/integration-batch-NN, ticket branches are merged no-ff, the CI-order gate is run twice on the combined head, then local main is fast-forwarded to the gated head. Only main is pushed to origin. The planning branch grugops/bootstrap-greenfield-capdesk, which holds memory-bank, .grugops state and the installed grugops agents, stays local and is not pushed. The same rule applies to ticket and integration branches. The copies of planning and grugops files on main are historical, so do not sync them to main unless the owner asks. Batch 38 (43bc461) was the first push under this practice. The owner directed the fast-forward and push in this session.
