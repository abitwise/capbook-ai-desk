---
id: 20261213T172736Z-software-engineer-observation-a2694c28
kind: observation
by: software-engineer
at: 2026-12-13T17:27:36.521Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - ADR-0017
  - NFR-01
  - NFR-15
  - FR-04
  - branch:grugops/ticket-to-pr-CAP-023
  - 20261213T105027Z-tech-lead-decision-75c472fb
  - 20261213T171800Z-orchestrator-decision-7e0ccfbc
supersedes: 
seal: sha256:234b84033b8f168da53ce1c3daa0a0c578a2c4391508b081fc59ff437cafd217
---

# Software Engineer: CAP-023 runs done and runs left (lock-blocked at hand-back)

All runs under `taskset -c 0`, Node v26.14.0, in /tmp/capdesk-cap023. Single-file runs were light (`timeout 300`, `--coverage.enabled=false`), without the lock, as the routing note allows.

## Done (as they ran, no skips reported)
- master-held.test.ts 4/4; concentration.test.ts 20/20; compute-concentration.test.ts 15/15.
- Before E-1..E-4: figures.test.ts, compute.test.ts and compute-golden.test.ts gave 19 failed / 79 passed, every failure at a declared E-line (KEYS :73 drives :677/:688; the goldens drive :73/:132/:143/:218). After the edits and `npm run build`: 98/98.
- After the final build: 21 other files that read compute output, docs/commands.md, the master or codes (cap097/cap116 docs, cap129 listings and scan, codes, master.test.ts, role-files and more) 268/268; positions-import plus the six compute files 200/200.
- `npm run typecheck` exit 0; `npx eslint . --ignore-pattern '.claude/'` exit 0; prettier --check clean on every changed .ts; `node scripts/check-licences.mjs` exit 0; `npm run build` exit 0.
- Heavy file not run. Its embedded builder and child scripts pass `node --check`, and a 1025-entry gap-free block master (two 1024-blocks joined) passes `readMaster` (light probe, timeout 60).

## Left, each needing the suite lock (held by cap086-dev, live gate run, at 2026-12-13 ~17:35Z)
1. `npm run build`, then `taskset -c 0 npx vitest run test/cli/compute-concentration-heap.test.ts` once (criterion 7, 1536 MiB; record maxRSS and wall).
2. `taskset -c 0 npx vitest run test/cli/compute-heap.test.ts` once (unedited CAP-022 child).
3. The 1280 MiB headroom child by hand: a throwaway copy of the heavy file with `HEAP = 1280`, run once, then deleted; record both maxRSS values. An abort at 1536 is an NFR-15 finding for the Architect; an abort at 1280 alone is a risk for Security/NFR.
4. Full runs at d6702c50 (case A): the AGENTS.md gate form with the skip count and registry check, then `taskset -c 0 npm test -- --maxWorkers=1`, each `timeout -s KILL 5400`. At most one more pair after a red run.
Then move CAP-023 Ready for Dev to In Review. CAP-023 stays Ready for Dev until then, like CAP-128.

Not checked: the heavy child (criterion 7) and both full runs (UNKNOWN - verify); the 1280 MiB headroom. Risk for a human: the owner must sign "CAP-023 E-1..E-5" by name before merge, and CAP-024 (recommended first) will need a merge-forward of `compute/command.ts`.
