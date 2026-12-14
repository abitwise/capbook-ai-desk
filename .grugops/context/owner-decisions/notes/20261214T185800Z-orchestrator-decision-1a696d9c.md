---
id: 20261214T185800Z-orchestrator-decision-1a696d9c
kind: decision
by: orchestrator
at: 2026-12-14T18:58:00Z
verified_by: 
confidence: high
refs:
  - CAP-150
  - OQ-150-3
  - ae6bfbfd
  - 9ee91abd
  - 3cc07287
  - AGENTS.md
supersedes: 
seal: sha256:d44206b259a02d05d59b2df7e32f89305236535704f06012c9ccadddc0888f16
---

Owner answer from chat, 2026-12-14, verbatim: "CAP-150: 2 cores for full runs – Olger".

This is option A of the Tech Lead brief (3cc07287). It amends owner rulings ae6bfbfd and 9ee91abd. Ruling text, as proposed in the brief: "Local full-suite runs: two fast cores, `taskset -c 0,1` and `--maxWorkers=2`. Single-file runs stay `taskset -c 0`." On this host, CPUs 0 and 1 are two separate 5.16 GHz physical cores.

Applied in the Orchestrator's scripts:
- scratchpad/b46/gate3.sh is gate2.sh with `taskset -c 0,1` and `--maxWorkers=2`.
- b48r1 (batch 48, single run) had already started on one core under gate2.sh. It runs to its end, and it is valid under the earlier rule.
- I stopped queue6's script only. queue7.sh waits for b48r1, then runs, in order:
  1. m151, single-file runs that stay on core 0;
  2. gate-cap090 on 2 cores;
  3. gate-cap149 on 2 cores;
  4. gate-cap151 on 2 cores.

Still to do:
- The AGENTS.md text for lines 83 and 93, routed to the AGENTS.md scribe from the brief's proposal. The owner signs the exact text.
- A BA/PM rewording of CAP-150 criterion 1.

Under A, S3, S4, the tiers and the light wins are ruled out of scope. CAP-150 closes when CAP-151 and CAP-152 are Done. Risk to watch: RAM with two heavy files at once, about 12 GiB worst case against about 18 GiB free.
