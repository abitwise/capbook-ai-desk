---
id: 20261219T120115Z-orchestrator-decision-9c37ccca
kind: decision
by: orchestrator
at: 2026-12-19T12:01:15.694Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - CAP-028
  - CAP-173
supersedes: 
seal: sha256:1afa5c4ac74342294b554bbe9bdf2a0b0f2098f7122f5bc01c47e01b381bfa6e
---

Routing: Tech Lead plans how to cut the cost of the heavy render cases.

**Why.** The macOS leg took 54 of its 75 min with batch 55. `test/cli/render-heap.test.ts` takes 728 s there and 768 s in the local gate, after CAP-046 added cases. CAP-028 (bbe714ab) adds case (f), and CAP-173 (plan 498cf99f) adds one more. Figures: the newest survey note in context `gf-orch`.

**Task.** Say what to do, in what order, and which ticket carries it: share fixtures (ADR-0035, CAP-155 to CAP-157), split the file, merge children, or drop a repeated measurement. Estimate the saving per option on both legs, and say from which heavy case on the macOS leg is at risk. Name each option that changes a criterion, an ADR, the CI workflow or a gate part of `vitest.config.ts`: those are the owner's. No assertion may be weakened.

**Limits.** Plan only: no code, test, config or ticket change. Read logs, do not run heavy files. The scratchpad is shared: make your own folder in it (`tlheap/`), write only there and delete only that. Do not commit.

**Hand-back.** One note in this context (`render-heap-tl`), written from the main checkout. Then run `claim.js done render-heap-tl` there.
