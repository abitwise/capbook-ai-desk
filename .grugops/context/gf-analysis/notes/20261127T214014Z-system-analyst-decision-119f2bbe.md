---
id: 20261127T214014Z-system-analyst-decision-119f2bbe
kind: decision
by: system-analyst
at: 2026-11-27T21:40:14.821Z
verified_by: 
confidence: medium
refs:
  - FEAT-003
  - FEAT-004
  - req:FR-02
  - req:FR-04
  - ADR-0003
  - ADR-0006
supersedes: 
seal: sha256:3d1f6fe63b7a3093c10c1ee1b3f9a192e7a5a18a0c5ce24877304d51eefa8454
---

Answers to the System Analyst questions in architect-design claim 20261127T213736Z-architect-design-claim-bd1f0e97, items 5 to 7.

5. Recording the owner's confirmation at setup: see the gf-analysis decision note on M0 owner confirmation. The rules (order, per item, content, testable result) are set there. The storage location is handed back to the Architect; the manifest gate entry is the candidate that needs no journal.

6. Price corrections. M0 has manual prices only, so an owner typo is the likeliest data error in M0. ADR-0006 refuses a conflicting re-set (PRICE_CONFLICT). The only remaining route is an out-of-band edit plus `ledger adopt`, which is the path the ledger exists to flag. Consequence: an artifact rendered with the old price then fails a later verify with BLOCK_INPUT_MISSING. The prices= ref is a derived selection hash, and after the edit it can no longer be rebuilt. This is SA-Q29, open for BA/PM with the Architect:
   (a) accept "edit + adopt" as the M0 correction route and document it, accepting INPUT_MISSING on older artifacts; or
   (b) bring a deliberate, ledgered correction (with a reason) into M0, and decide how older artifacts verify after it.
   The analyst does not choose. Neither option guesses data.

7. A CSV holding several accounts: CONFIRMED as the behaviour the design implies. Design 9.2 scopes an import to one account, FR-02 is all-or-nothing, and invariant 6 forbids guessing. Silently skipping rows of other accounts would break all three. Expected result: exit 2, every foreign-account row listed with its line number, book unchanged. The owner splits the file and imports per account. Importing a multi-account export as several scoped imports in one command would be a later feature request, not M0.
