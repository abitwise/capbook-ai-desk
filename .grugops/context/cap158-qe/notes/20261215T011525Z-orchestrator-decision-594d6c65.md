---
id: 20261215T011525Z-orchestrator-decision-594d6c65
kind: decision
by: orchestrator
at: 2026-12-15T01:15:25Z
verified_by: 
confidence: high
refs:
  - CAP-158
  - 5335f2b4
  - CAP-112
supersedes: 
seal: sha256:2d4ab20a71986e8b0f2ae8206394e978374cd6bc58293dac7ae06435e6493e39
---

CAP-158 lock runs and gate done: alone maxima at base 2b6378da E-1 238, E-2 93, E-3 259, E-4 135, E-5 171, E-6 248 ms (scratch cap158-dev/alone/SUMMARY.txt); E-3 hang check timed out at 10019 ms; gate-cap158 PASS at 5335f2b4 (9530/9530, 378 files, N=0). Route QE as for CAP-144 (cap144-qe precedent): verify T = 10_000 per E-line by the CAP-112 rule from the alone and hosted maxima, hang-check the five E-lines not yet hang-checked (E-1, E-2, E-4, E-5, E-6), confirm the diff is only the six closes, trial-merge with main, CAP-144 (408e8b63), CI47 (c06023dc) and CAP-159 (f0498cab). Core 0 only.
