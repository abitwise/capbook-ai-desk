---
id: 20261214T180300Z-orchestrator-decision-e1f2f5a1
kind: decision
by: orchestrator
at: 2026-12-14T18:03:00Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - OQ-149-1
  - AGENTS.md
  - 8dbf9339
  - gate2.sh
supersedes: 
seal: sha256:855cc53e6254d35630d59312db379dd86716824413d32ade326b4abc2120980c
---

Owner answer from chat, 2026-12-14, verbatim: "CAP-149 wording signed – Olger; skip npm test now".

1. **OQ-149-1 is answered.** The owner signed the Tech Lead's proposed AGENTS.md replacement text (note 8dbf9339, cap149-tl):
   - line 82, the whole bullet;
   - line 83, the third sentence only;
   - line 96, the whole bullet, with `<id>` set to this note's id. The batch 27 record is kept as history, which is the default the Tech Lead proposed.

   The Orchestrator commits the text on grugops/planning. It reaches main with the next planning fast-forward, which waits while batch 48 is open. The two subset bullets, to go after line 85, land only after CAP-149 merges, because they name scripts that exist only then.
2. **Effective now:** the local gate runs the full suite once and does not also run `npm test`. scratchpad/b46/gate2.sh skips npm test by default; SINGLE_RUN=0 brings it back. Batch 48 (queue4) is the first gate in the new form, and each run will take about 40 min instead of about 77.

Still open: OQ-149-2, whether a batch gates once or twice. Until the owner answers, batches gate twice. OQ-150-1, the CAP-150 target, is also open.
