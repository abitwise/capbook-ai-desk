---
id: 20261206T112014Z-software-engineer-observation-42e9780a
kind: observation
by: software-engineer
at: 2026-12-06T11:20:14.932Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - CAP-022
  - CAP-123
  - NFR-14
  - 20261206T101624Z-tech-lead-decision-f5ca42ca
  - 20261206T102533Z-orchestrator-decision-a2a665f7
supersedes: 
seal: sha256:a6b7c3720fd2b7c9ee5ae450e0b07d312f6ba5aa8450df3c68d133b6117b296c
---

Software Engineer (senior), subtask cap-017-dev, 2026-12-06. Commands run, and work left, for CAP-017 at candidate 182f3d4 (branch grugops/ticket-to-pr-CAP-017, worktree /tmp/capdesk-cap017).

## Commands run (worktree /tmp/capdesk-cap017)
- npm ci: exit 0.
- Per file while building: npx vitest run on each new test file, and on the affected existing files (codes, book, out-of-band-write and -read, stderr-lines, test/core/positions/, the writer tests, escape-source, role-files and the positions-diff tests). The last runs were all green.
- The gate commands at 182f3d4 are in the artifact-ref note in this context, with their exits and totals.
- I started an early "baseline" suite run while I was still editing the worktree, so its results are void. I stopped it and did not use them.

## For the next roles
- QE/E2E: the outer acceptance scenarios are not written; there is no acceptance runner (AGENTS.md: UNKNOWN - verify). The CLI tests assert each criterion through run(), in-process.
- Security/NFR (review): confirm the two A2 message kinds, which narrow L3. CURRENCY_MISMATCH names two checked currency codes, and CASH_NEGATIVE names the --account argv value and a checked currency. Also confirm the F-074-1 line. checkRows holds the master in local scope only and returns plain rows before planImport calls planScoped (src/core/positions/import.ts). CAP-123 measures it.
- Merge order: CAP-022 is built in parallel in /tmp/capdesk-cap022 and edits the same codes.test.ts and book.test.ts lines. Whichever merges second re-declares those lines at the new base for the owner (for CAP-017 after CAP-022, O-3 becomes 69 -> 78). This is per Orchestrator note a2a665f7 and plan f5ca42ca.
- The In UAT hold until CAP-123 is on local main still applies.

Not checked: macOS, Node 24 and zsh for the criterion 23 /bin/sh round trip (Linux /bin/sh only). Criterion 17's RSS check measures the in-process vitest worker, as the CAP-057 tests do, not a separate child. Whether docs/commands.md should be prettier-formatted as a whole is UNKNOWN - verify (it is not prettier-clean at 43bc461).
