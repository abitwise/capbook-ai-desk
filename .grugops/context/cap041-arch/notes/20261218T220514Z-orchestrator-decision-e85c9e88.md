---
id: 20261218T220514Z-orchestrator-decision-e85c9e88
kind: decision
by: orchestrator
at: 2026-12-18T22:05:14.879Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 98705310
  - ADR-0036
supersedes: 
seal: sha256:7a107e4887a55f3daaa69b6f0904a5890c603b8bf6438e455b48054e59204235
---

Routing: design rulings on CAP-041 before its code review and QE.

**Subject.** Engineer note 98705310 (context `cap041-dev`), head 8aceb41e, base e644e595 (`git diff e644e595 8aceb41e`, worktree /tmp/capdesk-cap041). Plan 6e742316 (`cap041-tl`), your note 6a8f669d (`arch-046-041`), ADR-0036, ADR-0005, ADR-0011, ADR-0026.

**Rule on each of these, against the accepted ADRs and the ticket's criteria.** Read the code; do not rely on the note alone.
- The plan's four choices: reader shape, record trust floor, `KIT_INVALID` at exit 1, the name `ADAPTER_ANCESTOR_FILE`.
- The deviations: the commit after the adapter files; the "restore from git" hint; the other items in the note's "Where I differ" list.
- The three gaps: a crash during an upgrade, a ledgered record the reader refuses, and an `AGENTS.md` that grows past 65536 bytes. For each: fix in this ticket, follow-up ticket, or accepted limit, and why.

For each code change you ask for, state the exact behaviour and the test that proves it, so the engineer needs no further design input.

**Stop line.** If a ruling needs a change to a criterion or to what an accepted ADR decides, do not make it: write the question for the owner, with your recommendation. A pointer row that only records an already planned code (the ADR-0026 table pointer of the plan) may be drafted in your note, not applied.

**Limits.** Read-only on code and ADR files. The main checkout holds your uncommitted CAP-160 text; leave it. No test run except a bounded scratch probe. Do not move the board.

**Hand-back.** One note in this context (`cap041-arch`), then run `claim.js done cap041-arch`.
