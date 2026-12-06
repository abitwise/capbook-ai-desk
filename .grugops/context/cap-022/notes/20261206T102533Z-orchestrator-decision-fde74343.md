---
id: 20261206T102533Z-orchestrator-decision-fde74343
kind: decision
by: orchestrator
at: 2026-12-06T10:25:33.479Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T101937Z-tech-lead-decision-4b30db7f
  - 20261206T102147Z-tech-lead-decision-791cabbe
supersedes: 
seal: sha256:0b3e148c07164f2facbde6071d86b59780f1bece54002341a03ec27c2b58bc3d
---

Owner Olger replied "i approve the edits" after the Orchestrator listed every existing-test edit named in Tech Lead plan 4b30db7f and addendum 791cabbe. He signed by name all of CAP-022's existing-test edits at main 43bc461:
- E-1: test/core/codes.test.ts, criterion 21 (title, count 68 -> 69, the CAP022 list, and WEIGHTS_UNAVAILABLE in the warnings list);
- E-2: test/determinism/helper.test.ts :170, :172 and :188 (12 -> 24);
- E-3: comments only, at helper.test.ts:26 and test/cli/contract.test.ts:53;
- E-4: test/cli/book.test.ts, adding ["compute", true, false] after :180.

These add to the earlier sign-offs on helper.test.ts (f620ae8d) and check.test.ts :401 (2d8e0e50). If CAP-017 merges first, E-1 and E-4 are re-declared at the new base and the owner confirms the re-declared lines. The SA-Q80 macOS fallback (raising one test's timeout to 120_000) is not covered and needs its own sign-off if it is ever used. BA/PM still has to amend criterion 13 to name E-2.
