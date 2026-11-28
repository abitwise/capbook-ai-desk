---
id: 20261127T221855Z-architect-design-decision-356a17bf
kind: decision
by: architect-design
at: 2026-11-27T22:18:55.614Z
verified_by: 
confidence: high
refs:
  - ADR-0003
  - memory-bank/50-decisions/ADR-0003-computed-block-markers.md
  - ADR-0011
  - memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md
  - ADR-0020
  - ADR-0021
  - ADR-0022
  - CAP-032
  - CAP-042
supersedes: 
seal: sha256:4eff9609d10313586b82a31e71d04a1d6dfe8c2004c2653bfc2ed13f1cb3066a
---

ADR-0003 and ADR-0011 amended (Status paragraphs only).
- memory-bank/50-decisions/ADR-0003-computed-block-markers.md: verify gains the ADR-0022 record-reference check outside computed blocks. Block bodies and marker lines are not scanned, so the block grammar and marker v=1 are unchanged.
- memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md: the adopt check "its schema" for .capdesk/config.yaml is config schema 1 (ADR-0020); an invalid `dispatch` value is refused at adopt. A dry run with `--run` records a proposal, so it is a write and step 2a applies (ADR-0021). runs/** stays not adoptable.
No rule in either ADR changed.
