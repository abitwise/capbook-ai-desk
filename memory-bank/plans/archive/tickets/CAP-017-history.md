# CAP-017 board notes history

Archived verbatim from memory-bank/plans/tickets/CAP-017.md on 2026-12-01 by the Tech Lead (cap-tl-batch8; ticket byte budget). Live notes continue in the ticket.

- 2026-11-29: BA/PM gf-plan29 placed CAP-015 Security/NFR I3 (LOW, owner-delegated acceptance): `buildScoped` refuses an import origin for another account with a fixed `TypeError` (scope bullet, criterion 27; ADR-0021 rule 7). Deadline before this ticket merges. Size L, P1, DoR still PASS; stays in Backlog.
- 2026-11-29: BA/PM gf-plan35: the gf-plan26 CAP-065 Dependencies bullet no longer reads "if the owner approves (b)". The owner approved gf-arch31 (b) with gf-arch33 on 2026-11-29 (note 06e86e8b, item 3), so a refused-import `refusalText` prints `  <label>: <value>` lines. No criterion, size or priority changed; DoR unchanged; stays in Backlog.
- 2026-11-29: BA/PM gf-plan47 added criterion 28 (`VERSION_TOO_LARGE` on the dry run and the apply; owner-approved P1, gf-arch39) and two hard prerequisites, CAP-074 (the write cap) and CAP-075 (aliases refused in every book YAML file). Size L, P1, DoR still PASS; stays in Backlog.
- 2026-11-29: BA/PM gf-plan51 added criterion 29 for CAP-074 F-074-1 (MEDIUM, forward): the accepted and the refused store, measured in a child `--max-old-space-size=1536` on a dense cash-only 16 MiB head with `instruments.yaml` at its bound. The import drops the master reference before `storeScopedVersion`. The timeouts allow about 30 to 65 s of child work, and maxRSS is recorded. Size L, P1, DoR still PASS; stays in Backlog.
- 2026-11-30: BA/PM gf-plan62: criterion 28 gains the P4 second-message case (dry run and apply); criterion 29 re-based to post-P4 sizes; CAP-094 a hard prerequisite. Size L, P1, DoR still PASS; stays in Backlog.
- 2026-11-30: Orchestrator merge-order (CAP-094 Security C3, gf-plan69): this ticket does not merge a reader of an untrusted YAML input of 1 MiB or less before CAP-103 (P4b, at least Part A: first-error parse + alias weight) is on local main; its QE runs the CAP-103 1 MiB stray-`]` shape through its reader.

## Readiness history

Archived verbatim from the Readiness section of memory-bank/plans/tickets/CAP-017.md on 2026-12-01 by BA/PM (gf-plan92; ticket byte budget). Criteria 27, 28 and 29 named here are now CAP-122 criterion 1 and CAP-123 criteria 1 and 2.

Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees. ADR-0014 resolved its blockers (SA-Q14 part 2 and the head-moved mechanism). Re-checked 2026-11-27 by BA/PM (context `gf-plan3`): scope and criteria 1, 2, 7 and 8 now name the amended ADR-0007 refusal contract (`ROW_UNMAPPED`, `data.unmapped[]`, `add_command`, `map_command`, `retry_command`); recording a proposal with `--run` is CAP-050's (ADR-0021). Size stays M. Re-checked 2026-11-27 by BA/PM (context `gf-plan4`): the ADR-0026 codes `CURRENCY_MISMATCH`, `ROW_DUPLICATE` (moved here from CAP-016, after identifier resolution) and `ROW_ACCOUNT_MISMATCH` are named in scope and criteria 6, 9 and 10; the ADR-0025 mapping proposal is CAP-018's. Size stays M; every Definition of Ready check still holds. Re-checked 2026-11-27 by BA/PM (context `gf-plan5`): a missing `--account` is `FLAG_MISSING` (ADR-0007 as amended in gf-arch10), scope and criterion 11. Every Definition of Ready check still holds; size stays M. Re-checked 2026-11-27 by BA/PM (context `gf-plan6`): the `source` field on a `mapping` entry of `proposals[]` (gf-arch12) is CAP-018's, stated under Out of scope; no criterion changed. Every Definition of Ready check still holds; size stays M.

Re-checked 2026-11-28 by BA/PM (context `gf-plan7`) after gf-arch13 (ADR-0026 "Codes of the generic CSV reader", "Sign of imported figures", "One failing check stops the command") and the System Analyst follow-up in context `gf-analysis6`. Added: the apply without `--expect-head` is `FLAG_MISSING` (criterion 12); the nine CSV reader codes are registered and documented (criterion 14); the import's row check is placed in step 3 group 5 with its three stages, and a cell fault and an unmapped row are listed together (criterion 13); the `CASH_NEGATIVE` warning on a negative cash amount (criterion 15). Criterion 7 now names its codes. CAP-006 is added as a dependency (registry and `FLAG_MISSING`). Size stays M: registering nine codes is mechanical, and the other three items are one check, one warning and one test each. Every Definition of Ready check holds. Held in Backlog only because Ready is at its WIP limit of 8.

Re-checked 2026-11-28 by BA/PM (context `gf-plan9`) after ADR-0026 gf-arch15, ADR-0007 gf-arch15 and gf-arch17, and ADR-0002 gf-arch15. Added:
- Security/NFR L1, the input-file read with the three `INPUT_FILE_*` codes (criteria 16 to 18; the gate condition);
- L3, untrusted text in data slots, and L4, text-mode lines on the import path (criterion 22);
- the 64-code-point cut on `COLUMN_UNKNOWN` (criterion 21);
- the 200-error cap with `data.errors_total` and the `data.unmapped[]` cut (criterion 19);
- the two 1 MiB worst-case runs, now asserting exactly 200 errors (criterion 20);
- dependencies: CAP-055 (must merge first), the CAP-012 reader, and the open Architect ruling on Security/NFR question 3.

Size raised M to L. Definition of Ready: every check holds for starting analysis. Two items are named for the next steps, not as blockers to analysis:
- the question 3 ruling, which architect-design gives before development;
- POSIX quoting of the exact commands, which has no criterion yet (test notes).

Criterion 19's `data.unmapped[]` cut rests on the Architect's gf-arch17 ruling. The Architect has asked that the owner hear it, and it is not yet confirmed by the owner (context `gf-plan9` note). Held in Backlog only because Ready is at its WIP limit of 8.

Re-checked 2026-11-28 by BA/PM (context `gf-plan10`) after ADR-0007 Output and ADR-0002 rule 4 (gf-arch18).
- The question 3 dependency is resolved.
- POSIX quoting of the exact commands now has a criterion (scope bullet, criterion 23); the gf-plan9 test note is answered.
- Added: YAML escaping of the stored position version, with the raw file left as received (criterion 24), and the `instrument_draft` round trip through `instruments set --dry-run` (criterion 25). CAP-011 is named for criterion 25 only.

Size stays L, at the top of L: 25 criteria. The quoting function is pure, with normative vectors, and criteria 24 and 25 test writers built in CAP-055 and CAP-011. Split candidate, if the Tech Lead estimate exceeds L: the shell-quoting function as its own S ticket, which CAP-017 would consume. It is not split now. Definition of Ready: every check holds, and both items gf-plan9 named for later steps are closed. Unchanged: criterion 19's `data.unmapped[]` cut still awaits the owner hearing it (context `gf-plan9`). Held in Backlog only because Ready is at its WIP limit of 8.

Re-checked 2026-11-28 by BA/PM (context `gf-plan12`): CAP-012 was split (Orchestrator note 20261128T213520Z-orchestrator-decision-92a2d05c), and the shared input-file reader with the three `INPUT_FILE_*` codes is now CAP-057, which has no unmerged dependency. The reader dependency now names CAP-057 (scope, dependencies, test notes, size note); CAP-012 stays a dependency for the approval on apply. No criterion changed, size and priority unchanged, every Definition of Ready check still holds, and the column is unchanged.

Re-checked 2026-11-28 by BA/PM (context `gf-plan18`) for the ADR-0026 gf-arch22 import `NO_CHANGE` dry run with `--run`. It is placed in CAP-050 (criterion 10, `data.proposal: null`) and CAP-018 (criterion 9, `data.mapping_proposal: null`), and the scope's dry-run bullet points to both. No criterion changed, size and priority unchanged, every Definition of Ready check still holds, and the column is unchanged.

Re-checked 2026-11-29 by BA/PM (context `gf-plan27`) after the CAP-015 Security/NFR and Compliance results:
- Added: the origin free-text rule from Compliance C5 (scope bullet, criterion 26). It pins ADR-0014's existing `--source` pattern and default, and the literal `format: csv`. No new rule or code: `FLAG_VALUE_INVALID` is already registered;
- Added two hard prerequisites: CAP-064 (the path trigger, which gf-plan26 found missing) and CAP-067 (CAP-015 N4, the first CLI caller of the head read).

Size stays L. Criterion 26 is one argv check and one byte search over three files. Priority stays P1. Every Definition of Ready check still holds. The ticket now waits on three hard prerequisites before development: CAP-064, CAP-065 and CAP-067. Of those, CAP-065 is NOT READY (owner input) and CAP-064 and CAP-067 wait for CAP-007 and CAP-015 to merge. It stays in `Backlog`.

Re-checked 2026-11-29 by BA/PM (context `gf-plan29`) after the CAP-015 Security/NFR delta (I3) and its acceptance under the owner's delegation:
- Added: the core refuses an import origin whose `origin.account` differs from the change account (scope bullet, criterion 27, an NFR line, a test note). It protects the ADR-0021 rule 7 scope of the 3-`FAIL` limit. Deadline: before this ticket merges.
- No new code or dependency: the `TypeError` follows CAP-015's existing row-account check in `buildScoped`, and CAP-015 is already a dependency.

Size stays L: criterion 27 is one comparison and one core test. Priority stays P1. Every Definition of Ready check still holds: problem, scope and out of scope, INVEST, measurable criteria (an exact message, a byte-identical book, no lock), dependencies, NFR targets, test notes, size, priority, and no new blocker. The three hard prerequisites (CAP-064, CAP-065, CAP-067) are unchanged. It stays in `Backlog`.

Re-checked 2026-11-29 by BA/PM (context `gf-plan47`) after the owner approved P1 and P2 (owner decisions, fifteenth set, items 2 and 3):
- Added: criterion 28, `VERSION_TOO_LARGE` on the dry run and the apply (ADR-0006 "The write cap", gf-arch39, owner-approved 2026-11-29), with an NFR line and a test note;
- Added two hard prerequisites: CAP-074 (the write cap in `storeScopedVersion`) and CAP-075 (aliases refused in every book YAML file).

Size stays L: criterion 28 is one CLI test on a head built at test time, and the check itself is CAP-074's. Priority stays P1. Every Definition of Ready check still holds. The ticket now waits on five hard prerequisites before development: CAP-064, CAP-065, CAP-067, CAP-074 and CAP-075. It stays in `Backlog`.

Re-checked 2026-11-29 by BA/PM (context `gf-plan51`) after the CAP-074 Security/NFR forward item F-074-1 (MEDIUM, note 800cafb8) and the R-074-1 acceptance condition (Orchestrator note 23544e43). Added: criterion 29, the accepted and the refused store measured in a 1536 MiB child on a dense cash-only head with `instruments.yaml` at its bound, with the master reference dropped before the store; an NFR-15 line; two test notes (timeouts and open points). No new dependency: CAP-074 is already one. Size stays L, priority P1. Every Definition of Ready check still holds: the new criterion has exit codes, an error count, a byte compare, an absent lock and no heap abort. It stays in `Backlog`.

Readiness re-check (context gf-plan62), 2026-11-30, after the CAP-094 Tech Lead plan (note cce71516). Added: the P4 second-message case on the dry run and the apply (criterion 28); criterion 29's head, master and two cases re-based to the post-P4 sizes (computed with CAP-094's exported counter; case (b) now gets the P4 message); CAP-094 as a hard prerequisite; an NFR line. CAP-093 is not added: the owner's deadline names CAP-010, CAP-011 and CAP-020 only. Size stays L, priority P1. Every Definition of Ready check still holds: each new case has an exit code, an error count, an exact message and a byte compare. It stays in `Backlog`.

## Archived 2026-12-06 by BA/PM (cap-017-ba2; ticket byte budget)

Archived verbatim from memory-bank/plans/tickets/CAP-017.md on 2026-12-06 by BA/PM (context `cap-017`, subtask cap-017-ba2), on the Tech Lead's request in note 20261206T101624Z-tech-lead-decision-f5ca42ca. The ticket was 68545 bytes against the 65536-byte budget. Each line is as it stood in the ticket; where a Dependencies line kept a live part, the ticket keeps that part and only the struck-through text left it.

### Dependencies (struck-through and resolved lines)

- ~~(gf-plan9) CAP-012 also supplies the shared input-file reader and the three `INPUT_FILE_*` codes (ADR-0026 gf-arch15).~~ (gf-plan12) CAP-057 supplies the shared input-file reader and the three `INPUT_FILE_*` codes (ADR-0026 gf-arch15), split out of CAP-012.
- ~~(gf-plan9) Architect/Design ruling on Security/NFR question 3: escaping CSV-sourced names in the YAML the core writes (`stringifyBook`, ADR-0002 Consequences, gf-arch15). This ticket stores CSV cell values in a position version, `positions/<NNNN>-<id16>.yaml` (ADR-0006). ADR-0002 says the question must be ruled before the first ticket that writes CSV-sourced text into a book file, and names CAP-011 as the first candidate. Whether CAP-017 or CAP-011 lands first, it must be ruled before CAP-017 enters development. Owner: architect-design.~~ (gf-plan10) Resolved: ADR-0002 rule 4 (gf-arch18) rules it (context `gf-arch18`, note 20261128T180235Z-architect-design-decision-c07daeb7). CAP-055 carries the YAML half, and it is already a dependency.
- (gf-plan26) CAP-065, merged to `main` before this ticket enters development (hard prerequisite). This ticket is named in the deadline of the owner-accepted CAP-007 risk G3 (`refusalText` for import values). Security/NFR also lists its imports under the S1 trigger "the first command that builds a file path from book content, import data or agent text" (Security/NFR note 20261129T112757Z-security-nfr-decision-0d856c4a; acceptance 20261129T112835Z-orchestrator-decision-065d6b6f). ~~If the owner approves gf-arch31 option (b), a refused-import `refusalText` here prints each line as `  <label>: <value>`. If the owner says no, the G3 half drops (Security/NFR re-rates G3 before this ticket) and the S1 half stays.~~ (gf-plan35) The owner approved gf-arch31 option (b) on 2026-11-29, together with gf-arch33 (context `owner-decisions`, note 20261129T141506Z-orchestrator-decision-06e86e8b, item 3), as an owner-made ADR-0007 rule change. So a refused-import `refusalText` here prints each line as `  <label>: <value>`, and both the G3 and the S1 halves stand. No criterion here changes now. Size, priority and the Definition of Ready verdict are unchanged.
- (gf-plan91) Every line above is met at local main df8f6f1; CAP-011 is merged there and In UAT (criterion 25 only). The gf-plan69 merge-order condition is met: CAP-103 is Done.

### Test notes (struck-through and answered)

- ~~Not in this pass: POSIX shell quoting of `add_command`, `map_command` and `retry_command`. Security/NFR L5 (context `cap-016`) and ADR-0007 Output (gf-arch15) both say it is CAP-017's. No criterion carries it yet, and the quoting form is `UNKNOWN - verify`, for the Architect or the Tech Lead plan.~~ (gf-plan10) Answered: ADR-0007 Output (gf-arch18) rules the form, and criterion 23 carries it.

Answered by the cap-017-ba criterion 24 note (FEAT-003: an account id is any non-empty string):

- (gf-plan10) Criterion 24: BA/PM found no account-id format rule in ADR-0006, ADR-0014 or ADR-0026, so whether an account id may hold U+202E is `UNKNOWN - verify`. If account ids refuse it, the `NO` case stands alone.

Replaced in the ticket by the cap-017-ba2 note (the 0-byte file is one `CSV_MALFORMED`, Tech Lead note f5ca42ca):

  - Criterion 34 stands or is rewritten on the owner's B2 answer. Under the default, a 0-byte file is not a header-only file: it fails the header stage (`COLUMN_MISSING`), `UNKNOWN - verify` against the CAP-016 reader in the Tech Lead plan.

### Size and priority (superseded by the cap-017-ba paragraph)

Size L (raised from M in context `gf-plan9`). On top of the M scope, gf-arch15 and gf-arch17 add:
- the input-file check at the import level, with its FIFO, `/dev/zero` and boundary cases;
- the data-slot rule on every mapped reader problem;
- the 64-code-point cut;
- the 200-error cap with `data.errors_total`, the `data.unmapped[]` cut and the text-mode line;
- the two 1 MiB worst-case runs in two output modes.

That is seven new criteria. The reader itself (CAP-057, gf-plan12; formerly CAP-012) and the escapes (CAP-055) are built elsewhere, so the ticket is not XL. Priority P1 (MVP slice, EPIC-001).

(gf-plan51) Size stays L: criterion 29 is one child-process test with two runs and test-time fixtures, plus dropping one reference. It is still not XL.

(gf-plan92) Size stays L after the split (Tech Lead: senior, `grugops-software-engineer-senior`, sum 10; 16 files). CAP-122 (S) and CAP-123 (M) carry the moved criteria. Priority P1.

### Readiness (gf-plan91 to gf-plan94)

DoR re-check (gf-plan91), 2026-12-01, against local main df8f6f1: **PASS**, moved Backlog -> Ready. Every hard prerequisite is merged. Added: the built-state and parse-work scope bullets, the interim `map_command`, criterion 30 (`--expect-head none`, an ADR-0014 test with no criterion until now) and the registry half of criterion 14; criterion 2 loses its `--run` half; criteria 19 and 29 name the exact cut line and the CAP-011 master shape. 30 criteria. Size L (top of L; split candidate as in gf-plan10), P1.

DoR re-check (gf-plan92), 2026-12-01, after the split: **PASS**, stays in Ready. 27 criteria (1-26 and 30; 27-29 are pointers). Problem, scope and out of scope hold; the moved criteria were self-contained, and no remaining criterion depends on them. Dependencies are known: CAP-122 (Ready), CAP-021 and CAP-014 (In Development) must be on local main before the cut. NFR targets, test notes, size L and P1 hold. Named for the next step, not a blocker to Ready: Architect item A-017-1 (`map_command` value for an `instrument`-only row), due before development. (Closed 2026-12-01, gf-plan94: ruled in ADR-0007 (gf-arch86), criterion 1.)

DoR re-check (gf-plan94), 2026-12-01, after gf-arch86: **PASS**, stays in Ready. A-017-1 is ruled (ADR-0007, `map_command` `string | null`); criterion 1 states it. Scope, dependencies, NFR targets, test notes, 27 criteria, size L and P1 hold. No open Architect item.

### Board notes (2026-12-01 to 2026-12-04)

- 2026-12-01: BA/PM gf-plan91 DoR PASS at main df8f6f1, Backlog -> Ready. Criterion 30 (`--expect-head none`) added; criterion 2's `--run` half to CAP-050; registry, cut-line and P4 lines. 30 criteria, L, P1.
- 2026-12-01: Tech Lead cap-tl-batch8 (note d56b6a9f): SPLIT_REQUIRED, sum 10.
  - G (criterion 27 and the quoting vectors; mid): can be built now.
  - CAP-017 (senior): after CAP-021 and G merge.
  - B (criteria 28-29; mid): after CAP-017.
  - Back to BA/PM for the cut; stays in Ready.
  - Older notes are in memory-bank/plans/archive/tickets/CAP-017-history.md.
- 2026-12-01: BA/PM gf-plan92 cut the split: criteria 27 and 23 (vectors) to CAP-122 (S, Ready); 28-29 to CAP-123 (M, Backlog). DoR PASS, stays Ready, L, P1, 27 criteria.
  - New dependencies: CAP-122, CAP-021, CAP-014. Hold (Orchestrator decision): at In UAT until CAP-123 is on local main (R-074-1, F-074-1).
  - `map_command` for an `instrument`-only row: Architect item A-017-1 (ADR-0007 does not rule the value). Closed 2026-12-01 (gf-plan94): ADR-0007 (gf-arch86).
- 2026-12-01: BA/PM gf-plan94 applied A-017-1 (gf-arch86): criterion 1 gains the `instrument`-only row (`map_command: null`, fixed hint); scope points to ADR-0007. DoR PASS, stays Ready, L, P1, 27 criteria.
- 2026-12-04 — Local main `18da678` contains the gated CAP-014, CAP-021 and CAP-122 changes. The build-base dependencies are met; the CAP-123 UAT hold still applies.

### Trace (the per-context record after the ADR and requirement lists)

Published as refs on the BA/PM ticket notes in contexts `gf-tickets`, `gf-plan3`, `gf-plan4`, `gf-plan5`, `gf-plan6`, `gf-plan7` and `gf-plan9`. Security/NFR items L1, L3 and L4 (context `cap-016`). (gf-plan10) ADR-0007 Output (gf-arch18), ADR-0002 rule 4 (gf-arch18), ADR-0001. Security/NFR item L5 (context `cap-016`). Refs on the BA/PM note in context `gf-plan10`. (gf-plan27) Compliance C5 on CAP-015 (note 20261129T113703Z-compliance-officer-decision-0c8593ba), Security/NFR N4 on CAP-015 (note 20261129T113332Z-security-nfr-decision-de1895b0), CAP-064 path trigger. Refs on the BA/PM note in context `gf-plan27`. (gf-plan29) Security/NFR I3 on CAP-015 (note 20261129T115450Z-security-nfr-decision-0e7af8cd), accepted in Orchestrator note 20261129T115536Z-orchestrator-decision-37f3ec71; ADR-0021 rule 7. Refs on the BA/PM note in context `gf-plan29`. (gf-plan47) ADR-0006 "The write cap" and ADR-0026 `VERSION_TOO_LARGE` (gf-arch39, owner-approved 2026-11-29); ADR-0001 "YAML aliases (gf-arch42)" (gf-arch42, owner-approved 2026-11-29); NFR-15; CAP-074, CAP-075. Refs on the BA/PM note in context `gf-plan47`. (gf-plan51) NFR-15 (gf-arch44); CAP-074 Security/NFR F-074-1 and R-074-1 (note 20261129T204045Z-security-nfr-decision-800cafb8, Orchestrator note 20261129T204124Z-orchestrator-decision-23544e43). Refs on the BA/PM note in context `gf-plan51`. (gf-plan62) ADR-0026 `VERSION_TOO_LARGE` second message (gf-arch50); ADR-0001 "YAML parse work (P4)"; NFR-15, NFR-10; CAP-094 (Tech Lead note cce71516). Refs on the BA/PM note in context `gf-plan62`. (gf-plan92) Split into CAP-122 and CAP-123 (Tech Lead note d56b6a9f). Refs on the BA/PM note in context `gf-plan92`. (cap-017-ba) ADR-0014, ADR-0007 and ADR-0026 (cap-017-arch); FR-02, NFR-01, NFR-10; System Analyst note 42969241, Architect notes 1688c5bb and 98caeda4. Refs on the BA/PM notes in context `cap-017`.

## Archived 2026-12-06 by BA/PM (cap-017-ba3; ticket byte budget)

Archived verbatim from memory-bank/plans/tickets/CAP-017.md on 2026-12-06 by BA/PM (context `cap-017`, subtask cap-017-ba3), before the QE G-1 to G-3 fold (Architect note 20261206T193411Z-architect-design-decision-0be47742; owner decision 20261206T192559Z-orchestrator-decision-e38bebcc). The ticket was 65066 bytes against the 65536-byte budget. Each line is as it stood in the ticket.

### Board notes (2026-12-06, before the QE pass; each is reflected in a note in context `cap-017`)

- 2026-12-06 — Orchestrator: Ready -> In Analysis, routed to the System Analyst (task cap-017-sa), on the owner's approval in resume note 7cac7c66. Main 43bc461 (= origin/main) contains the build dependencies. DoR holds.
- 2026-12-06 — System Analyst (note 42969241): In Analysis -> In Design. Architect items: A1 identifier precedence (fall-through, disagreement, reported reason), A2 currency and account values in `message` vs ADR-0007 (both block development); A3-A5 do not block. BA/PM items B1-B7 are criteria edits, after the rulings.
- 2026-12-06 — Architect (notes 1688c5bb, 98caeda4): A1-A5 ruled in ADR-0014, ADR-0007 and ADR-0026 (cap-017-arch). A4 residual pending the owner.
- 2026-12-06 — BA/PM (cap-017-ba): rulings and B1-B7 folded. Criteria 31-35 new; 1, 3, 5, 8, 11, 15 extended. 32 criteria, L (top), P1. DoR PASS. Needs-human: B2 (empty import; default accept, criterion 34) and A4 (future `--as-of`; default accept for M0). Column unchanged; the move is the Orchestrator's.
- 2026-12-06 — Orchestrator: In Design -> Ready for Dev. Architect rulings 1688c5bb are folded by BA/PM ca7e04ac; 32 criteria, L, P1, DoR PASS at main 43bc461. Before the cut: the Tech Lead re-scores against the new criteria (plan d56b6a9f predates them), and the owner answers B2 (criterion 34) and A4 (note 437eae9f).
- 2026-12-06 — Owner Olger accepted B2 (header-only import accepted, criterion 34 stands) and A4 (mistyped future --as-of risk accepted for M0). Tech Lead re-plan dispatched.
- 2026-12-06 — BA/PM (cap-022-ba3): criterion 34's "pending the owner" marker removed (B2 accepted, note 61daf04d); text unchanged. The O-1 to O-10 list matches plan f5ca42ca, owner-signed (note a2a665f7). Column unchanged.
- 2026-12-06 — Orchestrator: Ready for Dev -> In Development, grugops-software-engineer-senior (task cap-017-dev), branch grugops/ticket-to-pr-CAP-017 from local main 43bc461. Plan f5ca42ca; test edits signed a2a665f7.
- 2026-12-06 — Candidate 182f3d4 on grugops/ticket-to-pr-CAP-017 (from main 43bc461); engineer gates green, 8594/8594, N=0 (notes 56b64cf3, 1db99473, 42e9780a). Existing-test diff matches signed O-1..O-10 (Orchestrator check). In Development -> In Review, QE task cap-017-qe. Security/NFR follows QE (A2 message kinds, F-074-1).

### Board notes (the QE gap sub-bullets of the 2026-12-06 QE pass note; ruled in note 0be47742 and the owner decision e38bebcc)

  - G-1 (low; Tech Lead, then owner): retry_command/map_command do not round-trip an --account or file name starting with `-`. Fix: print `--account=<v>`, `--source=<v>` and `--` before the file, or accept the limitation.
  - G-2 (low; Architect): a hand-edited instruments.yaml with a repeated id makes the dry run map an `instrument` cell to the first entry (dry run only; OUT_OF_BAND_PENDING is shown; apply refused). Rule like AMBIGUOUS_ISIN or record a residual.
  - G-3 (wording; BA/PM): criterion 22 should allow the labelled `  retry:` line the scope and plan require.
  - UNKNOWN - verify: criterion 23 on zsh/macOS. Host protection: main is unprotected.

### Readiness (the cap-017-ba re-check; both owner items closed, note 61daf04d)

DoR re-check (cap-017-ba), 2026-12-06, at main 43bc461, after SA note 42969241 and Architect notes 1688c5bb and 98caeda4: **PASS**. The design items are ruled: A1 and A2 (blocking), A3 and A5 (ADR-0007, ADR-0014, ADR-0026, cap-017-arch). B1 to B7 are folded: criteria 31 to 35 are new, and criteria 1, 3, 5, 8, 11 and 15 are extended. 32 criteria, numbers 1 to 26 and 30 unchanged. Problem, scope, out of scope, dependencies and NFR targets hold; no new NFR. Test notes cover the new criteria. Size L (top of L), P1. Two owner items are open; neither blocks development:
- B2, the empty import: criterion 34 is written on the recommended default (accept). It needs the owner's answer before the cut. A refusal needs an ADR-0026 code first and rewrites criterion 34 only.
- A4, the future `--as-of` residual: accept for M0 (recommended) or ask for a correction ticket. No criterion changes either way.
The board move In Design -> Ready for Dev is the Orchestrator's. (Both closed 2026-12-06: the owner, Olger, accepted B2 and A4, Orchestrator note 61daf04d.)

### Test notes (answered by Compliance note 20261206T122019Z-compliance-officer-observation-aa257dc4)

  - Compliance C5: the import file path as given appears in `data.retry_command` and `map_command` (output only). Whether a stored run artifact can quote a dry-run result is `UNKNOWN - verify`, for the Compliance Officer.

### Tech Lead plan (the closed BA/PM request at the end of the merge-order line)

BA/PM: the ticket is over its 65536-byte budget, and the criterion 34 0-byte note needs a fix. (Both done, cap-017-ba2, note f0f74f39.)

### Criteria text replaced by the G-1 and G-3 fold (cap-017-ba3)

- Criterion 22, text mode, as it stood: "**And when** it runs in text mode, **then** stderr holds exactly one line starting with `capdesk:` for that problem, plus at most its hint line."
- Criterion 23, second bullet, as it stood:

   - `retry_command` holds the account as `'A 1'`, and `map_command` holds the `--map` value as one single-quoted argument in which the symbol's `'` is written `'\''`;

### Scope (the superseded owner-pending text of the B2 and A4 bullets; closed by note 61daf04d)

- (cap-017-ba, SA E5 and B2) **Empty import: a file holding only the header row.** Pending the owner (Needs-human in the BA/PM note, context `cap-017`). Criterion 34 is written on the BA/PM recommended default: accepted, as any other import. The account's rows are replaced whole by none (ADR-0014; FEAT-003 relies on this for a removal that is not a sale), and the dry-run diff shows every removed row before the approval. The version schema allows an account entry with zero rows (Architect note 98caeda4). If the owner chooses a refusal instead, the Architect adds a code to ADR-0026 first, and criterion 34 is rewritten before the cut. (cap-017-ba2) Closed 2026-12-06: the owner, Olger, accepted the default (Orchestrator note 61daf04d); criterion 34 stands.
- (cap-017-ba) **Accepted residuals (ADR-0014 Consequences, cap-017-arch).** A4: a mistyped future `--as-of` locks the account against later true dates, with no M0 recovery; no clock check (NFR-01). Pending the owner's acceptance (Needs-human in the BA/PM note); it does not block development. (cap-017-ba2) Closed 2026-12-06: the owner, Olger, accepted A4 for M0 (Orchestrator note 61daf04d). Criterion 31 tests the mitigation the Architect relies on: the dry-run diff shows the account's new `as_of` before the approval. A5: a file edited between the dry run and the apply, outside a run, is applied as read; `origin.file` records its hash. No criterion.

### Size and priority (the cap-017-ba paragraph, superseded by the cap-017-ba3 statement)

(cap-017-ba) Size stays L, at the top of L. Five criteria are added (31 to 35) and six are extended (1, 3, 5, 8, 11, 15); 32 criteria in all. The new code is small and sits in files the plan already touches:
- the agreement step in the identifier resolution, and two more `reason` and hint values;
- two `--expect-head` checks in `checkFlags`.
`AS_OF_BEFORE_HEAD`, `NO_CHANGE`, the empty import under the default and the `FILE_*` reads already exist in `buildScoped` and the readers; those criteria are tests. No new file or dependency. It is not XL. The Tech Lead re-scores at the plan refresh; if the sum passes the senior band, the cut seam is criteria 33 and 35 (flag forms and book-read faults), which stand apart from the import path. Criterion 32 cannot move out: without it a row whose identifiers disagree would map silently (FR-02, invariant 6). Priority P1.

### Header (the gf-plan92 split note; criteria 27 to 29 and Out of scope carry the pointers)

(gf-plan92) Split on the Tech Lead's `SPLIT_REQUIRED` (note d56b6a9f). Criterion 27 and the quoting-vector half of criterion 23 moved to CAP-122, the plan's G (criteria 1 and 2 there). Criteria 28 and 29 moved to CAP-123, the plan's B (criteria 1 and 2 there). The criterion numbers here are kept, so that the Tech Lead plan's references stay valid. Each criterion lives in one ticket only.

### Dependencies (a resolved pointer line and three closed sentences, removed from the CAP-065, CAP-064 and CAP-067 lines)

- (gf-plan47, gf-plan62; gf-plan92) The CAP-074 and CAP-094 hard-prerequisite lines moved to CAP-123 with criteria 28 and 29. Both are Done, on local main.
- From the CAP-065 line: "No criterion here changes now. Size, priority and the Definition of Ready verdict are unchanged."
- From the CAP-064 line: "gf-plan26 found the line missing (note 20261129T113710Z-ba-pm-decision-c71852b6, item 5)."
- From the CAP-067 line: "If the Orchestrator folds N4 into CAP-015's pre-merge fix instead, this line is struck through."

### NFRs touched (the moved-lines pointer)

- (gf-plan29, gf-plan47, gf-plan51, gf-plan62; gf-plan92) The NFR lines for criteria 27 (ADR-0021 rule 7) and 28 and 29 (NFR-15 and NFR-10 at the write bounds, after P4) moved to CAP-122 and CAP-123. The F-074-1 floor stays here (scope).

### Test notes (the moved-notes pointer, and the criterion 20 note answered by QE note 20261206T115322Z-qe-e2e-observation-1a6721c7: "20 PASS")

- Criterion 20: Security/NFR marked text mode at 1 MiB `UNKNOWN - verify`. If text mode fails at that size, the cap is lowered by an ADR-0026 amendment before release.
- (gf-plan29, gf-plan47, gf-plan51; gf-plan92) The test notes for criteria 27, 28 and 29 moved with them to CAP-122 and CAP-123.

### Scope (the `data.unmapped[]` bullet as it stood before the G-1 and G-2 fold: four `reason` values and the two-argument `--map` form)

  - `data.unmapped[]`: one entry per unmapped row, `{line, account, identifiers{instrument?, isin?, symbol?}, currency?, reason, instrument_draft, add_command, map_command}`. `reason` is `NOT_IN_MASTER`, `AMBIGUOUS_ISIN`, `AMBIGUOUS_SYMBOL` or (cap-017-ba; ADR-0014 cap-017-arch) `IDENTIFIERS_DISAGREE`, and `docs/commands.md` lists the four values. `instrument_draft` carries the row's identifiers and currency, with `id`, `name`, `type` and `sleeve` null, never guessed. `add_command` is the exact `capdesk instruments set .capdesk/scratch/instruments-add.yaml --dry-run` (ADR-0009). `map_command` is the exact import re-run with `--map <isin|symbol>:<value>=<instrument-id>` (ADR-0014). (gf-plan94) For a row whose only identifier is the `instrument` cell, `map_command` is `null` and the `ROW_UNMAPPED` hint is fixed: ADR-0007, "Refused import" (gf-arch86, A-017-1). (cap-017-ba; ADR-0007 "Multi-identifier rows", cap-017-arch, which supersedes the gf-arch86 condition and includes it) `map_command` is `null` exactly when the row carries an `instrument` cell, whatever else it carries, or when `reason` is `IDENTIFIERS_DISAGREE`. Otherwise its `--map` kind is `isin` for `AMBIGUOUS_ISIN`, `symbol` for `AMBIGUOUS_SYMBOL`, and for `NOT_IN_MASTER` `isin` when the row carries one, otherwise `symbol`. The hint is fixed text per case: the gf-arch86 hint for a row with an `instrument` cell and `NOT_IN_MASTER`; `the row's identifiers name different instruments in the instrument master; correct the row or the instrument master and run the retry command` for `IDENTIFIERS_DISAGREE`; the Tech Lead plan's text for every other reason. `add_command` stays a string on every entry.
