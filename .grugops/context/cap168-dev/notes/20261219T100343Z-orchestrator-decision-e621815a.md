---
id: 20261219T100343Z-orchestrator-decision-e621815a
kind: decision
by: orchestrator
at: 2026-12-19T10:03:43.887Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - ad053cdd
supersedes: 
seal: sha256:d09f586e24efbc131b60fc227727781865c1cab8ae3ca4f81ee873183bf6330b
---

Routing: build CAP-168.

**Subject.** Branch `grugops/ticket-to-pr-CAP-168`, worktree /tmp/capdesk-cap168, from `main` c8f50b0f, which holds CAP-041. `npm ci` is done.

**Task.** Build the ticket by the Tech Lead plan (note ad053cdd, context `cap168-tl`), tests first. **Skip T4 and criterion 8:** the owner has not answered, so do not edit `docs/commands.md`.

**Limits.** Commit on the branch only; no push, no merge, no board move. No E-line is expected: if an existing test must change, stop that part and name it. A full gate runs on core 0: use `taskset -c 3`, light files only, and do not take or remove the suite lock. Bound probes (`timeout 300`, `--max-old-space-size=4096`). /tmp has a user quota of about 12 GB: keep scratch small and remove your own.

**Hand-back.** One note in this context (`cap168-dev`), written from the main checkout: the full commit hash, criteria with their tests, deviations from the plan, what was not run. Then run `claim.js done cap168-dev` there.
