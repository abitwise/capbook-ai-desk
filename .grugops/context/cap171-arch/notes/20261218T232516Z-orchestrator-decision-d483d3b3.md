---
id: 20261218T232516Z-orchestrator-decision-d483d3b3
kind: decision
by: orchestrator
at: 2026-12-18T23:25:16.764Z
verified_by: 
confidence: high
refs:
  - CAP-171
  - b27a7757
  - 640749b3
supersedes: 
seal: sha256:d8bfa04cabd4acbc1146f9c779398184dc781175893b9b4f67e2e244634bef3f
---

Routing: design answer for D-171-1 (CAP-171).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-171.md`; BA/PM note b27a7757 (context `o1-ba`); Security note 640749b3 (context `cap041-sec2`); the corrected limit in 816fef2f (context `cap041-arch2`); ADR-0011.

**Task.** Recommend A (refuse a write when HEAD's ledger cannot be read) or B (correct ADR-0011 and accept it), with the trade-off. Cover the books BA/PM names, whose ledger is unchanged and which the next write repairs today. Say whether a narrower refusal keeps that repair. Draft the exact ADR text for each option, and the text for the corrected limit of 816fef2f, which the ticket needs with either answer.

**Stop line.** Option A changes an accepted rule, so the owner decides. Draft in your note only: do not edit an ADR, the ticket, the board or code.

**Limits.** Read-only on the code; throwaway books in the scratchpad for probes. No full suite and no heavy file: the batch 54 gate holds the suite lock. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`cap171-arch`) that ends with the question for the owner in plain words. Then run `claim.js done cap171-arch`.
