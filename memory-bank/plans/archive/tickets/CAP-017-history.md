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
