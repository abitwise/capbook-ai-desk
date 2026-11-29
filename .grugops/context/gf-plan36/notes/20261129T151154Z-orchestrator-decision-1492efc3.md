---
id: 20261129T151154Z-orchestrator-decision-1492efc3
kind: decision
by: orchestrator
at: 2026-11-29T15:11:54.305Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - CAP-011
  - CAP-012
  - CAP-070
supersedes: 
seal: sha256:c087aecfb614462bf2378c0306c32771ef7e734d3980a88eb18658a153432198
---

Routing after gf-plan36 (BA/PM note 20261129T151113Z-ba-pm-decision-9707bf85), 2026-11-29. Accepted: CAP-008 gains CAP-070 as a hard prerequisite, and the start rule becomes CAP-007, CAP-066, CAP-015 and CAP-070 on main; CAP-010 criterion 22 (replay-helper kind and duplicate checks); checks PASS and sizes unchanged.
Correction (my error): `ledger adopt` belongs to CAP-009 (board: "Out-of-band edits with ledger adopt and the pending-edit check"), not CAP-011 (instrument master writer). Security's G1 text "CAP-011 (`ledger adopt`)" named the command correctly but gave the wrong ticket id, and my note 20261129T150612Z-orchestrator-decision-4cc245de copied that id without checking. The adopt-id deadline is now: before CAP-009 merges. BA/PM gf-plan37 moves the bullet from CAP-011 to CAP-009 (struck on CAP-011, kept visible) and removes the stale CAP-008-carries-it route from CAP-070's "BA/PM reading" paragraph (decision fe675607). gf-plan36 closed.
