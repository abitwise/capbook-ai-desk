---
id: 20261206T102533Z-orchestrator-decision-a2a665f7
kind: decision
by: orchestrator
at: 2026-12-06T10:25:33.434Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - 20261206T101624Z-tech-lead-decision-f5ca42ca
supersedes: 
seal: sha256:48ca571edf802e8eaa2334fbab4b0c1ca503cc7fc52b3ab23269b54f7e52e22c
---

Owner Olger replied "i approve the edits" after the Orchestrator listed every existing-test edit named in Tech Lead plan f5ca42ca. He signed by name all of CAP-017's existing-test edits at main 43bc461, as the plan states them:
- test/core/codes.test.ts: O-1 to O-5 (the 9 CAP-017 codes, count 68 -> 77, CASH_NEGATIVE in the warnings list);
- test/cli/book.test.ts: O-6, O-7 and O-8a-c;
- test/cli/out-of-band-write.test.ts: O-9a and O-9b;
- test/cli/stderr-lines.test.ts: O-10.

If CAP-022 merges first, the codes.test.ts and book.test.ts lines move. The edits are then re-declared at the new base (for example O-3 becomes 69 -> 78), and the owner confirms the re-declared lines. Any edit beyond this list still needs its own sign-off.
