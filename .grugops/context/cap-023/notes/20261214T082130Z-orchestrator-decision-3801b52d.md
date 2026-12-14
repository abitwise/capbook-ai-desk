---
id: 20261214T082130Z-orchestrator-decision-3801b52d
kind: decision
by: orchestrator
at: 2026-12-14T08:21:30Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - cap023-uat
  - bc401e1a
  - c20789d1
  - ecadf64c
  - d21d5905
supersedes: 
seal: sha256:06b75ea8ed4f28f4f649992eebaee8215e7a5f67397d9d19002db6df08cf06f5
---

cap023-sec PASS_WITH_RISKS (bc401e1a, c20789d1). R-023-1 (NFR-15 headroom with held-instrument maps and a P4-sized sector map, estimated peak 1240-1368 MiB of 1536, UNKNOWN - verify) accepted LOW under ecadf64c, risk owner Olger Oeselg, ON CONDITION that Security's recommended probe runs before merge: a throwaway copy of test/cli/compute-concentration-heap.test.ts with the book Security specified, two children at 1536 and 1280 MiB, maxRSS and wall time recorded, not asserted. A 1536 abort is an NFR-15 finding for the Architect; a 1280-only abort is an owner item on the headroom band. I schedule it under the suite lock after batch 47 (an agent writes the probe file without running it). INFO-1..3 noted; INFO-2 (cash line now counts toward the share range in a cash-sleeve book, ADR-0017 line 247, fails safe) must be visible in the UAT pack. Compliance: no new store, recipient or network call, so CAP-068 C5 covers it (same route as CAP-022, owner decision d21d5905). Board: In UAT was full with four accepted tickets, so I moved CAP-086, CAP-128, CAP-133 and CAP-136 to Ready to Release (its column definition is "UAT signed off"); In UAT now 0/4. Routing cap023-uat -> grugops-uat-planner: UAT pack memory-bank/plans/uat/UAT-CAP-023.md for candidate grugops/qe-CAP-023 27fc430f (product baa7e488), with limitations including R-023-1 and its pre-merge probe, INFO-2, CAP-128 G-3/G-4, and E-1..E-5 still to sign. Rehearse in your own worktree; single-file vitest under taskset -c 0 only; do not take the suite lock. Ready for UAT -> In UAT; Board line; stage only your own files; `claim.js done cap023-uat`.
