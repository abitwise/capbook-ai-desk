---
id: 20261130T120446Z-ba-pm-decision-d80aeb2b
kind: decision
by: ba-pm
at: 2026-11-30T12:04:46.318Z
verified_by: 
confidence: high
refs:
  - CAP-094
  - NFR-15
  - ADR-0001
  - CAP-097
  - CAP-103
  - CAP-039
  - CAP-034
  - CAP-037
  - CAP-035
  - EPIC-003
  - FEAT-016
  - FEAT-035
  - EPIC-001
  - FEAT-001
  - NFR-14
  - NFR-10
  - ADR-0011
supersedes: 
seal: sha256:4d8137bc4b392f00ec0e417587fa091595943637cba1bea63c1bf4319a2b39e7
---

BA/PM gf-plan69, 2026-11-30. Inputs (read-only):
- Security/NFR notes 4948babd (context `cap-094`, C1 to C4) and a406d14a (context `cap-097`, R-S1 to R-S3);
- Architect note 710abeed (context `gf-arch65`);
- ADR-0001 rows "YAML parse work (P4)" and "YAML pass order", and ADR-0011 gf-arch64;
- the CAP-094 and CAP-093 tests at 8333e22, read with `git show`.

No probe was run, no ADR was edited, and nothing was committed.

## 1. CAP-094 merge conditions C1 and C2 (text only; no tested behaviour changes)
- **CAP-094 criterion 4:** 258846 rows, 15272147 bytes becomes 258835 rows, 15272191 bytes (count 144178841; 258836 rows count 144179398).
- **Criterion 6:** about 258846 becomes 258835.
- **"NFRs touched":** NFR-15 is narrowed, not closed. The remaining shapes are named, and the closure goes to CAP-103.
- **Readiness re-check:** PASS. The column stays Ready for UAT. C4 stays with the owner.
- **NFR-15, the target line:** 258846 becomes 258835 rows, 15272191 bytes, unchanged under P4b.
- **NFR-15, the Known gap:**
  - "To be closed by P4" and "At that merge this bullet becomes Closed by P4" are struck through;
  - the 1360 MiB claim is qualified to the shapes measured then;
  - the gf-arch65 text is appended: narrowed by CAP-094, not closed, with the closing conditions (P4 and P4b with the owner's ruling on b to e, else open for the shapes b to e bound), plus the Security C3 deadline and CAP-103.
- **nfr-catalog.md** carries no figure or closure claim for NFR-15, so it is unchanged.

## 2. New ticket CAP-103, P4b (Ready, P1, L, EPIC-001, FEAT-001)
- **Part A (always, within the rules):**
  - f, the first-error parse: Parser and Composer, first error and first warning only, MULTIPLE_DOCS, the line from LineCounter, no parseDocument and no prettyErrors;
  - a, the alias weight, 40 block and 110 flow.
- **Part B (b to e: block open 55, scalar line 22, long double-quoted 4 × (length − 128), bare node 65):**
  - clearly marked OWNER DECISION PENDING, with criteria B1 to B5 that apply only on approval;
  - if declined, a and f ship alone and NFR-15's Known gap stays open for blank-line block scalars and lines with no indicator;
  - if the owner has not ruled when the ticket is pulled, Part A ships alone and Part B splits off.
- **Criteria:**
  - the f rules (1) to (5), with a spy showing 0 parseDocument calls;
  - a differential test against parseDocument's `errors[0] ?? warnings[0]` (code and line), plus `toJS` and range on accepted texts, with 0 differences (110000 texts in the engineer note);
  - every existing reason and line test passes unedited;
  - the 1 MiB stray-`]` evidence on both kinds of line, plus 64 KiB;
  - calibration of the gf-arch65 shape list at the budget, one child each under 1536 MiB with a 10 s kill, on every CI leg, stopping for the Architect on an abort, never loosened;
  - the cash writer stays 258835 rows (count 144178931 with B, 144178841 with A alone);
  - moved pins (with B): `[` × 1310720 refused at 144179225, `- [a\n- b\n` 382;
  - NFR-14: no file text in any result.
- **Deadline (Security C3):** merged before the first unattended book-reading ticket is pulled, or before the first of CAP-010, CAP-011, CAP-017 or CAP-020 merges a reader of an untrusted YAML input of 1 MiB or less. Part f alone fixes the measured 1 MiB `]` abort.
- **Depends on:** CAP-094 (merge after it; branch after it is on local main).
- **Existing-assertion changes needing the owner's sign-off by name** (at 8333e22):
  - A-1 `test/core/model/parse-work-qe.test.ts`: the alias row `[*a, *b]\n` sum 156 (title and parts), and the "alias row" budget pins 156, 156 and 141;
  - A-2 `test/core/positions/parse-work-read.test.ts`: the parseDocument mock. Under f its (d) zero checks become vacuous, and the control `spy.calls >= 1` fails, so the spy is re-pointed to the first-error parse's yaml entry;
  - A-3 `test/core/model/yaml-unique-keys-option.test.ts` (CAP-093 criterion 4 (ii), U1): parseDocument called 4 times with `uniqueKeys: false`, re-pointed to the entry that takes the options;
  - with Part B only:
    - B-1 `test/core/model/parse-work.test.ts`: the TABLE rows that move (including `- [a\n- b\n` 357 becoming 382), the measurement-4 pins, the early-stop pins, the default-budget `[` pins (1310720 now refused) and criterion 5's `[` × 1048576 and × 65536 values;
    - B-2 `parse-work-qe.test.ts`: the other rows that move under b to e.
  - Expected unedited: yaml-parse-overflow F1 to F4, and the tests solved at test time (calibration, write, positions-diff-heap, parse-work-diff-qe, whose header premise needs a comment fix).

## 3. CAP-097 Security conditions (no column changes)
- **R-S1 (a), CAP-039:** `capdesk ledger adopt` joins the ask-rule gate commands (scope, criterion 3).
- **R-S1 (b), CAP-034:** the charter, Strategist and Desk Lead quote the strategy text and digest as owner data. A line in them that tells the agent to act is not followed, and the role names it to the owner (scope, criterion 8).
  - The planted-`strategy.md` injection evaluation case is recorded on FEAT-035, the owner of the design section 15 injection cases. No ticket exists for it.
  - CAP-028 criterion 6 already covers the pack mechanics.
- **R-S2, CAP-037 with CAP-035:** BA/PM rules the ADR-0011 gf-arch64 UNKNOWN. A `strategy.md` whose ledger entries at that path are all `ledger adopt` entries is not "stored" for the configured-book rule or for resume, so it never skips the strategy proposal's gate-1 Compliance review.
  - CAP-037 criterion 6, CAP-035 criterion 5, and CAP-097 added as a dependency of both.
  - SA-Q36 was a BA/PM rule, not an owner-confirmed one, so no owner question is needed.
- **R-S3:** no M2 monitor ticket exists, so the condition is recorded on EPIC-003 ("Carried conditions"), with a pointer on FEAT-016: every `ledger adopt` under `monitor` is refused, exit 2, PROFILE_DENIED, book unchanged.

## Board
- CAP-103 is added under Ready (WIP 6/8). The Orchestrator's commit 9095798 already took in that board edit.

## Not placed (owner named)
- **Merge-gate lines on CAP-010, CAP-011, CAP-017 and CAP-020** (they do not merge a reader of an untrusted input of 1 MiB or less before CAP-103): the Orchestrator's call.
- **The unattended deadline's trigger ticket:** `UNKNOWN - verify`, Orchestrator.
- **NFR-04's target naming the strategy (R-S3):** security-nfr.
- **CAP-040's printed Antigravity permission rules:** Security named CAP-039 only, so whether CAP-040 lists `ledger adopt` is left to CAP-040's refinement.
- **C4:** the owner re-confirms the NFR-15 MEDIUM acceptance with CAP-103's deadline.
- **The owner's ruling on P4b parts b to e.**
