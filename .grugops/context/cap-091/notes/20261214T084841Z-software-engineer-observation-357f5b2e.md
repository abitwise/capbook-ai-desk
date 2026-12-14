---
id: 20261214T084841Z-software-engineer-observation-357f5b2e
kind: observation
by: software-engineer
at: 2026-12-14T08:48:41.707Z
verified_by: 
confidence: high
refs:
  - CAP-091
  - cap091-dev
  - f426c307
  - 51525715
supersedes: 
seal: sha256:a0f39664f3f1f912707780449f48d04ea8c33101b46458fe446c5da7d1c67495
---

# cap091-dev (software-engineer, mid): checks run and left for the lock

Task cap091-dev, 2026-12-14. Every vitest run was a single file under `taskset -c 0`, with `--coverage.enabled=false`; the suite lock was not taken.

## Single-file runs (all pass)
- New: `test/cli/cap091-init-target.test.ts` 10/10.
- Plan T4: `test/core/book/init.test.ts` 15, `test/cli/cap087-qe.test.ts` 24, `cap087-book-check.test.ts` 12, `init-escape.test.ts` 3, `init-escape-qe5.test.ts` 3, `commit-check.test.ts` 6.
- Also, for the doc and source scans: `test/docs/privacy.test.ts` 5, `test/core/codes.test.ts` 18, `test/core/model/escape-source.test.ts` 11, `test/cli/cap097-docs.test.ts` 8, `cap105-hints.test.ts` 17, `cap105-qe.test.ts` 30, `test/build/src-layout.test.ts` 151, `invisible-chars.test.ts` 8, `test/cli/book.test.ts` 21, `cap008-lazy-fetch.test.ts` 3.

## Other checks
- `npm run lint`, `npm run typecheck`, `npm run build`: exit 0. `npx prettier --check` on init.ts and the new test: clean. `docs/commands.md` fails `prettier --check` at main too (no .prettierignore, AGENTS.md Format (all)), so not a regression.

## Lock-blocked: the runs left for the Orchestrator (plan case A, 2 at the candidate, 0 at the base)
1. The gate form (AGENTS.md Test integrity) at the candidate `grugops/ticket-to-pr-CAP-091`.
2. `taskset -c 0 npm test -- --maxWorkers=1` at the candidate.
Criterion 4's `npm test` exit 0 and the skip registry count (expect N = 0) are shown by these two. No heavy file is touched.

Not checked: the full suite, the skip count, macOS (the errno stays `UNKNOWN - verify` until a macOS leg runs; the tests pin EACCES). A parent that cannot be searched and the 0500 target (CAP-092) are out of scope and untouched.
