---
id: 20261213T171021Z-software-engineer-observation-4d10ab17
kind: observation
by: software-engineer
at: 2026-12-13T17:10:21.846Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - branch:grugops/ticket-to-pr-CAP-128
  - 20261213T141600Z-orchestrator-decision-5fbe04eb
  - 20261213T133026Z-tech-lead-decision-668803ba
  - NFR-01
  - NFR-10
  - NFR-14
  - NFR-15
  - 8d595636
supersedes: 
seal: sha256:e67d08a29d185d81074d95ea7e281989204ab280b785dc6d4e3de6228e265f58
---

# Engineer (cap128-dev): CAP-128 runs as they ran; full runs lock-blocked (case B); criterion 4 and NFR-15 unsigned

Node v26.14.0. Every vitest run used `taskset -c 0 timeout 300|600 npx vitest run <files>`, single-file and without the suite lock.

## At the base (12918f82; `master.ts` at the base, the new tests in place)
- `test/cli/cap128-repeated-id.test.ts` + `test/core/instruments/master.test.ts`: 21 failed, 26 passed of 47. Green at the base: all 4 criterion 5 applies, the earlier-fault read-order case, S1/S2/S3 first, the `COLUMN_*` case, and master 7(c), 7(d) and the byte-for-byte case. Red: criteria 1, 2 (M1 to M5 and the later-prices case), every criterion 3 refusal, 7(a), 7(b), NFR-14 and the pass-through. Criterion 1 and the 3(c) "draft without FX-A" case exit 0 at the base (the red baseline and the c40002d3 gap).
- `test/core/positions/import.test.ts` + `test/cli/positions-import-rules.test.ts` (base text): 60/60 passed.

## At the candidate (with T1, before E-edits)
- The E-files: exactly 5 failed (E-1, the three E-2 rows, E-3) and 55 passed. Nothing else failed.

## At the candidate head 8d595636
- 20 files, 358/358 passed, 0 skipped: the new CLI file, `master.test.ts`, both E-files, `test/core/policy/check.test.ts`, `test/cli/policy-instruments.test.ts`, and the 14 test files that read `docs/commands.md`.
- `npm run typecheck`: exit 0. `npx eslint` on the 5 changed `.ts` files: exit 0. `npx prettier --check` on them: clean.

## Not run: lock-blocked
- The suite lock `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` was held by `cap086-dev` (pid 3018287, since 2026-12-13T17:06:18Z). Per routing 5fbe04eb there was no wait loop.
- Runs left at 8d595636 in `/tmp/capdesk-cap128`, each holding the lock: (1) the AGENTS.md gate-form run (`taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage ... --reporter=json --outputFile=<scratch>/vitest.json`), with the skip count and `skip-integrity.js`; (2) `taskset -c 0 timeout -s KILL 5400 npm test -- --maxWorkers=1`. These sign criterion 4 (unique-id goldens unchanged, no E-4) and the NFR-15 line (the five heavy children).
- Ticket: code-complete. Following plan case B, it is left in In Development, not In Review, until the gate runs.

Not checked: the full suite and the NFR-15 heavy children (lock-blocked); `docs/commands.md` prettier (not clean at the base either). Risk: an existing test outside the single-file set that pins a repeated-id pick would surface only in the gate, and would then need an E-4 declaration and the owner's name.
