---
id: 20261213T140825Z-software-engineer-decision-bfe5a235
kind: decision
by: software-engineer
at: 2026-12-13T14:08:25.758Z
verified_by: 
confidence: high
refs:
  - CAP-140
  - CAP-112
  - ADR-0001
  - gf-arch72
  - NFR-13
  - branch:grugops/ticket-to-pr-CAP-140
  - test/cli/approval-qe.test.ts
  - test/cli/compute.test.ts
  - 20261213T140816Z-software-engineer-observation-9f70f028
supersedes: 
seal: sha256:b8d0f576aa1baec9c5dd5b2e5741360d2f9430d5cfb9b863c3b9d4c8caa3ad87
---

# Engineer (cap140-dev): CAP-140 T is 10_000 for E-1 and E-2, trailing-argument form, one commit per line
- Decision: T 10_000 for both. E-1: max(4 x 181, 2 x 3132 = 6264) rounds to 10000. E-2: max(4 x 122, 2 x 2517 = 5034) rounds to 10000. Alone maxima are 181 and 122 ms; hosted macOS maxima (run 49029758105) set the under-load term. No local gate-form time (371 ms at most) moves a T.
- Form: trailing `}, 10_000);` at the close, as approval-qe.test.ts:700 and compute.test.ts:312, 375, 397, 489, 558, 770 already do. No reflow, no line moved.
- Deviation from the plan: none in scope; the branch was cut from local main f891394a, not 7e3a7bbf, because main had moved only by plan and kit commits (test, src, scripts, config, package, .github, tools equal cd783ec0).
- Confidence high. The owner's name on each of E-1 and E-2 is still needed before merge (gf-arch72).
