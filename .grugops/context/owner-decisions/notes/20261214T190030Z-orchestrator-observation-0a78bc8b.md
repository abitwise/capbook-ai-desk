---
id: 20261214T190030Z-orchestrator-observation-0a78bc8b
kind: observation
by: orchestrator
at: 2026-12-14T19:00:30Z
verified_by: 
confidence: high
refs:
  - 1a696d9c
  - CAP-150
  - gate3.sh
supersedes: 
seal: sha256:9a6faa0925b16b9cd5863481c216432135a52142398694c2cbe98a58f8c0bac4
---

Owner, from chat, 2026-12-14, verbatim: "but 2 cores can create temperature and sound issue".

The 2-core rule in note 1a696d9c is ON HOLD until the owner confirms or picks another form. I put scratchpad/b46/gate3.sh back on one core (`taskset -c 0`, `--maxWorkers=1`) before any gate used it. No gate has run on 2 cores. The AGENTS.md routing for lines 83 and 93 is not started.

The options I put to the owner:
1. Keep one core and accept about 1850 s.
2. Two of the slower 3.29 GHz cores. Less heat per core; the time is unmeasured.
3. Two fast cores only for the batch gate, and one core everywhere else.
4. Two fast cores, run only when the owner is away.
