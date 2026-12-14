---
id: 20261214T000005Z-orchestrator-decision-6b83d9ae
kind: decision
by: orchestrator
at: 2026-12-14T00:00:05Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - CAP-031
  - CAP-079
  - CAP-084
  - arch-030-031
  - c8b99993
  - fe24d489
  - 963715ff
  - 0e560940
  - 4e367a7d
supersedes: 
seal: sha256:f558e90be56fe3c4979dc09198b8b9075779a8f0f96cf891a86ec0f12c05d7ba
---

Routing arch-030-031 -> grugops-architect-design. Rule on:
- CAP-030 A-030-1 (`render --json` data shape) and A-030-2 (confirm or change the two BA/PM rules: block-to-data-key map; blocks under WEIGHTS_UNAVAILABLE) — note c8b99993 in cap-030.
- CAP-031 A-031-1..A-031-4 (BLOCK_STALE one code vs two kinds; how `verify` picks submit vs later mode; where BLOCK_STALE's core version comes from and the manifest read; `readInputFile` and caps on block errors/re-renders) — note fe24d489 in cap-031.
- Q-084-1 (do `positions import` diff lines fall under gf-arch51's "later renderer" line, no owner item needed?) — note 963715ff.
- Q-079-1 (does gf-arch51 answer CAP-087 R2's permission-fault question or need its own line?) — note 0e560940. CAP-079 also waits on the owner's yes/no on 406bf5c0; do not answer that for the owner.
Record rulings as new decisions or pointers (owner delegation 4e367a7d: no change to accepted decision text; draft those for the owner). Update ticket criteria where a ruling fixes them; move CAP-031 Backlog -> Ready if its DoR then holds (Ready is 7/8). Do not edit CAP-025/026/128/023 files. Planning files only; no code, no runs, no `git stash`, no push, no main; commit with `git commit --only -- <your paths>`; retry on index.lock. Notes in each ticket's context; `claim.js done arch-030-031`.
