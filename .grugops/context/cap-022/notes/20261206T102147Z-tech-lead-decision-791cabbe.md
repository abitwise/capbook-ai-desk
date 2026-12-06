---
id: 20261206T102147Z-tech-lead-decision-791cabbe
kind: decision
by: tech-lead
at: 2026-12-06T10:21:47.380Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T101937Z-tech-lead-decision-4b30db7f
  - 20261206T101933Z-tech-lead-observation-fb7e5b60
  - 20261206T101624Z-tech-lead-decision-f5ca42ca
  - CAP-017
supersedes: 
seal: sha256:0b4f03be6564b767fc490b2e5f3007eda44bf5f03287139ec4fca5fb3d29214f
---

Tech Lead, subtask cap-022-tl, 2026-12-06. Addendum to the CAP-022 plan, decision note 20261206T101937Z-tech-lead-decision-4b30db7f. It adds one existing-test edit, E-4. Everything else in that note stands.

E-4 (NEW; needs the owner's name before merge)
- File: test/cli/book.test.ts :171-181 at main 43bc461, in the case "registers init as mutating and not opening a book, and lists it in --help". It pins DEFAULT_COMMANDS as [name, opensBook, mutates] tuples.
- Edit: registering computeCommand after pricesSetCommand (task T5) needs one inserted row, ["compute", true, false], after :180 ["prices set", true, true].
- No other line in the case changes.

How it was found
- The CAP-017 plan (note 20261206T101624Z-tech-lead-decision-f5ca42ca, line 209) raised it in passing.
- I then ran a scratch spike at 43bc461 (worktree removed after). It registered a stub `compute` spec (takesAsOf true, opensBook true, mutates false, positionals 0..0) after pricesSetCommand. The stub was run twice: once returning success, and once refusing with POLICY_HEAD_NONE then POSITIONS_HEAD_NONE, as a fresh book will.
- In both runs, all of test/cli, test/kit and test/core/codes.test.ts (1200-1217 tests) failed exactly 1 test: book.test.ts:171.
- No other registry loop pins the command list:
  - the mutates list at book.test.ts:223-230 does not include a read command;
  - test/kit/role-files.test.ts:70 already lists "compute".
- Residual: the stub does not do compute's real reads. After T5 the engineer runs the full suite. Any further registry-loop failure is either a compute behaviour bug or one more declared edit for the owner.

Merge order with CAP-017: both insert a row in that list (CAP-017's "positions import"). The second to merge re-declares E-4's line at its base.

Owner sign-off list for CAP-022 is now E-1 (codes.test.ts), E-2 (helper.test.ts :170, :172, :188), E-3 (comments helper.test.ts:26 and contract.test.ts:53) and E-4 (book.test.ts :171-181, one row). Already signed: helper.test.ts :28-30, :36-38, :51 (f620ae8d) and check.test.ts :401 (2d8e0e50).
