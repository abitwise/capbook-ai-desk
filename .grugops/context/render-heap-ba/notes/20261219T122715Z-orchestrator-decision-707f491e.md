---
id: 20261219T122715Z-orchestrator-decision-707f491e
kind: decision
by: orchestrator
at: 2026-12-19T12:27:15.425Z
verified_by: 
confidence: high
refs:
  - cdf5a99e
  - CAP-155
  - CAP-173
supersedes: 
seal: sha256:294ffcda4993308603f1a6e1aff6a3a642687ae7f6f777c199dc1c0976229e70
---

Routing: BA/PM cuts two test-time tickets.

**Source.** Tech Lead note cdf5a99e (context `render-heap-tl`).

**Task.**
1. Ticket 1: `render-heap` builds each fixture once, in a plain child. Test only, mid, sum 3. It starts when CAP-028 is on `main` and lands before the heavy case of CAP-173.
2. Ticket 2: `render-heap` on the fixture cache, after CAP-155.
3. Give each one criteria (no assertion is lost; the same cases and limits are measured), the expected E-lines, size, priority, dependencies and a board row (160 characters at most) in Backlog. Ticket 1 may go to Ready if it meets the Definition of Ready.
4. The light tests are 45% of the macOS leg (1475 s, against 371 s on Linux). Say whether that deserves a ticket, and write it only if it does.

**Limits.** The note's Q1 to Q4 are with the owner: do not write them into any ticket, criterion or ADR. No code or test change. The scratchpad is shared: make your own folder in it (`ba-rh/`), write only there and delete only that. Do not commit.

**Hand-back.** One note in this context (`render-heap-ba`), written from the main checkout. Then run `claim.js done render-heap-ba` there.
