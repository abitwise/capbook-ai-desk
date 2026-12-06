---
id: 20261130T105530Z-architect-design-decision-785643db
kind: decision
by: architect-design
at: 2026-11-30T10:55:30.885Z
verified_by: 
confidence: high
refs:
  - ADR-0011
  - CAP-097
supersedes: 
seal: sha256:a4da9ab095ea349a4a5e4bba32c2b76f1351a55dca9a9c54b4260f5437efb0a6
---

Architect/Design, subtask gf-arch64, 2026-11-30. ADR-0011 amended. The edits are marked "(gf-arch64)". File: memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md, the only file edited. Nothing was committed.

## 1. Proposal A recorded as ruled
The owner approved it on 2026-11-30 (owner-decisions note 20261130T103757Z-orchestrator-decision-7c9aeb91, item 2). `ledger adopt` accepts an untracked `strategy.md` that passes rule 6. It covers an out-of-band `strategy.md` however it was produced: by hand, derived, or written by another tool.

Dependent text was aligned:
- Status: a gf-arch64 amendment block, plus three gf-arch58 bullets annotated.
- The adopt table: the `strategy.md` row reads "modified (`OWNER_EDIT`), or new from CAP-097 on".
- Rule 5: it refuses a `strategy.md` only when it has `FILE_MODIFIED` (not-regular row). An untracked one goes to rule 6, whatever its type.
- Rule 6: it applies to `OWNER_EDIT` or `FILE_UNTRACKED`.
- The rows: the new-strategy row is not added, so `ADOPT_ROWS` stays at 12.
- "What adopt can take": `FILE_UNTRACKED` at `strategy.md` is accepted from CAP-097 on.
- The adoptable `FILE_UNTRACKED` hint arrives with CAP-097, at `strategy.md`, chosen by path. `FILE_UNTRACKED` has five hints from CAP-097 on, and CAP-086 and CAP-089 add no sixth.
- Exactly 4 fixed hints in scan.ts and writer.ts contain `capdesk ledger adopt`: the config `FILE_MODIFIED` hint, `OWNER_EDIT`, the step 2a warning (T6), and the adoptable `FILE_UNTRACKED` hint (T2).
- Also updated: "Within the rules" (one exception to the accepted inputs), the Consequences ticket lines, and Rollback. Undoing A narrows an owner approval, so it needs the owner.

## 2. Open item (a), ruled: the not-regular hint for a new file
Under A, an untracked FIFO, symlink or unreadable `strategy.md` reaches the not-regular row in rule 6. Its hint, `restore it from git, then run the command again`, has nothing to restore there.

Ruled: one row, one hint that is true in both cases. The new not-regular hint is:
`restore it from git, or move it out of the book if it is new, then run the command again`
- The message is unchanged (`strategy.md is not a regular file that can be read`, plus ` (<ERRNO>)`).
- It is fixed ASCII with no path text and no file byte (NFR-14). It is a hint change only (ADR-0007).
- The code, the row key, the row count (12) and the check order are unchanged.
- The too-large and encoding rows keep their text, because "shorten it" and "save it as UTF-8" also work for a new file.

Rejected:
- Keeping the old hint: untrue for a new file, against the gf-arch58 rule.
- A 13th row: the cap009-qe drift guard finds a row's docs line by its message, so the row would need its own message, and rule 6 would have to branch on the finding.
- A hint chosen per finding.

What it touches: `ADOPT_ROWS.notRegular.hint` in src/core/book/adopt.ts, and the `ledger adopt` table in docs/commands.md.

Two existing pins of the old hint at local main 9990a2e (`git grep`) are NOT on the owner's signed-off list:
- test/core/book/adopt.test.ts line 102;
- test/cli/ledger-adopt.test.ts line 89.

Each needs the owner's sign-off by name before merge. The Orchestrator can add both to the confirmation already owed on adopt.test.ts line 141. If the owner declines, CAP-097 ships the old hint, recorded as a known gap.

## 3. Open item (b): no earlier strategy entry is expected; one narrower UNKNOWN goes to BA/PM
- Code at 9990a2e: only scan.ts (`OWNER_EDIT`) and adopt.ts name `strategy.md`, plus a comment in init.ts. No artifact submit, digest or chain is built.
- Specs:
  - `artifact submit --kind strategy` "replaces strategy.md" (FEAT-006, CAP-033, ADR-0006). `init` writes none, so a first submit already runs with no earlier entry.
  - The chains (ADR-0013, ADR-0023) are scoped to one run's manifest `artifacts[]`. An adopt entry has `run: null` and is in no manifest, so it is never a chain head and is not counted by `SUPERSEDES_REQUIRED` or `ARTIFACT_DUPLICATE`.
  - The digest is a separate artifact under reports/ with no link to a strategy ledger entry.
  - An adopt entry at `strategy.md` already exists for `OWNER_EDIT`, so A adds no new entry form, and the ADR-0012 replay check holds.
- Resolved: no expectation for submit, the chain or the digest.
- Still `UNKNOWN - verify`, owner BA/PM, in CAP-037 with CAP-035 (SA-Q36 rule, context gf-plan3). Does a `strategy.md` whose first entry is an adopt count as "stored" for setup's configured/resume check?
  - If yes, setup skips the strategy proposal and its gate-1 Compliance review.
  - If no, setup proposes a strategy, and the submit replaces the file.
  - It does not block CAP-097.

## 4. Effect on CAP-097 criteria (BA/PM rewords)
Item (b) changes no CAP-097 criterion. Item (a) changes these:
- The texts section: add the new not-regular hint (call it R-notregular), and move "the not-regular row" out of the "Unchanged" bullet.
- Criterion 5: the untracked FIFO and symlink refusals assert the not-regular row with the R-notregular hint.
- Criterion 6: "every other row's message and hint byte-identical to main" gets one more exception, the not-regular hint. Rule 6's failed read keeps its errno suffix.
- Criterion 9: the docs table holds R-notregular. Do not add a 0-hit grep for the old hint: it is a substring of the encoding hint.
- Criterion 10: R-notregular joins the ASCII check.
- Criterion 12: adds adopt.test.ts line 102 and ledger-adopt.test.ts line 89, each needing the owner's sign-off by name before merge.
- Out of scope / criterion 11 and Test notes line 201: the noted gap becomes in scope.
- Header paragraph "ADR-0004 item 6 is amended": with A, `FILE_UNTRACKED` has five hints from CAP-097 on, not "four until CAP-086". This is wording only, not a criterion.

Criteria 1 to 4, 7 and 8 are unchanged. The count of 4 still holds: R-notregular does not contain `capdesk ledger adopt`, and it lives in adopt.ts, not in scan.ts or writer.ts.

state-check: No findings.
