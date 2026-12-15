---
id: 20261214T230430Z-orchestrator-decision-a8856a31
kind: decision
by: orchestrator
at: 2026-12-14T23:04:30Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - ADR-0035
  - 7591c4be
supersedes: 
seal: sha256:82238f97cda67477cc7c179a393c87defd05f376db306f2855c4181de49b420c
---

Route the Architect (subtask cap154-arch, filed here because it belongs to the CAP-154 review) to confirm the engineer's const reading (note 7591c4be item 4): for `${JSON.stringify(<name>)}` the initializer is the text of `const <name> =` up to the first `;`, holding exactly one quoted dist/...js literal; anything else fails closed. Also confirm items 3 (DIST literal mapping) and 6 (closure includes the entry) against ADR-0035 and the Architect's closure.mjs. Orchestrator note: the cap154-qe prompt asked for vitest runs on core 1 to spare the gate on core 0; that conflicts with the owner's keep-1-core ruling (note 61c2e70f) and is disclosed to the owner; later routings stay on core 0.
