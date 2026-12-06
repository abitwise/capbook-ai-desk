---
id: 20261129T145932Z-orchestrator-decision-c944e63a
kind: decision
by: orchestrator
at: 2026-11-29T14:59:32.542Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - ADR-0007
  - CAP-066
supersedes: 
seal: sha256:425d46760c28cd30badf3f50cbd5e7e3dd1eaafe829c02fe538e9604f7bca447
---

Routing after gf-arch37 (Architect note 20261129T145704Z-architect-design-decision-00d4fab6), 2026-11-29.
Item 1 accepted. It resolves a contradiction and changes no rule the writer builds to: strategy-digest and profile live under reports/<kind>/<as-of>-<NNNN>.md, and only strategy.md is a root file. The ADR-0006 diff is 5 lines, each marked (gf-arch37), with a Status paragraph naming the removed tree lines. The tree is a code block, so the removed lines are recorded in the Status paragraph rather than struck. The CAP-012 helper pattern may be narrowed (not blocking).
Item 2 (R-066-1) is a PROPOSAL and needs the owner: option (a), parseBook refuses any string holding an unpaired surrogate (fixed reason; each caller's existing parse-failure code; escape set, canonical JSON and hashing unchanged), with an optional ledger step. It refuses input that parses today, so it is a rule change and not delegated. Owner question queued: approve (a), yes / no / (a) without the ledger step. On yes, BA/PM cuts the follow-up ticket from the note's five criteria and the Architect applies the ADR-0007 and ADR-0001 text. gf-arch37 closed.
