---
id: 20261219T110554Z-orchestrator-decision-b04fee70
kind: decision
by: orchestrator
at: 2026-12-19T11:05:54.533Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 7d9f059c
  - e85d92a5
supersedes: 
seal: sha256:0a458fb1da2ba0aa6513852f9d580e1ea860471bebfcc5c8cd585b9d84e74944
---

Routing: build CAP-028.

**Subject.** Branch `grugops/ticket-to-pr-CAP-028`, worktree /tmp/capdesk-cap028, from `main` 52b38121, which holds CAP-041, CAP-046 and CAP-172. `npm ci` is done.

**Task.** Build the ticket by the Tech Lead plan: note 7d9f059c (context `cap028-tl`) **amended by** e85d92a5 (`cap028-tl2`); read the two together. Tests first. Added since the plan:
- Make the record-name prefix a parameter of `bookSection` and `reportSection`, because CAP-173 reuses them.
- `unvaluedRead` is not exported yet and refuses when either head is missing: check the heads first (note 24516e38).
- A value that can start with a non-ASCII character stands behind a label or in a fence, or the whole pack is refused (note d97f8894).

**Limits.** Commit on the branch only; no push, no merge, no board move. Apply only the E-lines the plan names, with the exact before and after text; stop and name any other existing test that must change. Do not edit `vitest.config.ts`: that is an owner stop. Light files; a heavy file only if the plan asks for one, then alone and under the suite lock. If a gate runs, keep off core 0. Bound probes (`timeout 300`, `--max-old-space-size=4096`). Synthetic data only. /tmp has a user quota of about 12 GB: keep scratch small and remove your own. `test/build/package-files.test.ts` fails with this shell's npm 12 (CAP-175): known, not yours.

**Hand-back.** One note in this context (`cap028-dev`), written from the main checkout: the full commit hash, criteria with their tests, E-lines, deviations, memory figures, what was not run. Then run `claim.js done cap028-dev` there.
