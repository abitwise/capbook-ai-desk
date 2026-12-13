---
id: 20261213T225620Z-orchestrator-decision-9aead783
kind: decision
by: orchestrator
at: 2026-12-13T22:56:20Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - cap112-ba-timeout
  - 8a0ece07
  - 16c003f1
  - test/core/positions/cap015-qe2.test.ts
  - CAP-135
  - CAP-140
supersedes: 
seal: sha256:c7377356d46d5b6a642d5375a3bab32d9d069405e555ace83b0e08f91c6faf1c
---

Routing cap112-ba-timeout -> grugops-ba-pm.

CAP-112's back-check (engineer notes 8a0ece07, 16c003f1) found one light call over the 2500 ms CAP-112 threshold with no declared timeout and no ticket: `test/core/positions/cap015-qe2.test.ts:233`, `it.each(cases)("refuses $name before any write; ...")`, rows "1e3" 2715 ms and "NaN" 2913 ms on hosted macOS in cancelled run 48060265482 (job 147456247321). CAP-135 sized only line 257 of the same file.

Cut a new ticket in the house pattern of CAP-135/137/138/139/140 ("N more light calls at 50%+ of the 5000 ms default on hosted macOS get a declared timeout (CAP-112 rule)"): the declared timeout T = 2x the hosted macOS max rounded up to the next 5000, minimum 10000 (2x2913 = 5826 -> 10000); it edits an existing test, so it carries E-1 for the owner's name before merge. Check first that no open ticket already holds line 233 (search tickets and in-flight branches). Status Ready if it meets the Definition of Ready by the house pattern (prior ones went Ready quickly), with a Board row. Do not start or score. Planning files only; no runs, no `git stash`, no push, no main; retry on index.lock. Note in context cap-112; `claim.js done cap112-ba-timeout`.
