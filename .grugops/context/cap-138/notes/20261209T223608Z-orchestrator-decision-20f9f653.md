---
id: 20261209T223608Z-orchestrator-decision-20f9f653
kind: decision
by: orchestrator
at: 2026-12-09T22:36:08.403Z
verified_by: 
confidence: high
refs:
  - CAP-138
supersedes: 
seal: sha256:c1a399ad849ab8c15638a027ac68c931dbeccb70e66f047eb10e53b23dab0ab8
---

Owner instruction, verbatim: "b kill them, the machine is making noise" (2026-12-09, about 22:40Z).
- The Orchestrator killed the resumed CAP-138 engineer's run. That covers phaseB1.sh, its one-worker base3 gate run (started 22:26:12Z), the load sampler and the wait loops. Before the kill, base1(1w) and base2(1w) had finished, each with rc 0, N = 0 and about 36 minutes. base2: 2166 s, recorded in /tmp/capdesk-cap138-runs/phase.log.
- Even pinned to one core, the one-worker run was too loud for the owner.
- The suite lock is held by the Orchestrator with a stop notice: no test runs on this machine until the owner says go. CAP-138 stays In Development, with no edits on its branch.
- Open for the owner: where and how CAP-138's full-suite runs happen. Options are a later time, a quieter cap (for example nice or a CPU quota), or relying on the hosted CI runs.
