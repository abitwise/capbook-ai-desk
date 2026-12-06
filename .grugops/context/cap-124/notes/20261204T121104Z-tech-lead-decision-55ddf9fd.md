---
id: 20261204T121104Z-tech-lead-decision-55ddf9fd
kind: decision
by: tech-lead
at: 2026-12-04T12:11:04.516Z
verified_by: 
confidence: high
refs:
  - CAP-124
  - ADR-0001
supersedes: 
seal: sha256:2d0e51d5e87cd91822583a365e5ffeb4f8d08d0d25ece4b3748183b5c0e6e3f7
---

MID / grugops-software-engineer-mid, sum 4. F1 0 two files, F2 0 exact cases, F3 2 test integrity, F4 1 existing child sampling and CAP-108 timeout pattern, F5 1 multiple Vitest tests, F6 0 no callers. Use absolute post-read arrayBuffers for the sanity floor while the result is live; preserve the baseline-relative 1.5x ceiling. CAP-112 rule gives 15,000 ms for all three doctor cases from hosted maxima 7032/6369/5139 ms and isolated Linux 527/632/591 ms. Isolated baseline Node 26.12.1 Linux at df8f6f1 passed 16/16. The exact cause of the historical memory sample and isolated macOS maxima are unconfirmed. Verify a bounded control, the two files and the gate on an isolated candidate. O-1 to O-4 need owner sign-off before integration.
