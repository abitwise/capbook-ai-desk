---
id: 20261206T231111Z-orchestrator-decision-4f35b6cf
kind: decision
by: orchestrator
at: 2026-12-06T23:11:11.318Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-022.md
supersedes: 
seal: sha256:dfdcc020cd0fe924fe6fce00ce9d486d4c5111838c1830ed3f58265372afd4ad
---

# cap-022-r3 brief: R-022-2 fix round (mid)

Plan: Tech Lead e9f9a22b; criteria: CAP-022 criterion 33 (BA/PM 19e020d9); owner decision d21d5905.
Worktree /tmp/capdesk-cap022, branch grugops/ticket-to-pr-CAP-022 at c0900a9.
- T1: the fix in src/core/prices/file.ts as planned (pricesFrom; readLatestPrices reads via readListedFile from the one listing; readPricesFile and prices set unchanged). Prototype diff: /tmp/claude-1000/s/303344377090/scratchpad/fix.diff.
- T2: test/core/compute/prices-listing-once.test.ts (criterion 33; listing count asserted, wall time never). Prototype: /tmp/claude-1000/s/303344377090/scratchpad/c22/test/core/compute/prices-listing-once.test.ts.
- T3: merge local main (66365c9e, holds CAP-017) into the branch with a merge commit, not a rebase; resolve the 5 conflicts by keeping both sides as the plan lists. Re-derive the E-1 (test/core/codes.test.ts) and E-4 (test/cli/book.test.ts) lines at the merged tree and declare each (file, line, old, new, why) in your note; they await the owner's sign-off by name, so any other edit to an existing test is a stop.
- Run the AGENTS.md CI-order gate once at the end (no other gate runs on this machine now) and record totals and N.
Commit on the ticket branch only. Never touch main.
