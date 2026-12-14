---
id: 20261214T001407Z-architect-design-decision-9aba66d2
kind: decision
by: architect-design
at: 2026-12-14T00:14:07.144Z
verified_by: 
confidence: high
refs:
  - CAP-084
  - ADR-0007
  - NFR-14
  - arch-030-031
  - 6b83d9ae
  - 963715ff
supersedes: 
seal: sha256:a07d990554a818efd3e11d758ece23ea0ad9a0874bf5b0eebad407b4383f7ec8
---

Architect/Design, task arch-030-031 (routing 6b83d9ae), 2026-12-14. CAP-084 Q-084-1. Read: CAP-084.md, ADR-0007 gf-arch51 lines and Rollback, note 406bf5c0, BA/PM note 963715ff. Written: pointer in ADR-0007 Status (Q-084-1); memory-bank/plans/tickets/CAP-084.md (Open questions, Board notes).

Q-084-1 CONFIRMED (pointer, accepted, no owner item). The gf-arch51 rule binds every text line holding more than one `label: value` field, not a list of renderers; its "Where, in M0" list named where it applied when written, and "A later renderer that writes a multi-field line follows this rule" covers reuse. The positions import dry run prints the same diffText/fieldsText lines as positions diff (CAP-017), so account is quoted there too. No owner item: no accepted text changes; CAP-017 shipped after gf-arch51 was accepted (2026-11-30), so its text output did not meet an accepted rule and the fix is a defect fix; no book byte or JSON byte holds text-mode output (gf-arch51 Rollback); --json is unchanged. The golden-file and test edits are edits to existing tests and follow the usual signed route (not delegated, unchanged process). No criterion change. DoR PASS; column Backlog (next pull); S, P3.
