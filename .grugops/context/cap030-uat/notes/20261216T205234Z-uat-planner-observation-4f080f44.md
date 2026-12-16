---
id: 20261216T205234Z-uat-planner-observation-4f080f44
kind: observation
by: uat-planner
at: 2026-12-16T20:52:34.178Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - a6c897ba
supersedes: 
seal: sha256:30b69dfa853dca5554faf0a149e3fb9765d1ee1ab9575d15d0dfd84bdbf9e42b
---

UAT-CAP-030: the owner acceptance pack is written, memory-bank/plans/uat/UAT-CAP-030.md (uncommitted). Awaits the owner; not signed.

- Candidate a6c897ba, on local main with batch 51 (838da650, gate note da203303).
- One set-up block and 7 scenarios: U1 unvalued holding, U2 weights, U3 drift with a breached limit, U4 twice the same bytes for all 7 kinds, U5 figures against compute, U6 no policy, U7 hostile names. Limits L1 to L9, including Security R2 to R4.
- Rehearsed from the file as written in sh (dash), bash and interactive bash, on core 0, with a build in /tmp/capdesk-cap030: all 8 blocks byte-equal to the expected text each time.
- Nothing in these scenarios behaved other than the ticket says. No vitest run, no suite lock.
- Not rehearsed: zsh, macOS, a markdown viewer, a build from main. UNKNOWN - verify.
- Time by hand: about 15 minutes (estimate, mostly reading).
- Needs an owner ruling before M0 exit, not for this answer: Security R2 (variation selectors and some blank characters outside the ADR-0002 set).
