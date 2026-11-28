---
id: 20261128T213520Z-orchestrator-decision-92a2d05c
kind: decision
by: orchestrator
at: 2026-11-28T21:35:20.898Z
verified_by: 
confidence: high
refs:
  - CAP-012
supersedes: 
seal: sha256:62c66f79d11c33fb867a25277500c62ea8885a5065d65b160a4995e954813f9e
---

Routing decision (Orchestrator), 2026-11-28: accept the Tech Lead's recommended split of CAP-012 (plan 20261128T213416Z-tech-lead-decision-159ffbaa). The shared input-file reader (T1, T2; criterion 8; the three INPUT_FILE_* codes and src/core/book/input-file.ts) becomes its own ticket, cut by BA/PM (subtask gf-plan12), branch from main now, indicative mid. CAP-012 keeps T3-T9 and criteria 1-7 and depends on the new reader ticket and CAP-007; it is re-planned at step 2 after the Architect rules the three approval-flag points (subtask gf-arch20). Reasons, from the plan: the reader is off CAP-007's path and can start today; a small security-sensitive PR is easier to review; the approval part has open points. Known cost: one more ticket and a third branch adding rows to src/core/codes.ts, test/core/codes.test.ts and docs/commands.md (rebase order: whichever merges later extends the exact-count codes test, never loosens it).
