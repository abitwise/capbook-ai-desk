---
id: 20261213T132333Z-software-engineer-observation-7cf3db71
kind: observation
by: software-engineer
at: 2026-12-13T13:23:33.648Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-140
  - 20261213T131200Z-orchestrator-decision-eb72859b
  - branch:grugops/ticket-to-pr-CAP-024
supersedes: 
seal: sha256:4596c84e0be1590fb0894b8eff947fee29e3ba466013fd9a99a5c69dc53e898d
---

# Engineer: CAP-024 runs done and runs left; status lock-blocked (cap024-dev)

Node v26.14.0, Linux. Every vitest run was `taskset -c 0 timeout 300` (or `timeout 1200` for the one multi-file batch). Coverage was off. None of these runs held the suite lock: each was a light, non-heap file, as the Orchestrator rule (eb72859b) allows.

Ran, all green:
- New light files: `test/cli/run.test.ts` 26/26, `run-seams` 13/13, `run-faults` 17/17, `run-cap` 2/2, `test/core/run/manifest` 21/21, `dispatch` 6/6, `additions` 2/2, `write-check` 12/12, `test/core/compute/inputs` 3/3.
- E-lines and docs: `codes.test.ts`, `book.test.ts`, `out-of-band-write.test.ts`, `cap116-docs`, `cap097-docs`, `contract-qe`, `cap129-command-listings`, `cap105-hints`, `cap107-chain-hint`: 73/73 after the final docs edit (the earlier batch was 100/100).
- T1 regression and registry readers, one batch of 28 files: `compute.test.ts`, `compute-golden.test.ts`, `test/core/compute/*`, `main`, `contract`, `out-of-band-read`, `stderr-lines`, `test/kit/role-files`, `test/build/heavy-files`, the approval, doctor-seam, cap008/009/078/087 files and others: 572/572. The compute tests were not edited.
- `npm run typecheck` clean. `npx eslint` on every changed and new file clean. `npx prettier --check` clean on every changed src and test file (`docs/commands.md` was left unformatted on purpose, since main's copy is not prettier-clean). `npm run build` clean.

**Left: lock-blocked.** The suite lock `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` was held by cap140-dev (pid 1761825, planned end 2026-12-13T14:14:08Z) at 13:22Z. As the rule says, I did not wait in a loop. These runs are left, each under the lock:
1. `npm run build`, then `taskset -c 0 timeout 300 npx vitest run test/cli/run-heap.test.ts` (measure the alone times; record maxRSS and wall time from the annotations).
2. Set each literal timeout in `run-heap.test.ts` (3 hook and 4 `it`, all 60_000 now) to T = 4 x alone, rounded up to a multiple of 5000, within 10000 to 60000. If a step needs more than 60000 (the c19 builder beforeAll is the likely one; compute-heap gave its whole test 600_000), split it and report to the Tech Lead. Never raise the cap.
3. Run `run-heap.test.ts` again to confirm.
4. The gate-form full run (AGENTS.md "Gate test run", 5400 s, `--maxWorkers=1`), the skip count and `skip-integrity.js`.
5. `taskset -c 0 npm test -- --maxWorkers=1`.
6. Then CAP-024 moves Ready for Dev to In Review.

Not checked: the heavy file has never run (c19, c20 and the near-limit heap numbers are `UNKNOWN - verify`, and the c20 padding arithmetic is only asserted inside it). There has been no full-suite run, and no hosted CI. Risk for a human: the c19 builder may exceed the 60000 cap under one core.
