---
id: 20261215T224421Z-orchestrator-decision-48e9ee2a
kind: decision
by: orchestrator
at: 2026-12-15T22:44:21.395Z
verified_by: human:Olger Oeselg
confidence: high
refs:
  - CAP-161
  - CAP-112
  - CAP-143
  - CAP-144
  - CAP-158
  - ADR-0001
  - vitest.config.ts
supersedes: 
seal: sha256:34c53fe6a053cbc6ac474d546feb66191981af00ec5208048ad3bf1342ef8fcf
---

The Orchestrator reported that 23 light tests that no ticket covers reached 50% or more of the 5000 ms default on hosted macOS (note f6c08090). It offered two ways: one higher default, or a ticket for these 23. It asked, verbatim: "Do you want me to create a ticket that raises the default light-test limit to 15 seconds in `vitest.config.ts`?" The owner answered in chat, 2026-12-15, verbatim: "yes".

**Decision.** The default timeout of the vitest project `light` goes from 5000 ms to 15 000 ms, through ticket CAP-161. This replaces the owner's earlier disposition 6716f64b Q3 ("keep one ticket per run for now") once CAP-161 is on `main`.

**Orchestrator reading, not the owner's words:**
- It covers the test timeout of `light` only. The `heavy` project, hook timeouts and kill timers stay as they are.
- A test that uses the 5000 ms default as its speed check keeps 5000 ms as an explicit timeout, so the change loosens no such check. The owner was not told about these tests before answering.

**Open for the owner:** whether CAP-143, CAP-144 and CAP-158 are closed as superseded (CAP-161, OI-161-1).
