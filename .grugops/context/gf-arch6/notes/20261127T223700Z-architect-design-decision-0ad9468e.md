---
id: 20261127T223700Z-architect-design-decision-0ad9468e
kind: decision
by: architect-design
at: 2026-11-27T22:37:00.027Z
verified_by: 
confidence: high
refs:
  - ADR-0026
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - ADR-0007
  - ADR-0008
  - ADR-0011
  - ADR-0014
  - ADR-0018
  - ADR-0023
  - ADR-0025
  - CAP-006
  - CAP-007
  - CAP-016
  - CAP-017
  - CAP-021
  - CAP-022
  - CAP-030
  - CAP-009
  - CAP-026
  - FEAT-001
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - EPIC-001
  - NFR-10
supersedes: 
seal: sha256:3080569240e30cfd345332ecb83c5e020f9f684c6d1d55951bd68b39d497bfaf
---

ADR-0026 (new, accepted): codes for the remaining M0 refusals. Every code exits 2 with the book unchanged (NFR-10), and all go into the CAP-006 registry and docs/commands.md.

- Duplicate import rows (same instrument, or same cash currency, in the scoped account, checked after identifier resolution): ROW_DUPLICATE. One error per repeated row, naming the first row's line. Part of the refused-import contract: every row listed, nothing written.
- A row account that differs from --account: ROW_ACCOUNT_MISMATCH. This BA/PM rule had no code either.
- A row currency, or a `prices set --currency` (with or without --correct), that differs from the master: CURRENCY_MISMATCH (reused from ADR-0018).
- `init` where .capdesk/ exists: BOOK_EXISTS, checked first. Any other non-empty directory, meaning anything other than an empty dir or an empty git repo: INIT_TARGET_NOT_EMPTY. It names the directory and the entries found, sorted with byCodeUnit, .git excluded.
- --book (or the working directory) not a book: NOT_A_BOOK. A book means .capdesk/ledger.jsonl exists. Applies to every command except init, --version and --help.
- A head needed but none:
  - POSITIONS_HEAD_NONE and POLICY_HEAD_NONE, for compute, `render` of a block whose inputs include that head, and `context` builders that need computed state. Both are listed when both heads are missing.
  - `run start` with no heads is not refused.
  - Refusing compute with no policy head is an Architect default. The behaviour is still BA/PM's call.
- Same bytes twice: ARTIFACT_DUPLICATE. A second artifact with no supersedes: SUPERSEDES_REQUIRED. Both from ADR-0023.
- `ledger adopt` of a path with no pending finding: NOTHING_TO_ADOPT, per path, all-or-nothing.
- `context` for a role and workflow pair with no builder: PACK_UNDEFINED. It names the pair and lists the workflows that role serves. This confirms the proposed exit 2.
- A Compliance subject that is not a proposal of the run: PROPOSAL_NOT_IN_RUN (ADR-0025).

Rejected:
- One generic code.
- A separate PRICE_CURRENCY_MISMATCH.
- Merging duplicate rows. BA/PM chose to refuse; a later source adapter can merge lot rows before mapping.
- `init` on an existing book as a no-op.

Amends ADR-0007, ADR-0008, ADR-0011 and ADR-0014 (whose open Consequences line is struck).

Tickets: CAP-006, CAP-007, CAP-016, CAP-017, CAP-021, CAP-022, CAP-030, CAP-009, CAP-026.

FEAT cells to update (System Analyst, `## Behavior` only): FEAT-001 rows for adopt, init and --book; FEAT-003 rows for duplicate rows and row currency; FEAT-004 rows for prices currency, no version and no policy head; FEAT-005 role/workflow pair; FEAT-006 same bytes and second chain.
