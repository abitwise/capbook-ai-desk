---
id: 20261217T015211Z-compliance-officer-decision-735c73a7
kind: decision
by: compliance-officer
at: 2026-12-17T01:52:11.695Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - cap026-comp
  - 7fdcced1
  - ADR-0032
  - ADR-0004
  - ADR-0011
  - ADR-0008
  - NFR-03
  - NFR-08
  - NFR-10
  - CAP-027
  - CAP-028
  - CAP-029
  - CAP-068
  - CAP-069
  - 20261217T014925Z-security-nfr-decision-cd250c6c
supersedes: 
seal: sha256:8194d4d8f5f19583892c5c52cf5f20fbdff2ff862471fbbd61bc07ef6b2a9232
---

# CAP-026 Compliance review (cap026-comp): PASS_WITH_RISKS, advisory

Reviewed `git diff fdc9d3db 7fdcced1`, read only. No tests or probes were run; behaviour evidence is the Security note (cd250c6c) and is marked so. `compliance_regime` is `[]` and `mode` is lean, so no regime requires a control. The duties that bind come from the product: design section 11, NFR-08, NFR-03, NFR-10. No required control is missing, and nothing has to change in this diff before it merges. 5 LOW gaps, 1 INFO, 1 legal question. This is not legal advice.

## Classification
- **Shipped code stores no pack.** `BUILDERS` is empty (`src/core/packs/registry.ts:10`), so `context` gives `PACK_UNDEFINED` and no book content reaches a pack.
- **Once builders exist, a pack is CONFIDENTIAL personal financial data of the owner.** It is the same class as position versions and raw imports (0c8593ba, 9b3cf04b). By ticket scope: computed state (CAP-027); strategy, digest and owner profile (CAP-028); parsed import rows, the head version and mappings (CAP-029). Account ids can be real account numbers.
- **What is new is the copying.** One pack joins data from several files in one plaintext file, and a run can keep several packs per role.
- No credential, payment-card or special-category data by design. Nothing in the code stops an owner from typing such text into the strategy or profile.

## Data flow
- **Enters:** book files through a builder; `role`, `workflow` and `subject` from argv go into the front matter.
- **Stored:** only with `--run`: `runs/<id>/packs/<role>-<id16>.md`, a manifest `roles[]` entry, one ledger entry, and one git commit when `git.autocommit` is on.
- **Leaves:** the owner's agent reads the pack file, or the stdout of `context` and `show`, and the harness sends that to its model provider. The diff adds no network call, telemetry, push or dependency.
- **Deleted:** never by capdesk.

## Controls in place, with evidence
- **Retention is a decision, not an accident.** The owner signed "every pack is kept" (option K, 3d59074b; ADR-0032 decision 4b). That note does not discuss privacy. The missing purge path was accepted earlier for versions and imports (C1, 3ee4e62d).
- **Integrity:** the packs pattern is in `IMMUTABLE` (`src/core/book/writer.ts:112`). `test/core/book/cap026-immutable-packs.test.ts` covers other bytes and a delete. Security: an edited, deleted or linked pack blocks writes, and `ledger adopt` refuses it.
- **Audit trail:** each stored pack adds a manifest entry with the full hash, size and omitted ids, and a ledger entry that carries the run id. The ledger entry holds paths and hashes, and the commit message is `capdesk: context` plus the sequence number. Neither holds pack text.
- **Access:** storing is a write, so `--profile readonly` is refused. `show` and `context` without `--run` write nothing (Security, strace and hashes). A readonly agent can still read every section; that is the design.
- **Minimisation:** sections per role are code, not configuration. Without `--run` nothing is kept.
- **Disclosure:** `docs/privacy.md` already says context packs go to the model provider. The diff adds packs to the permanent list, and `test/docs/cap026-privacy-packs.test.ts` pins that line.
- **Test data:** the test builders and the golden pack I read are synthetic. A pattern search of the added test lines for IBAN-like strings, long digit runs and email addresses found nothing.

## Gaps
- **C26-1, LOW. `docs/privacy.md` does not say what a pack holds.** It names the folder only. The owner is not told that a pack is a copy of other book data, so removing a version or an import leaves the same figures and account ids in every pack that quoted them. With `git.autocommit` off, a pack can also keep strategy text that the book itself no longer holds. Owner: BA/PM to place it. Due: merged no later than the first real builder.
- **C26-2, LOW. The "Pushing the book" list leaves out run records.** It says the whole history goes to the git host, then lists versions, imports and the ledger. Proposals were already missing; packs now are too. Owner and due date: as C26-1, in the same edit.
- **C26-3, LOW. No builder ticket except CAP-029 has to state which personal data its packs store.** CAP-029 has condition CC-017-1 (import file name and path, owner-accepted in e38bebcc). CAP-027 and CAP-028 have nothing like it. Also, the engine stores each `--subject` as given and checks only that it is well-formed Unicode, so a builder that does not check its subjects would store free text for good. Owner: BA/PM to add it; the Tech Lead plan of each ticket answers it.
- **C26-4, LOW. The trail does not show everything the agent saw or asked for.** A `show` call, or `context` without `--run`, leaves no record; only the charter's rule to cite extra inputs covers it (`kit/charter.md:10`). The manifest also does not show a pack built for another workflow or as-of than the run's (Security S26-4). Owner: Architect, with the S26-4 ruling.
- **C26-5, LOW, known (C4, CAP-069). Pack files get default permissions,** usually readable by other local users. The writer creates them, so CAP-069's fix covers them. CAP-069 is in Backlog and due before the M0 release. Owner: BA/PM.
- **C26-6, INFO. The removal cost on the privacy page was measured for a position version only,** not for a pack. Security's result for a deleted pack matches it. No action needed for this ticket.

I also support Security's condition on S26-1. The Compliance Checker will judge from the stored pack, so forged sections there would undermine its verdict.

## What CAP-026 settles, and what waits
- **This ticket:** nothing further is required. C26-1 and C26-2 could be added now as one small docs edit, but no pack can be stored yet, so waiting misleads no one today.
- **Conditions for CAP-027, CAP-028 and CAP-029:**
  1. The first of them to merge carries the privacy page edit (C26-1, C26-2), unless it is already in.
  2. Each plan lists the personal data its packs store, says whether account ids are needed in full, and updates the page if it adds a kind of content the page does not name. CAP-068's trigger already asks for that update.
  3. Each builder refuses a subject outside its known forms before anything is stored.
  4. S26-1 is closed first (Security condition 1).

Suggested text, as a new paragraph after the list, because a test pins the packs line itself:

> A stored context pack is a copy of the parts of the book a role needed. It can hold positions, account ids, policy, strategy, profile and report text. Removing a version or an import file does not remove the copies in packs.

For the push section: "every stored version, every raw import file, every run record (proposals and context packs) and the ledger".

## Checklist
- Data classified and flow mapped: above.
- Lawful basis: not assessed, no regime set; see the legal question.
- Retention and deletion: permanent, no removal command; documented, with C26-1 and C26-2 open.
- Access controls: above, with C26-5 open.
- Audit logging: above, with C26-4 open.
- DPIA-lite (advisory): one user, local, the owner's own data. The main risks are permanent copies, exposure on a push, and the model provider. No new high risk while no builder is registered; look again at the first builder.
- SOC 2, ISO 27001, PCI evidence map: not applicable, none set.

## Open legal question, for a named human (Olger Oeselg)
Does any data-protection law apply if capdesk is run for anyone but the owner, or if a book holds another person's accounts (for example a joint account)? Permanent packs make the answer matter more, because capdesk cannot erase them. The first half is carried from 0c8593ba. Not answered here.

## Not checked
Tests, the gate and Security's probes were not rerun. Not examined: a real builder or real pack content, removal of a pack by history rewrite, the model provider's terms, any harness's own transcripts or logs, actual file modes on disk, and the merge with other branches.
