---
id: 20261206T222452Z-orchestrator-decision-a43e5539
kind: decision
by: orchestrator
at: 2026-12-06T22:24:52.917Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-022.md
supersedes: 
seal: sha256:97f4af354d6c3688110b7a12bff02624554b50455c7b14b2488c3ff653b3970f
---

# cap-022-ba5 brief: fold the R-022-2 fix plan into CAP-022

Tech Lead plan e9f9a22b (context cap-022) for the owner-decided R-022-2 fix (d21d5905).
- Add criterion 33 as the Tech Lead proposes (prices/ listed exactly once at 64 dated files; no directory listed more than with 1 file; latest close used), in the ticket's criteria style; keep criteria 1 to 32 unchanged.
- Close the "UNKNOWN - verify" timing in the test notes (about line 135) with the Tech Lead's numbers, marked indicative.
- Replace the declared test-edit lines E-1 (test/core/codes.test.ts) and E-4 (test/cli/book.test.ts) by the post-CAP-017 lines in note e9f9a22b, marked "awaiting owner sign-off by name"; E-2, E-3 and check.test.ts :401 stay signed.
- The ticket is about 61.5 KB against the 65,536-byte budget: archive resolved history to memory-bank/plans/archive/tickets/CAP-022-history.md verbatim first if needed. Run node tools/grugops/state-check.js . before handing back. Do not move the ticket's column.
