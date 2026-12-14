---
id: 20261214T012443Z-software-engineer-observation-f48355af
kind: observation
by: software-engineer
at: 2026-12-14T01:24:43.434Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - CAP-024
  - NFR-15
  - commit:baa7e488
  - branch:grugops/ticket-to-pr-CAP-023
  - 20261213T235540Z-orchestrator-decision-2f2311d8
  - src/core/compute/command.ts
supersedes: 
seal: sha256:06836b4fe01457b4c087799ddb4a72ca6be070b4b5115820fe48761cd8c82b60
---

# Software Engineer: CAP-023 merged with main (batch 46) at baa7e488; heavy, headroom and both full runs green; Ready for Dev -> In Review

Task cap023-dev2 per routing 2f2311d8. Worktree /tmp/capdesk-cap023, Node v26.14.0. Not pushed; main untouched.

## Merge
- baa7e488 = normal merge commit of local main (e906931a; product identical to 633230d0, no src/test/docs diff after it) into `grugops/ticket-to-pr-CAP-023` (parent d6702c50).
- One conflict: the import block of `src/core/compute/command.ts`. Resolution: keep main's `import { readHeads }` plus the CAP-024 `./inputs.js` reads (`loadPolicy`, `loadPositions`, `readPriceInputs`), and CAP-023's `readHeldInstruments` and `type Exposures`. The function body auto-merged: CAP-024's moved reads, CAP-023's held-only master read and `exposuresOf`. Read order unchanged (state, policy, positions, instruments.yaml, prices listing, prices files). `readInstruments` stays used by policy/check.ts and tests.
- Clean auto-merges: docs/commands.md, src/cli/commands.ts, test/cli/compute.test.ts (CAP-024's 10_000 timeout), vitest.config.ts (run-heap added to HEAVY_TEST_FILES next to CAP-023's file).
- No merged test needed an edit: no E-6. Existing-test edits stay E-1..E-5 (owner sign-off pending).

## Checks (all under taskset -c 0)
- typecheck 0, `npx eslint . --ignore-pattern '.claude/'` 0, prettier clean on command.ts, build 0.
- Single-file (no coverage): compute-concentration, compute-golden, compute, test/core/compute/* (4), master-held, run-faults, run-seams, cap024-qe, run: 12 files 226/226.
- Suite lock held for each heavy and full phase (mkdir, owner file, EXIT trap), released after; no other vitest seen.
- Heavy: compute-concentration-heap.test.ts exit 0 at 1536 MiB, maxRSS 1562 MiB, child wall 32393 ms, concentration not null, 13 currency names. compute-heap.test.ts exit 0, maxRSS 1522 MiB, wall 26860 ms.
- Headroom: throwaway copy with HEAP = 1280 (titles still say 1536; ran as a light-project file), exit 0, maxRSS 1392 MiB, wall 36153 ms; copy deleted. Headroom of at least 256 MiB under 1536 holds.
- Full run 1, gate form at baa7e488: exit 0, 344 files, 9124/9124, N = 0, no guard line, skip-integrity exit 0 (No findings), 00:00:50Z-00:45:05Z.
- Full run 2, `npm test -- --maxWorkers=1`: exit 0, 344 files, 9124/9124, 00:45:06Z-01:24:06Z. Coverage 98.14/94.73/99.06/98.79.

## Open
- Owner signs "CAP-023 E-1..E-5" by name before merge.
- CAP-128 QE G-3: the CAP-023 bullet of CAP-128 criterion 2 must be checked on a tree carrying both (both touch master readers).
