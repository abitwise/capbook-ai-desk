---
id: 20261206T235621Z-orchestrator-decision-b8318763
kind: decision
by: orchestrator
at: 2026-12-06T23:56:21.419Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-022.md
supersedes: 
seal: sha256:9ea9239364782b160eb7f81d7993cb56d47f36b0654d30460cef11a23b429a52
---

# cap-022-qe3 brief: QE of the R-022-2 fix round at 5636c17e

Engineer claim d1826085 (context cap-022): head 5636c17e on grugops/ticket-to-pr-CAP-022 (/tmp/capdesk-cap022): T1 52d272f7 (src/core/prices/file.ts), T2 0d23098f (new test prices-listing-once.test.ts; 60 s per-test timeout added in 5636c17e, a kill bound on a new file), T3 merge 225cc9a5 of local main 66365c9e (CAP-017; 5 conflicts kept both sides). Engineer gate: 8770/8770, N=0.
Check:
- Criterion 33 (new) and that criteria 1-32 still hold after the merge with CAP-017 (outputs, codes, warning and read order, golden files byte-identical); criteria 17 and 30 especially.
- Existing-test edits against main e5ccf6e0 (the merged base): only E-1 (codes.test.ts :134-135, :169, :179, :195, :395) and E-4 (book.test.ts :188), awaiting owner sign-off; E-2, E-3, helper.test.ts run counts and check.test.ts :401 as signed. The engineer flagged test/core/model/date.test.ts, test/core/model/num.test.ts, test/core/prices/file.test.ts and test/helpers/determinism.ts as edited since c0900a9: confirm each is additive or a planned, signed line (your earlier note cfd24ca2), or name it as a stop.
- Re-run the CI-order gate once at 5636c17e (no other gate runs now).
Verdict as before (PASS / BLOCKED_NEEDS_FIX) in a typed note.
