---
id: 20261216T060237Z-orchestrator-decision-5f3425e1
kind: decision
by: orchestrator
at: 2026-12-16T06:02:37.412Z
verified_by: human:Olger Oeselg
confidence: high
refs:
  - CAP-161
  - CAP-143
  - CAP-144
  - CAP-158
  - 48e9ee2a
supersedes: 
seal: sha256:19af310e653dd0d2c1b17c9865bc5350cff08419dd8b009e82d7c27eb2882ba3
---

The Orchestrator asked, verbatim: "Do you want me to close CAP-143, CAP-144 and CAP-158 as superseded without merging them, and start CAP-161 next?" The owner answered in chat, 2026-12-16, verbatim: "yes close CAP-143, CAP-144 and CAP-158 and start CAP-161, where do you integrate these tickets, we should maybe create separate release or develop branch to integrate continuously and later create PR-s to main based on that?"

**Decision.** CAP-143, CAP-144 and CAP-158 are closed as superseded by CAP-161. None is merged. This settles OI-161-1. CAP-161 starts.

**Recording.** The board has no column for a ticket closed without a merge. The three rows go to Done, and each title starts with "Superseded by CAP-161, not merged". Their branches hold unmerged commits, so `git branch -d` would refuse them. They stay until the owner says otherwise.

**Not decided.** A separate integration branch. The owner raised it as a question; nothing in `delivery` changes until the owner chooses.
