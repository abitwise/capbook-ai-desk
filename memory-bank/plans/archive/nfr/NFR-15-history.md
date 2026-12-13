# NFR-15 history (archived text)
_Moved 2026-11-30 by ba-pm (context `gf-plan69`) so that `memory-bank/plans/nfr/NFR-15.md` stays within `BUDGETS.nfrBytes` (8192). Archive files are outside every budget. The text below is verbatim. The live rule is in NFR-15.md; where the two differ, NFR-15.md wins._

## The "Known gap" bullet as of 2026-11-30, gf-plan69 (gf-arch44 P3, gf-arch50, gf-arch57 and gf-arch65 text)

- **Known gap, owner-accepted risk (gf-arch44 P3, owner-approved 2026-11-29):** a hand-placed or hand-edited book file of more than about 3 MiB, written in a dense YAML style, can make a command that reads it abort on heap under a 1536 MiB limit: a V8 out-of-memory crash (SIGABRT or exit 134) with no JSON result. Nothing is written, because every reader and writer parses before writing, so the book is unchanged. Why: the read checks only the size and the name hash before `parseBook`, so a hand-placed file is parsed in full in any YAML style. Measured under 1536 MiB: `parseBook` aborts on a canonical policy version of 16777187 bytes (CAP-010 finding), on a schema-valid flow-style position version of 16776250 bytes, and on a 4194302-byte flow list of zeros, so no byte bound above about 3 MiB closes it. The owner rated it MEDIUM, availability only. It stays open until P4 ships: a streaming parse-work budget checked before `parseBook` builds the document (its own design subtask). P4 must ship before the first ticket that runs a book-reading command unattended is pulled. A small-file nesting DoS (nested complex keys) is tracked separately under CAP-075 Security and is not accepted by P3. (gf-arch50, owner-approved 2026-11-30) ~~**To be closed by P4, once the P4 ticket merges, and not before.**~~ (gf-arch65: see the narrowing below) The owner approved P4 option A on 2026-11-30 (ADR-0001 row "YAML parse work (P4)"; ADR-0006 "The parse-work budget (P4)"). A hand-placed file over the budget (144179200) is then refused with its reader's code before `parseDocument`, so it cannot abort the command. The worst measured shape at the budget peaks at 1360 MiB (gf-arch50 note). (gf-arch65, correction) That holds for the shapes measured then, not for every shape under the budget; see the narrowing below. ~~At that merge this bullet becomes "Closed by P4 (owner-approved 2026-11-30)", with the commit.~~ (gf-arch65: superseded by the narrowing below) Unmeasured shapes, Node 24.11 and macOS stay `UNKNOWN - verify` until the calibration test runs on the CI matrix. (gf-arch57, owner-approved 2026-11-30) K1 closes the nesting DoS once CAP-075 merges with K1 (ADR-0001 row "YAML map keys (K1, K2)"). R2 (the quadratic duplicate-key check) costs CPU, not heap, so it is outside this target. (gf-arch65) **Narrowed by CAP-094, not closed.** At CAP-094's merge this bullet does not become "Closed by P4". CAP-094 refuses files over the budget, including the three files named above. Hand-placed shapes under the budget still abort on heap (CAP-094 QE note 633b2ee1; gf-arch65): a block scalar of blank lines (16 MiB, 174 points), a flow list of aliases (4.3 MB), a double-quoted scalar with under-indented lines (2.67 MB), and 80-column lines of `]` at 1048560 bytes, which is a 1 MiB input. This is pre-existing on main, availability only, and owner-accepted MEDIUM under P3 (Security/NFR note 4948babd, C1; the owner re-confirms that acceptance with the deadline below, C4). The bullet becomes "Closed by P4 and P4b (owner-approved <date>)" when the P4 amendment (ADR-0001 row "YAML parse work (P4)", parts a to f; ticket CAP-103, gf-plan69) merges with the owner's ruling on parts b to e. If the owner declines b to e, parts a and f still ship, and the bullet stays open for the shapes that b to e bound (blank-line block scalars and lines of nodes with no indicator), rated as P3 rated them. Part f merges before the first command that reads a 1 MiB input file (CAP-010, CAP-011, CAP-020). (gf-plan69, Security C3) CAP-103 merges before whichever comes first: the first ticket that runs a book-reading command unattended is pulled, or the first of CAP-010, CAP-011, CAP-017 or CAP-020 merges a reader of an untrusted YAML input of 1 MiB or less. Unmeasured shapes, Node 24.11 and macOS stay `UNKNOWN - verify` until the calibration test runs on the CI matrix.

## Replaced 2026-12-01 (gf-arch75 path A, owner-approved 2026-12-01; applied by the Orchestrator)

Known-gap text replaced:

> (gf-arch65) **Narrowed by CAP-094, not closed.** At CAP-094's merge this bullet does not become "Closed by P4". Hand-placed shapes under the budget still abort on heap, pre-existing on main (QE note 633b2ee1): a block scalar of blank lines (16 MiB, 174 points), a flow list of aliases (4.3 MB), a double-quoted scalar with under-indented lines (2.67 MB), and 80-column lines of `]` at 1048560 bytes, a 1 MiB input. The gf-arch50 peak of 1360 MiB at the budget holds only for the shapes measured then. The owner re-confirms the MEDIUM acceptance with the deadline below (Security note 4948babd, C4). The bullet becomes "Closed by P4 and P4b (owner-approved <date>)" when the P4 amendment (ADR-0001 P4 row, parts a to f; ticket CAP-103) merges with the owner's ruling on parts b to e. If the owner declines b to e, parts a and f still ship, and the bullet stays open for the shapes that b to e bound (blank-line block scalars, lines of nodes with no indicator), rated as P3 rated them. Deadline (Security C3; gf-plan69): CAP-103 merges before the first ticket that runs a book-reading command unattended is pulled, or before the first of CAP-010, CAP-011, CAP-017 or CAP-020 merges a reader of an untrusted YAML input of 1 MiB or less. Unmeasured shapes, Node 24.11 and macOS stay `UNKNOWN - verify` until the calibration test runs on the CI matrix.

Instruments bullet, replaced phrase: "The CAP-010 JSON-flow stand-in is then at most 6225883 bytes."

## Replaced 2026-12-01 (gf-arch80 figures, CAP-103 QE note 699c03b3; applied by the Orchestrator)

Known-gap sentences replaced:

> at most 1513 MiB RSS: the CAP-094 and CAP-103 QE shapes (notes 633b2ee1, dbaecaa6, 16da8efd) and 542 block-nesting shapes from a grammar (gf-arch75). The worst block nests also complete under 1280 MiB, as `- [a]` does.

Removed from the Source line: `; the title was "at the book read bounds"`.

Struck figure removed: `~~258846~~ (gf-arch65)` (corrected to 258835 rows by gf-arch65).

## Replaced 2026-12-01 (gf-arch82, room for the gf-arch81 prices target, owner W1 note 2c547605; applied by architect-design)

Source line as it stood:

> _Source: CAP-067 Security/NFR R-067-2 (context `cap-067`, note 20261129T181910Z-security-nfr-decision-c0cd5e92) and ADR-0006 gf-arch39 (the 16 MiB bound exists for memory). Added 2026-11-29 by architect-design (gf-arch41). Retitled 2026-11-29 by architect-design (gf-arch50) to match the target as restated under P3 (owner-approved 2026-11-29). Amended 2026-11-30 by architect-design (gf-arch57): P4 option A and K1, owner-approved (context `owner-decisions`, note 020fae18). Amended 2026-11-30 (gf-arch65; applied by ba-pm gf-plan69): Known gap narrowed, not closed; history archived. Amended 2026-12-01 (gf-arch75 path A; gf-arch76 U1; gf-arch80)._

"Why 1536 MiB" bullet as it stood (its 35 per cent figure was superseded by the gf-arch44 cash-rows figure):

> - **Why 1536 MiB:** one parse of a row-shaped 16 MiB version raised the heap by about 1105 to 1124 MiB (gf-arch39; Security R-067-2, Node 26.12.1), so 1536 MiB leaves about 35 per cent headroom for one parse. Pinning the limit makes the test independent of the machine. Node's default heap limit was 4192 MiB on the measuring machine; on smaller machines it is `UNKNOWN - verify`. (gf-arch44) The densest position shape the core writes, cash rows only, has less headroom: its parse of a 16777149-byte version aborts under a 1152 MiB limit and completes under 1280 MiB, so about 17 to 25 per cent.

"Version writers and P1", sentences replaced by `(P1, owner-approved 2026-11-29; ADR-0006 "The write cap")`:

> Without a bound, that version can be any size: a measured parse of a 23615129-byte version took 1662 MiB, over this target (gf-arch39). The owner approved P1, the write cap, on 2026-11-29 (owner decisions, fifteenth set, item 2; ADR-0006 "The write cap", gf-arch39, owner-approved 2026-11-29; amended by architect-design, gf-arch43).

"Verified by", sentence removed:

> It needs more heap per byte than the gf-arch39 short-row shape, which the earlier wording named.

## Replaced 2026-12-13 (cap128-ba-follow, room under `BUDGETS.nfrBytes`; applied by ba-pm, Orchestrator note f719faf7)

No requirement line changed. The amendment log and the two history pointers were folded into one pointer on the Source line.

Source line, amendment sentence as it stood:

> Amended 2026-11-29 to 2026-12-01 (gf-arch50, gf-arch57, gf-arch65, gf-arch75, gf-arch76, gf-arch80; log in the history file) and 2026-12-01 (gf-arch81 W1, applied by gf-arch82).

Not listed there: 2026-12-13, cap-024-arch (ADR-0030 decision 2, commit 9cfb405f) added `run start` (CAP-024) to "Applies to"; that text is live and carries its own tag.

Sentences removed (the Source line now points here):

> Rationale history: the history file.

> History: `memory-bank/plans/archive/nfr/NFR-15-history.md`.
