---
id: 20261214T085750Z-orchestrator-decision-3d5710e2
kind: decision
by: orchestrator
at: 2026-12-14T08:57:50Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - cap146-probe
  - a4725694
  - CAP-007
supersedes: 
seal: sha256:24b60d782a4f5b5a68e9c0da16f5ee9284ada11e525fc0b10c8670e6fab02992
---

BA a4725694 found G1b by reading code: a broken ref sorting before HEAD's branch may make `hasHistory` return false while HEAD resolves to a real commit, so `init` might make a book on top of the owner's history (would break CAP-007 criterion 15). Outcome with capdesk is UNKNOWN - verify. If real, it is an existing defect on main with data-integrity impact and changes CAP-146's priority. Routing cap146-probe -> grugops-qe-e2e: reproduce G1b with the built CLI at local main (f77493e4 or later; build in a detached scratch worktree) and at CAP-060 d6952244, on synthetic scratch repos outside the repo: a repo with real commits on its HEAD branch plus a dangling ref (e.g. refs/heads/aaa pointing at a missing object) that sorts first; run `capdesk init` there. Record exit code, errors, whether book files are created, whether a commit lands on the owner's branch, and `git log` before/after. Also check the variant BA confirmed with raw git 2.53.0. No product change, no committed-test change (you may write a throwaway test in the scratch worktree). Single-file vitest under taskset -c 0 only; no lock. Note: observation with results; if reproduced, a finding with severity and the exact repro script path. Board line on CAP-146. Stage only own paths; leave queue files to the Orchestrator.
