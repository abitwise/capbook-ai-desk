---
id: 20261214T171730Z-orchestrator-decision-e9017e94
kind: decision
by: orchestrator
at: 2026-12-14T17:17:30Z
verified_by: 
confidence: high
refs:
  - gate.sh
  - gate2.sh
  - queue2.sh
  - queue3.sh
  - grugops/integration-batch-47
supersedes: 
seal: sha256:d0b70726c19293a37ec4e91602704e8e7ae31de80960645a081952fc69bc300a
---

Lock-queue script lessons from 2026-12-14. The owner asked why the shells ran so long.

**Duration is by design.** One gate runs the full suite twice on one core: the vitest gate form (~38 min) and npm test (~38 min). That is about 76 min per gate, and a batch gates twice, about 2.5 h. Changing that needs the owner, because the gate pairs and the single-core rule are owner rulings.

Three defects found in scratchpad/b46/gate.sh:
1. It always exits 0, even on `GATE FAIL`. queue2's `break` on rc therefore never fired, and the queue kept going after b47r1b failed.
2. It does not pin HEAD. That allowed the earlier invalidated run, when I merged into /tmp/capdesk-b47 while b47r1 was running.
3. It gave no single place to see the current step.

Fix: scratchpad/b46/gate2.sh is a new file; the running gate.sh was not edited. It:
- exits 1 on FAIL;
- records HEAD at the start and refuses a dirty worktree (exit 6);
- FAILs if HEAD moved or the worktree changed during the run;
- writes the current step to gate-<label>/status.

Rules from now:
- New queue scripts call gate2.sh.
- Never merge into a worktree whose gate is running. Merge into a fresh batch worktree, or wait for the gate to end.
- Queue scripts check both the exit code and the `GATE <label> PASS` line.
