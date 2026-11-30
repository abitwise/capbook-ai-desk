---
id: 20261130T081401Z-software-engineer-decision-9953b62e
kind: decision
by: software-engineer
at: 2026-11-30T08:14:01.971Z
verified_by: 
confidence: high
refs:
  - CAP-082
supersedes: 
seal: sha256:71fe8b394544356669edfb0f79d1533c7daf51be53f940b0b07dcf2c8510f232
---

Docs-only fix for QE gap G1 (docs/commands.md, `positions diff`), branch grugops/ticket-to-pr-CAP-082.

Old: "A `positions/` that exists but cannot be listed is one `FILE_MODIFIED` (`file: positions`, `the directory cannot be listed (<ERRNO>)`) in both forms, before any `REF_*` check and without `POSITIONS_HEAD_NONE`."

New: "When the command lists `positions/` and it exists but cannot be listed, the result is one `FILE_MODIFIED` (`file: positions`, `the directory cannot be listed (<ERRNO>)`), before any `REF_NOT_FOUND` or `REF_AMBIGUOUS` check. `REF_MALFORMED` and the no-argument `POSITIONS_HEAD_NONE` (`positions: null`) need no listing, so they come first."

No code or test changed. Checks: npm ci, npm run lint, prettier --check docs/commands.md, and the four tests that read commands.md (codes, approval-surrogate-qe, escape-source, contract-qe; 47 passed).
