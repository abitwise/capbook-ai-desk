---
id: 20261128T173337Z-architect-design-decision-646da54f
kind: decision
by: architect-design
at: 2026-11-28T17:33:37.387Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - ADR-0026
  - ADR-0018
  - ADR-0006
  - CAP-017
  - CAP-020
  - NFR-01
  - NFR-10
  - req:FR-02
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
supersedes: 
seal: sha256:f9dbccbfff0c481b2c5a384b184412b98713575448fe81e27758832b84f28351
---

Architect/Design, gf-arch17: the cap on the refused-import error list. This answers the owner's fifth decision set, item 4 (context owner-decisions, note 20261128T172823Z-orchestrator-decision-33ae85e0). The owner allows a cap of 200 to 1000 errors plus a total count. That changes owner decision 8 (context owner-decisions, note 20261127T215026Z-orchestrator-decision-66aefe35). The question came from gf-arch15 note 20261128T085126Z-architect-design-decision-19221c3c.

Where it is written: ADR-0007 is the one place. It owns the result envelope and the refused-import contract, and it held the gf-arch15 "every failing row stays listed" bullet.
- ADR-0007 gets a Status paragraph. The gf-arch15 bullet is struck and replaced by "The error list is capped at 200".
- The refused-import paragraph gets a pointer to the new bullet.
- Alternatives, Consequences and Rollback get (gf-arch17) lines.
- ADR-0026 gets one pointer line in its Status, because its "Why 1 MiB" and Rollback text reason from "no count cap". Its text is not edited.
- ADR-0006 is not edited. ADR-0007 says to read its "every failing row" under the cap.

Ruling:
- Value: 200.
- Commands: positions import and positions add, on the dry run and the apply. It applies only when one of these checks fails:
  - the import's row check (ADR-0026 step 3 group 5);
  - the positions add batch check (ADR-0018 decision 4).
  Each includes the input file read before its stages. Other refusals of the two commands are not affected, and neither is any other command. warnings[] is never capped.
- Order kept: errors[] holds the first 200 errors in the order the check already builds them, with no new sort:
  - import: ADR-0026 stage order (CSV, header, rows), and line order within each stage (CAP-017 criteria 7, 9 and 13);
  - positions add: ADR-0018 decision 4 item 3.
  The cut counts errors, not rows.
- data.unmapped[] holds one entry for each ROW_UNMAPPED error that is kept, in the same order. Unmapped rows after the cut get no entry. data.retry_command is unchanged.
- Total count: data.errors_total, an integer. It is the number of errors the check found, which is the length errors[] would have without the cap.
  - It sits in data, next to data.unmapped[] and data.retry_command. The envelope's top-level keys do not change.
  - It is present on every result in which one of these checks fails, even when nothing was cut. It is absent on success and on other refusals.
- Truncation marker: none in JSON. The list was cut exactly when data.errors_total is greater than the length of errors[].
- Text mode: one line of fixed text with numbers only follows the last error, only when the list was cut. Example: "200 of 1234 errors shown; fix these and run the dry run again to see the rest." It is not a capdesk: <CODE>: line.
- Where the cut happens: in the library when the command builds its result, so --json and the library agree (library parity, as for the gf-arch15 64-code-point cut).
- Deterministic: same input and book give the same 200 errors, order and errors_total, so the bytes are equal (NFR-01). One constant in src/core, shared by both commands. No flag or config setting changes it.

Why 200:
- Agents read the JSON with a limited context window. Security/NFR's measurement works out to about 170 bytes per error (178 MB for 1.05 million errors).
  - 200 errors are about 34 KB, about the size of one ADR-0008 pack budget (24 to 32 KiB).
  - 1000 errors would be about 170 KB, before the larger data.unmapped[] entries.
- Every row can still be fixed. A refused import writes nothing, so a re-run costs nothing. The order is fixed, so each re-run shows the next errors. errors_total shows how much is left.
- A failure that hits every row usually has one cause (a wrong --account, a decimal comma), and the first 200 errors show it.
- Whether an M0 portfolio ever has more than 200 failing rows: UNKNOWN - verify.

Rejected:
- 1000 (several context packs of errors);
- errors_total at the top level of the envelope (a key for every command that only two use);
- a truncation flag or an ERRORS_TRUNCATED warning (says the same thing twice; adds a code);
- capping errors[] but keeping every data.unmapped[] entry (the largest part stays uncapped, and the one-to-one link breaks);
- one cap in fail() for every command (beyond the owner's answer; no other check lists one fault per row of a 1 MiB file).

NFR impact:
- NFR-10 holds: exit 2, specific codes, book unchanged.
- NFR-01 holds: no new sort.
- The gf-arch15 error-JSON residual (178 MB from a 1 MiB file) falls to about 34 KB. Parse memory stays as measured. The 1 MiB input cap stays (owner fifth set, item 5).

Open: instruments set (CAP-011) and policy validate (CAP-010) may list many per-entry faults from a 1 MiB file. Whether they can exceed 200 is UNKNOWN - verify. If they can, an amendment extends this rule to them. It is not decided here.
