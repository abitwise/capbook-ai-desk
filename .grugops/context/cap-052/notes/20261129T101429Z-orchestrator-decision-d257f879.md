---
id: 20261129T101429Z-orchestrator-decision-d257f879
kind: decision
by: orchestrator
at: 2026-11-29T10:14:29.039Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - CAP-008
  - ADR-0002
  - ADR-0005
  - ADR-0026
supersedes: 
seal: sha256:e9bdbe6a1b1aa5fe9501bdbaf3e05b368975b9aba5f0522c5d70688809ce0f17
---

Routing after gf-arch26 (Architect notes 20261129T101321Z-architect-design-decision-9d9cd3a8 for CAP-052 and 20261129T101335Z-architect-design-decision-54528164 for CAP-008), 2026-11-29. Orchestrator check: the ADR diff adds lines and strikes only the gf-arch23 "UNKNOWN - verify" line it answers (plus one punctuation change); no ban is relaxed, so not Fundamental.
- CAP-052 stays In Design until BA/PM re-aligns it (subtask gf-plan21): criteria to the new rule 2 bullets (allow-lists for node:process tier (a) and node:crypto, node:perf_hooks whole-module ban, `%` refusal in src/core specifiers), gaps 7 and 8 to Out of scope under A1, the follow-up ticket for gaps 4 and 5 (WebSocket, navigator, crypto global, per-tier node: allow-list), and the navigator placement call. The same pass carries the leftover wording from 20261129T100858Z-orchestrator-decision-8894b098 (CAP-062 scope R3 qualifier; CAP-062 criterion 11 and CAP-015 criterion 7 account-id wording). Then Ready for Dev and a Tech Lead re-plan on grugops/ticket-to-pr-CAP-052 at 0baa688; then Security/NFR confirms the gf-arch14 and gf-arch26 additions and rules gaps 7 and 8 and the gap 6 `@ts-expect-error` observation.
- CAP-008: R1 confirmed (ADR-0026). R2 confirmed with two added clauses (files sorted by path, no path twice; ADR-0005). The Tech Lead adds one T5 case per clause when CAP-008 is pulled after CAP-007 merges (or asks the Architect to narrow the line).
- Node 24.11.0 floor export check stays UNKNOWN - verify until the CI matrix runs.
