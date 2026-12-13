---
id: 20261213T110500Z-orchestrator-decision-8cd2aab2
kind: decision
by: orchestrator
at: 2026-12-13T11:05:00Z
verified_by: 
confidence: high
refs:
  - CAP-140
  - 20261213T101942Z-tech-lead-decision-f9884538
  - 20261212T114754Z-orchestrator-decision-df2db501
supersedes: 
seal: sha256:45092ca758dd20512e0aec870ed99ca571a885d7ba906358c0e0f3bf26c722b6
---

# Orchestrator: CAP-140 criterion 2 reuse accepted (LOW, delegation ecadf64c); dev dispatch waits for the owner's start

Plan: 20261213T101942Z-tech-lead-decision-f9884538 (mid, sum 3, XS, base 7e3a7bbf; case A).
- Accepted as LOW risk by the Orchestrator under owner delegation ecadf64c, on the same reasoning as b8b133bb (CAP-139) and 251cebdf (CAP-138). Criterion 2's reused gate-form runs are the CAP-139 candidate run (18df47f7) and the CAP-138 candidate run (0850cff5). Their code trees are equal to 7e3a7bbf (Tech Lead check), and the six file hashes are recorded in the plan. Hosted maxima set both T values at 10_000, which a local run cannot move. The reuse saves up to 2 full runs, about 75 min at about 80 °C. The owner may overrule.
- If a reused file is missing (a reboot can clear /tmp) or a hash differs from the plan, the engineer stops and reports. No base rerun without the Orchestrator.
- `npm test -- --maxWorkers=1` stays (AGENTS.md gate rule, owner-set). It is not waived.
- Start: BA/PM and the Tech Lead both name the owner as the one who decides when CAP-140 starts, and CAP-139 also waited for the owner's "start" (df2db501). The owner was asked on 2026-12-13 whether local runs are allowed. CAP-140 stays in Ready for Dev until the owner answers. The engineer, `grugops-software-engineer-mid` under task cap140-dev, is dispatched only after that answer.
