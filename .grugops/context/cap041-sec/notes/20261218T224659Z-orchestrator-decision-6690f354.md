---
id: 20261218T224659Z-orchestrator-decision-6690f354
kind: decision
by: orchestrator
at: 2026-12-18T22:46:59.447Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 433c2282
  - 9c40f68b
supersedes: 
seal: sha256:9c445a7524ef73f12ca1e17532ebb61e9098054c55c5c3a7bb3f9e421c08ff3a
---

Routing: Security/NFR review of CAP-041 (`adapter generate`).

**Subject.** `git diff e644e595..433c2282`, branch `grugops/ticket-to-pr-CAP-041`, worktree /tmp/capdesk-cap041. Ticket `memory-bank/plans/tickets/CAP-041.md`; ADR-0036, ADR-0005, ADR-0011; your CAP-039 conditions R1 and R2 (a1f8d461, ad8cd6fe).

**Why it is triggered.** The command writes, replaces and removes files in a user's book that the ledger does not hold, walks parent directories, and writes the `.claude/settings.json` that carries the ask-rule.

**Look at these, and at what they miss:**
- whether R1 and R2 are met;
- two limits the Architect accepted (20e4e3d3, context `cap041-arch`): the trust floor does not check the ledger chain; a crash in the clear step can leave the ask-rule missing until the rerun;
- review 9c40f68b (context `cap041-review`) F1 and F2, and their fix 99dbc973 (context `cap041-fix2`): the short write, the file mode, the group exception, and the ACL risk the engineer names by reasoning only;
- what can be removed or overwritten through a forged or edited install record, a symlink, or a path in the kit;
- messages and errors: no file content, secret or untrusted text in them.

Rate each finding and say whether it blocks. Severity is yours; only the owner may override it. A finding on this ticket goes back with it; one that is not goes to a new ticket.

**Limits.** Read-only on the branch. Bounded scratch probes on throwaway books only. No full suite and no heavy file.

**Hand-back.** One note in this context (`cap041-sec`), written from the main checkout, with the verdict, the commit, the required fixes and the accepted risks. `human_admission` is off, so a `finding` note is refused: use the kind AGENTS.md "Security/NFR findings" describes. Then run `claim.js done cap041-sec` there. Do not move the board.
