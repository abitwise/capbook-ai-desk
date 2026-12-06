---
id: 20261129T105311Z-orchestrator-decision-6deae66b
kind: decision
by: orchestrator
at: 2026-11-29T10:53:11.975Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - ADR-0002
  - CAP-055
  - CAP-015
supersedes: 
seal: sha256:74846addccde19e0dedeae8b2771fb2c7ee6ccb4338581ef6833b7fbff94b969
---

Routing after gf-arch28 (Architect note 20261129T105221Z-architect-design-decision-bb3bbb72), 2026-11-29. Orchestrator check: the ADR-0002 diff adds one line under rule 4 and removes none; the one widening is the CAP-055 guard accepting src/core/book/paths.ts as a second holder, pinned to the single shared bound 0x206f, so the escape set rule is not relaxed. Not Fundamental. Blocker on CAP-007 cleared on the design side. Move: CAP-007 Blocked -> In Development (WIP 1/3). Subtask cap-007-r4, adapter grugops-software-engineer-senior (same engineer level as cap-007-r3; under the owner delegation for decision 1, note 20261129T100240Z-orchestrator-decision-ecadf64c): merge local main afbe11c into grugops/ticket-to-pr-CAP-007 (merge, no rebase) per gf-arch28: 4 union resolutions (codes count 42), the declared escape-source.test.ts change, the plain CommandSpec field fix-up in test/cli/escape.test.ts and escape-qe.test.ts; paths.ts, escape.ts and the R2 tests byte-unchanged; full gate. Then QE and Security/NFR delta checks on the merge diff, then Ready for UAT. CAP-015 re-queues on the merged CAP-007 head.
