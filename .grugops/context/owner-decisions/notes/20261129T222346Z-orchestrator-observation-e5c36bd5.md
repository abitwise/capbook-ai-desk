---
id: 20261129T222346Z-orchestrator-observation-e5c36bd5
kind: observation
by: orchestrator
at: 2026-11-29T22:23:46.332Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - CAP-076
  - CAP-008
supersedes: 
seal: sha256:3e04f738cc18b6fcd306326fa4ce5ff7379b854a0a3f3187605ee982675896b4
---

Session resume, 2026-11-29 22:25 UTC. The previous Orchestrator run was killed at 21:26 UTC by a kernel OOM. The cap-075-tl2 Tech Lead's unbounded YAML depth probe, left running in the background, grew to 24 GB. The owner's side session made two fixes: the systemd OOM policy is now `continue`, and AGENTS.md Safety rules gained a bullet (commit c4deb3b) to bound exploratory commands with `timeout 300` and `node --max-old-space-size=4096` and to stop background commands before handback. The Orchestrator puts that rule in every brief that may run a probe, fuzzer, stress loop or benchmark.
State recovered:
- cap-075-sec, cap-076-qe and gf-arch48 died with no note. They were swept to pending by the owner and are re-claimed and re-dispatched now.
- The dead CAP-076 QE worktree (agent-a1c977a4dbf433e9c) had no commits beyond b430f0a and a clean status. It was unlocked and removed.
- gf-arch48 left an uncommitted ADR-0004 edit (No lazy fetch / A time limit). It is not committed: the re-dispatched Architect verifies or finishes it.
New owner input for cap-075-sec: the nested complex-key shape `{? {? ... z : 1} : 1}` (no alias) is a parse-time denial of service (4 KB at depth 515 takes 15 s; depth 405 takes 5 s; the killed probe reached 24 GB past depth 515). Security rates it as a DoS and rules whether parseBook needs a nesting-depth refusal before toJS.
No runaway node processes were found at resume.
