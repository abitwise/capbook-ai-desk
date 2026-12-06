---
id: 20261129T112115Z-orchestrator-decision-7613878a
kind: decision
by: orchestrator
at: 2026-11-29T11:21:15.483Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - CAP-007
supersedes: 
seal: sha256:1686e4f416ed019f20ed9b477686ac77dd6cb1c62304e86de0c13a5a1d8ec83a
---

Routing after gf-arch31 (Architect note 20261129T112036Z-architect-design-decision-d9a73f5d), 2026-11-29. Proposal, needs the owner: option (b), every refusalText line starts with fixed text (two spaces, a lowercase label, `: `); init prints `  entry: <name>`; ADR-0007 gf-arch21 bullet amended and criterion 2 bytes change (exact text in the note). Not delegated: it changes a rule and a criterion format. Owner question queued for the next report. Architect: CAP-007 can merge first; G3 rated LOW for sec4; backslash point INFO (no change); new finding for sec4: run() writes a thrown error stack to stderr with line breaks kept; whether an M0 path reaches it with a copied value is unchecked. On a yes, BA/PM cuts a small follow-up ticket landing before the first of: M0 release, CAP-017 using refusalText, a kit workflow reading text-mode stderr. Free slot: BA/PM gf-plan25 (CAP-063 gf-arch30 + P1).
