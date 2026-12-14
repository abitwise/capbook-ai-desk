---
id: 20261214T081855Z-orchestrator-decision-a4133a09
kind: decision
by: orchestrator
at: 2026-12-14T08:18:55Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-sec
  - 0b1eb78d
  - 5e1168e7
supersedes: 
seal: sha256:875d797f5d78d2edd428d8c41283165ed73601537374179d569f9d085df95408
---

Routing cap083-sec -> grugops-security-nfr. CAP-083 is In Security/NFR after QE PASS (0b1eb78d, ef81c6ad, d2ba93e3) at product 78e02bd8, QE branch grugops/qe-CAP-083 b63492f0 (15 cases; must merge with the ticket). QE's move to In Security/NFR is accepted (the column had room when it moved; my routing note's 2/2 was stale). Review R62-2 closure (origin: CAP-062 Security review 5e1168e7), NFR-10 and NFR-14 fixed text for the count-problem errors, the 202-error race cases QE added (the CAP-082 listing refusal was also hidden before the fix), and `isCountProblem` matching. Single-file vitest under `taskset -c 0` only; do not take the suite lock; no full or heavy run. Never `git stash`, push, or touch main. Outcome PASS / PASS_WITH_RISKS / FAIL; risks rated; move to Ready for UAT (or back); Board line; stage only your own files; `claim.js done cap083-sec`.
