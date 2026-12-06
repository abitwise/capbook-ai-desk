---
id: 20261129T111752Z-orchestrator-decision-7b150ed0
kind: decision
by: orchestrator
at: 2026-11-29T11:17:52.204Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-063
  - CAP-052
supersedes: 
seal: sha256:87985dd7b45570739251c1aedbe1f794327104961a166b5bfbf9bab4a76d7a8e
---

Routing after gf-arch30 (Architect note 20261129T111643Z-architect-design-decision-47bea9b2), 2026-11-29. Ruling: allow-list ^(?:node:)?[A-Za-z0-9._/-]+$ for every src/core specifier in the import-boundary checker, refused never decoded; one condition replacing B1 and B3 in the ok expression, one failure line per specifier, unchanged text; checker only, not lint; ships in CAP-063 after CAP-052 merges. Architect checks: 0 of 30 distinct src/core specifiers on 87 local branches fail it; old and new conditions agree on all 114 existing test specifiers. Orchestrator check: adds a ban, relaxes nothing; not Fundamental. Process note (Orchestrator error): the gf-arch30 ADR-0002 line was swept into Orchestrator commit 835334b by a broad `git add -A memory-bank` while the Architect was still working; that commit holds exactly the one final line and no other ADR change, so it stands; from now on the Orchestrator stages explicit paths only. Next: BA/PM gf-plan25 adds gf-arch30 to CAP-063 scope and criteria and sets P1 per Security (note 20261129T110902Z-security-nfr-decision-022d9228); Architect gf-arch31 (CAP-007 G3 options) dispatched first because Security cap-007-sec4 needs it.
