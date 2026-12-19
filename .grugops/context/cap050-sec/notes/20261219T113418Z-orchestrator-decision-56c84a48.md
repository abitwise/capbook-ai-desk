---
id: 20261219T113418Z-orchestrator-decision-56c84a48
kind: decision
by: orchestrator
at: 2026-12-19T11:34:18.268Z
verified_by: 
confidence: high
refs:
  - CAP-050
  - 5f4b88f7
supersedes: 
seal: sha256:977606fd8250e295cd6b1d291e73e1b25fa51c9f02349cc3c37d5555bd3c1443
---

Routing: Security/NFR review of CAP-050.

**Subject.** 67b70c49 (worktree /tmp/capdesk-cap050) against e85819e0. Code review passed (note 5f4b88f7, context `cap050-review`); engineer note 63a6aeec (`cap050-dev`); plan 13ebc0e3 (`cap050-tl`). QE (cap050-qe) may add test commits only.

**Task.**
- The new write path: what a gated dry run with `--run` stores, where, and with which checks (links, sizes, races, a run closed in between, files outside the book).
- `readonly` mode: the change in when it denies a command. Say whether a denied command can now write anything.
- The recorded bytes and their hash: CAP-051 will trust them at the owner gate. Can a proposal differ from what is later applied, or be replaced after it was recorded?
- NFR-14: owner text in the `proposal:` line and the stored files. NFR-15: the engineer's memory probe.

**Limits.** Read-only on the branch; synthetic throwaway books, removed when done (/tmp has a user quota of about 12 GB). Light files; no full suite and no heavy file. If a gate runs, keep off core 0.

**Hand-back.** One note in this context (`cap050-sec`), written from the main checkout, with the verdict, the commit, required fixes and accepted-risk items. Then run `claim.js done cap050-sec` there.
