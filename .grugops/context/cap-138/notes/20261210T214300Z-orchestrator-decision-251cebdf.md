---
id: 20261210T214300Z-orchestrator-decision-251cebdf
kind: decision
by: orchestrator
at: 2026-12-10T21:43:00.569Z
verified_by: 
confidence: high
refs:
  - CAP-138
  - 20261209T223608Z-orchestrator-decision-20f9f653
  - 20261209T223718Z-software-engineer-observation-de7e2241
  - 20261209T202225Z-tech-lead-decision-0e636550
  - ecadf64c
supersedes: 
seal: sha256:817bbb70736064e6c8eb077188b11a4c706848ad92caf2f520fe24dbffcf264e
---

# Orchestrator: the owner says go for CAP-138's remaining runs; no power-saving profile; same limits; base run 3 waived (LOW, delegation ecadf64c)

Owner, 2026-12-10: "i decided not to use power-saving profile, let's continue". This lifts the stop of note 20261209T223608Z-orchestrator-decision-20f9f653. The Orchestrator released the suite lock it held for that stop.

## Limits for every local run (unchanged)
- Rulings ae6bfbfd and 9ee91abd as written in AGENTS.md: `taskset -c 0` on every vitest run, full-suite or single-file; `--maxWorkers=1` on every full-suite run (including `npm test -- --maxWorkers=1`); kill bound `timeout -s KILL 5400`.
- No CPU quota, no boost or power-profile change (the owner declined the power-saving profile). Owner temperatures stand (note 8b5a696b).
- One full-suite run at a time, under the suite lock; no foreign vitest at a run start.

## Base run 3 waived (risk accepted by the Orchestrator, LOW, standing delegation ecadf64c)
Criterion 2's third single-worker base run is waived. Reason: per note de7e2241, base1 and base2 are green with identical walls (2166 s), every E-line local maximum is 566 ms or less, and T for all nine is set by the hosted maxima (largest 2 x 4678 = 9356, which rounds to 10000). A third local run cannot change any T, and it would cost about 36 min at about 80 °C. The 25 alone runs (note fc31278d) are not repeated under `taskset -c 0` for the same reason: their max of 535 ms would need to pass 2500 ms to move a T. The owner may overrule both.

## Remaining (plan 0e636550, T5 to T8)
Apply E-1 to E-9 (10_000 each); the E-5 hang check; one candidate gate-form run; `npm test -- --maxWorkers=1`; lint, typecheck, build; the diff checks; the light-case survey against declared timeouts (report item). Then commit on the ticket branch, a sealed engineer note, and the hand-back.
