---
id: 20261209T203951Z-orchestrator-decision-ae6bfbfd
kind: decision
by: orchestrator
at: 2026-12-09T20:39:51.774Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - CAP-112
  - CAP-099
supersedes: 
seal: sha256:6494d47c66a9fcc2f9287f8f260374be6485756a90e957d97708530bc0fa8d0f
---

Owner ruling, verbatim: "local runs: --maxWorkers=1, raise the kill limit to 5400 s – Olger" (2026-12-09). Reason given by the owner: a full parallel run (about 23 workers on this 24-core host) makes the machine loud.
- Every full-suite vitest run on a local host passes --maxWorkers=1. That covers the AGENTS.md gate test run, the gate's own `npm test` (run as `npm test -- --maxWorkers=1`), and the CAP-112 measurement runs. Single-file runs (`npx vitest run <file>`) are unchanged.
- The gate run's kill bound is 5400 s. It replaces the 1500 s bound of owner decision 2026-12-01 (note 2c547605). The `npm test` step in the Orchestrator's gate script takes the same bound.
- CI is unchanged: vitest.config.ts and .github/workflows/ci.yml keep their parallelism, and the hosted jobs keep the 75-minute cap (CAP-134).
- Expected effect, an estimate to be measured: the last local gate (batch 43, run 2) took 961 s, with about 3024 s summed over its files. One worker should take about 40 to 50 minutes per full run, so a batch gated twice takes about 2 hours.
- Open check for the first run: does the CLI --maxWorkers=1 also cap the heavy project, which sets its own maxWorkers: 2? Read it from the overlap of heavy-file start and end times in vitest.json.
- Effect on the CAP-112 rule: local "under-load" maxima are now single-worker, so the hosted maxima carry the load term. The CAP-138 engineer, dispatched before this ruling, runs the earlier parallel form and is not changed mid-run.
