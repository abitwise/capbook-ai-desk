---
id: 20261212T114754Z-orchestrator-decision-df2db501
kind: decision
by: orchestrator
at: 2026-12-12T11:47:54.224Z
verified_by: 
confidence: high
refs:
  - CAP-139
  - 20261211T233948Z-ba-pm-decision-eae329d2
  - 20261210T214300Z-orchestrator-decision-251cebdf
  - ci-run:48862680404
  - ci-run:48891722946
supersedes: 
seal: sha256:70d4da392d70407d2f8f8690fb6b734b1ef498598306fab8ed42533a23d2aca4
---

# Orchestrator: owner starts CAP-139 (P2); E-3 and E-4 stay in it

Owner disposition, verbatim: "1. pushed main ; 2. ok, let E3 and E-4 stay in CAP139 ; 3. start" (2026-12-12).
- origin/main = local main = f029a24e at the push (checked with `git fetch origin`).
- CAP-139 starts at P2 (BA/PM's suggestion; the owner named no other). E-1 to E-4 as cut in note 20261211T233948Z-ba-pm-decision-eae329d2. E-3 and E-4 come from run 48862680404, an earlier run than E-1 and E-2's 48891722946; the owner keeps them in this ticket, so owner choice Q3 (one ticket per hosted run) is read as allowing an unsurveyed earlier run to be folded in.
- Local runs: the owner did not take the hosted-only option the Orchestrator offered. The AGENTS.md local limits apply unchanged (taskset -c 0 on every vitest run; --maxWorkers=1 and a 5400 s kill bound on full-suite runs; one at a time under the suite lock; rulings ae6bfbfd, 9ee91abd, go 251cebdf).
- Next: the Tech Lead scores and plans it. For heat, the plan should keep local full-suite runs to the minimum the CAP-112 criteria need, as CAP-138 did after 251cebdf (no third base run when hosted maxima set every T).
- Process change the Orchestrator adopts (from BA/PM R-139-2): the survey after each green hosted run covers every run on main since the last surveyed one.
