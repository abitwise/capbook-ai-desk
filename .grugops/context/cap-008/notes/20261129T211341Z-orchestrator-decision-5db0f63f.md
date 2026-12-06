---
id: 20261129T211341Z-orchestrator-decision-5db0f63f
kind: decision
by: orchestrator
at: 2026-11-29T21:13:41.143Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - CAP-010
  - NFR-14
supersedes: 
seal: sha256:d21cf0c66e4cf2bdc35794bb5448fdde892a1c2a67e5f939f1c3867c8932c95d
---

CAP-008 after Security (note 316927bd, PASS_WITH_RISKS), 2026-11-29. The Orchestrator rules:
- S-1 MEDIUM (repository config: a partial-clone remote's uploadpack runs a command through doctor's read-only git calls when an object is missing): FIX, not accept. The Security severity override (ASVS default high to MEDIUM) is accepted under the delegation only as the rating; the fix is required before CAP-008 merges. Architect gf-arch48 picks the direction:
  - (a) the CLI sets GIT_NO_LAZY_FETCH=1 for git children (no effect below git 2.44);
  - (b) --no-lazy-fetch in gitRead's flags, which needs a git floor in ADR-0016;
  - or another way.
  If the choice needs a git version floor (a rule change), it goes to the owner.
- S-2 LOW (gitRead has no timeout; an include.path FIFO hangs doctor): fixed in the same round. A timeout gives GIT_FAILED.
- Accepted under the delegation (LOW): J7 (the readBookFile 3x hold; CAP-009 should cut it to one copy), HEAD's ledger over 64 MiB gives GIT_FAILED, a garbage branch ref reads unborn, and QE gap A. Deadlines: before CAP-009 merges. The listDir pointer (LOW) goes into one small read.ts follow-up with the J5 ENXIO pointer, before M0 (BA/PM at the next touch).
Merge order change: CAP-010 is blocked on CAP-075 (now in its third round), so CAP-008 merges BEFORE CAP-010. The Tech Lead plans allowed either order. CAP-010's rework round then resolves the codes.ts, docs, commands.ts, main.ts and book.test.ts conflicts against CAP-008.
CAP-008 integration round (cap-008-dev3, after gf-arch48):
- rebase onto local main 2269d62 (codes count 50 + 5 = 55);
- shrink the 36 MiB guard test (QE e3ef6544 recommendation; CAP-008's own unmerged test);
- the S-1 and S-2 fixes.
Then QE and Security re-check, and merge.
Board: CAP-010 moves to Blocked (waiting on CAP-075 merging, then its rework round), so the In Development slot is honest. CAP-008 moves In Security/NFR -> In Development.
