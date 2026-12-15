---
id: 20261215T000820Z-orchestrator-decision-b2e8cefb
kind: decision
by: orchestrator
at: 2026-12-15T00:08:20Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - ADR-0035
  - 655180f1
  - d8917473
  - affa83b4
supersedes: 
seal: sha256:a1093956b1cb23f8672d94f3b2e01881588d4a09204d089db5c1ec99f4a33b49
---

CAP-153 QE FAIL (verdict note affa83b4, context cap153-qe). Fix F1 MEDIUM: discard() must never throw out of cachedFixtureWith (an unwritable cache plus a damaged entry must fall back to building, criterion 6). Fix F2 MEDIUM: the import scanner must fail closed (refuse caching / treat as uncacheable or error per ADR-0035 §1.3) on any import form it does not positively recognise, including no-space forms (import{a}from"./x.mjs", export*from), quotes/comments inside multi-line import lists, import /*c*/ (, and createRequire; the G1 bare-specifier check must also see them. F3 LOW accepted; F4, F5 LOW to the Architect later. Engineer starts by fast-forwarding grugops/ticket-to-pr-CAP-153 to the QE head d8917473 (QE branched from 655180f1, tests appended only) so the dev branch carries the QE tests, then adds the red repros from scratch cap153-fix/fixture-cache-qe-red.test.ts as appended cases. 0 E-lines expected.
