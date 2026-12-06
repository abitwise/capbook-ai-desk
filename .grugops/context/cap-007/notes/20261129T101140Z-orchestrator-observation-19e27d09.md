---
id: 20261129T101140Z-orchestrator-observation-19e27d09
kind: observation
by: orchestrator
at: 2026-11-29T10:11:40.375Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
supersedes: 
seal: sha256:7e4963417f88986b75c9359abdc75ed4672bd7f756981cc9277806829ff751b1
---

Orchestrator clean-room re-check of the CAP-007 hand-off round (cap-007-r3), 2026-11-29. Branch grugops/ticket-to-pr-CAP-007, ff1d081..a6b8fff (71f7a75 H1+H2+H3; a6b8fff H4/R2). 9 files, +343/-21. Removed test lines: only 3 import-list lines in existing test files, each re-added with more names; book-sec.test.ts and writer-qe*.test.ts byte-unchanged; no raw non-ASCII and no backslash-u escape in the diff. In the engineer worktree: lint 0, typecheck 0, build 0, vitest 1102/1102 (0 failed, 0 pending, 0 todo), check-licences ok. Engineer notes: Resolved: 20261129T101041Z-software-engineer-decision-220944f6, observation 20261129T101044Z-software-engineer-observation-309d01f5 (H3 built; optional writer re-check before takeLock not built, listed for Security; config-is-a-directory now CONFIG_INVALID instead of INTERNAL_ERROR). Next (hand-off plan 4a25662a): Tech Lead step 17 check of the diff behind Resolved: (subtask cap-007-tl6), then QE short re-review, then Security/NFR re-check of R1 and R2. Not run here: macOS and Node 24.11 (CI matrix).
