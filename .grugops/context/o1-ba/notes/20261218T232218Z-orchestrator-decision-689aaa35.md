---
id: 20261218T232218Z-orchestrator-decision-689aaa35
kind: decision
by: orchestrator
at: 2026-12-18T23:22:18.668Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 640749b3
  - 4c8340c4
supersedes: 
seal: sha256:df0302bf2b664c305fd8998bd36982b32ef2c7fee6e45a24c925275de3001a81
---

Routing: two small BA/PM jobs.

1. **Cut a Backlog ticket for O-1** of Security note 640749b3 (context `cap041-sec2`): when git's stored copy of HEAD's ledger is missing from `.git/objects`, the comparison with HEAD is skipped and the write still commits. It predates CAP-041 and affects every guarded write. Design first: the Architect makes such a write refuse, or corrects ADR-0011 and accepts it. Include the open point of note 4c8340c4 (context `arch-batch54`): the corrected limit of 816fef2f is not in any ADR yet.
2. **`BLOCK_STALE` for the later warning becomes `BLOCK_OUTDATED`** in FEAT-004 line 91 and FEAT-006 lines 70, 81 and 110 (D-31-1 option A, note d264533f). Change the name only. If a line means the other case, leave it and say so.

**Limits.** Edit only the new ticket, the board's Backlog row and `_Updated:` line, FEAT-004 and FEAT-006. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`o1-ba`), then run `claim.js done o1-ba`.
