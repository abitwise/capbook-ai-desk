---
id: 20261218T123835Z-orchestrator-decision-7587b026
kind: decision
by: orchestrator
at: 2026-12-18T12:38:35.100Z
verified_by: human:Olger Oeselg
confidence: high
refs:
  - CAP-030
  - UAT-CAP-030
supersedes: 
seal: sha256:c3094a10412903156c760a8a93a15bb2c061b79478f93598052ed015b43776ce
---

The owner accepts CAP-030 (`capdesk render <block>`, seven computed blocks) at candidate a6c897bae0acf54e09ddeccf5654d26d69a251fc.

The owner's words, 2026-12-18: "accept CAP-030, Olger Oeselg, 2026-12-18, bash".

- Answer: accept. Name: Olger Oeselg. Date: 2026-12-18. Shell: bash.
- Evidence: the owner ran the pack with `run-UAT-CAP-030.sh`; Setup and U1 to U7 match the pack, 8 of 8 (note 75bfcb83). Before answering, the owner was shown limits L1 to L9 and QE's approval of the `render-heap.test.ts` line edit (note 89c0007d); both are accepted with the ticket.
- Hosted CI: run 49920037692 on `main` at 7a899a58 holds a6c897ba and is green on both legs (note 2b0a8604); later runs 50262995325 and the one for c27f2482 hold it too.

CAP-030 goes to Done.
