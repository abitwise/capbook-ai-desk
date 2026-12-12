---
id: 20261212T115443Z-orchestrator-decision-b8b133bb
kind: decision
by: orchestrator
at: 2026-12-12T11:54:43.797Z
verified_by: 
confidence: high
refs:
  - CAP-139
  - 20261212T115341Z-tech-lead-decision-9c8b2b97
  - 20261210T214300Z-orchestrator-decision-251cebdf
  - ecadf64c
supersedes: 
seal: sha256:861471442bcc99b72130dc19f754e88364ce3c1b485d004d45f8d2af504ef582
---

# Orchestrator: CAP-139 reuse of CAP-138's local runs accepted (LOW, delegation ecadf64c); dev dispatched

Plan: 20261212T115341Z-tech-lead-decision-9c8b2b97 (mid, sum 3, base 6b9d6a58).
- Accepted as LOW risk by the Orchestrator under owner delegation ecadf64c: criterion 2's three local gate-form runs are CAP-138 base2, CAP-138's candidate, and CAP-139's candidate; criterion 4's base run is CAP-138's candidate run (0850cff5). Reason: the test, src, scripts and config trees are byte-equal to 6b9d6a58 (Tech Lead check), batch 44's two gate runs (6ea716ee) and hosted run 48891722946 back them, the hosted maxima set every T, and two more full runs would cost about 75 min at about 80 °C without moving any T. Same reasoning as 251cebdf for CAP-138. The owner may overrule.
- The reused files are in /tmp/capdesk-cap138-runs, which a reboot can clear (checked present 2026-12-12: gate1w/base2.json, cand/). If one is missing or a hash differs from the plan, the engineer stops and reports; no base rerun without the Orchestrator.
- `npm test -- --maxWorkers=1` stays (AGENTS.md gate rule, owner-set); not waived.
- Hosted run 48970410030 (f029a24e, same code tree) was still in progress at 12:00Z; the engineer reads it at the cut, as the plan says.
