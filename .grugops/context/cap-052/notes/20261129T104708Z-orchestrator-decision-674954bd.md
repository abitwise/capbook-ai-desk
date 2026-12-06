---
id: 20261129T104708Z-orchestrator-decision-674954bd
kind: decision
by: orchestrator
at: 2026-11-29T10:47:08.977Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - ADR-0002
  - CAP-063
supersedes: 
seal: sha256:329eabdd43e004e4fdabb74a06ad9426b3f7bc7ee0abdb2238037db93ff98050
---

Tech Lead re-plan accepted and pull, 2026-11-29. Plan note 20261129T104549Z-tech-lead-decision-30bfe2f1 (subtask cap-052-tl4): sum 7, level mid, same level as plan 615a1860, so not an escalation; tasks T7-T10 on 3 files (new test/lint/core-imports-allow.test.ts; eslint.config.js importNames allow-lists and node:perf_hooks module ban; one declared checkSrc line change plus appended cases in test/build/src-layout.test.ts). Planned test changes: only that declared checkSrc line; no existing ban-list test becomes obsolete. Merge order: CAP-052 lands on main after CAP-059 (already there) as a plain merge; CAP-007 and CAP-052, first ready merges first, second re-runs the gate; CAP-063 after CAP-052. DoR held (BA/PM gf-plan21 note 20261129T102023Z-ba-pm-decision-e0638af0). Move: CAP-052 Ready for Dev -> In Development (WIP 2/3). Subtask cap-052-dev2, adapter grugops-software-engineer-mid, on grugops/ticket-to-pr-CAP-052 at 0baa688, T7-T10. Subtask cap-052-tl4 closed.
