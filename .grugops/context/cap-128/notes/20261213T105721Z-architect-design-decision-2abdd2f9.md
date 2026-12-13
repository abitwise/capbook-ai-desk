---
id: 20261213T105721Z-architect-design-decision-2abdd2f9
kind: decision
by: architect-design
at: 2026-12-13T10:57:21.626Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - CAP-017
  - CAP-022
  - CAP-023
  - CAP-018
  - CAP-020
  - FR-02
  - FR-04
  - NFR-01
  - NFR-10
  - NFR-14
  - NFR-15
  - ADR-0006
  - ADR-0007
  - ADR-0009
  - ADR-0011
  - ADR-0014
  - ADR-0026
  - memory-bank/plans/tickets/CAP-128.md
  - 20261213T105716Z-architect-design-observation-5fcc45f7
  - 20261206T203938Z-architect-design-observation-89d841d0
  - 20261206T203948Z-architect-design-observation-d0853fd4
  - 20261206T193411Z-architect-design-decision-0be47742
  - 20261213T134500Z-orchestrator-decision-1f638b7d
supersedes: 
seal: sha256:19ed6975ff26b625a724aca54d8da6c4d0dbc28e418d0a179e6fcdc530119cdd
---

# Architect: CAP-128 ruled R1. `readMaster` refuses a master that repeats an `id` with one FILE_MODIFIED, and every reader inherits that. ADR-0006/0026/0014/0007 amended, pointers in ADR-0009/0011 (task cap-128-arch)

Basis:
- Orchestrator routing 1f638b7d.
- Ticket memory-bank/plans/tickets/CAP-128.md.
- Architect notes 89d841d0 and d0853fd4 (context `cap-022`) and decision 0be47742 (context `cap-017`).
- CAP-023 Tech Lead plan (context `cap-023`).
- The code read at local main c40002d3 in my observation note in this context.
Nothing was run.

## Ruling: R1
`id`s are unique in the ADR-0006 instruments schema. `readMaster` (`src/core/instruments/master.ts`) checks this right after the schema check. The first repeat it finds returns exactly one error:
- `code: FILE_MODIFIED`, `file: instruments.yaml`;
- no `field`, no `line`, no `data`;
- `message: the instrument master holds an instrument id more than once` (fixed ASCII; the id is not echoed);
- `hint`: the existing FILE_MODIFIED hint (`fileModified`, `src/core/book/versions.ts`);
- exit 2;
- ids are compared byte for byte, which is exact: the id regex is ASCII.

A master that fails the schema as well gets the schema message. No new code. The codes registry and the codes tests do not change.

ADR edits, each marked "(cap-128-arch)":
- ADR-0006: Status, the instruments.yaml paragraph, Alternatives, Consequences and Rollback.
- ADR-0026: Status, and the FILE_MODIFIED row.
- ADR-0014: Status, step 2, Alternatives, Consequences (the test edits E-1 to E-3) and Rollback.
- ADR-0007: Status pointer, and one sub-bullet under "A repeated master id".
- ADR-0009 and ADR-0011: Status pointers only.

## The tradeoff
- **For R1:**
  - The rule is one check in the one shared reader, so the next reader cannot forget it. CAP-023's three exposure maps, CAP-018 `--map` and CAP-020 `positions add` get it for free.
  - It matches the existing rule: a master the core did not write, and cannot adopt, is one FILE_MODIFIED, as a YAML or schema fault already is (ADR-0026 gf-arch25).
  - No money figure is computed from a master whose meaning depends on entry order.
  - It also closes the `instruments set --dry-run` gap (UNKNOWN 1, observation note).
  - The cost is small: one loop, one message and one docs sentence per reader. That may let the Tech Lead score CAP-128 below M.
- **Against R1 (R-128-1):**
  - A read over such a master stops answering. Today it answers with `OUT_OF_BAND_PENDING`, and `compute`'s answer is order-dependent and wrong.
  - Writes were already refused. The remedy is the git restore ADR-0011 names, or finishing the hand edit.
  - ADR-0011's "still answer" covers the scan's findings, not a file whose content the reader refuses.
- **R2, rejected:**
  - A no-pick rule in each of at least 8 readers, now and later (compute sleeves, CAP-023's maps, the policy check, instruments set, the import, prices set, CAP-018, CAP-020). Each needs its own outcome, docs line and cases.
  - One reader that misses it is a silent money-figure pick with exit 0 again.
  - R2 makes CAP-023 add a rule now, or CAP-128 edit CAP-023's code later.
  - The figures R2 keeps are over a file the scan flagged and no write can use.

## Per reader (for BA/PM to fold into criteria 2, 3 and 6)
"The error" means the one error above. Every read refusal also carries the read-side scan warnings first, in scan order, kept on refusal. For a hand edit of `instruments.yaml` only, that is one `OUT_OF_BAND_PENDING`, `file: instruments.yaml`, message `FILE_MODIFIED: the file differs from its ledger entry`. The command adds no warning of its own.

1. **`compute`** (also under CAP-023's planned `readHeldInstruments`):
   - Refused at the instruments.yaml step of the ADR-0017 decision 14 read order: after `state.yaml`, the policy version and the positions version, before the `prices/` listing.
   - errors = [the error], `data: {}` as for any read fault, exit 2.
   - M1 and M2 give equal bytes, and so do M3 and M4. M5 gets the same outcome.
   - Docs `### compute`: "A master that holds an instrument id more than once is refused with one `FILE_MODIFIED`, `file: instruments.yaml` (exit 2)."
2. **`policy validate`** (head, `<file>`, with or without `--instruments`), and **`policy set <file> --dry-run`**:
   - S4, the C5 master read: the error is the only one, in the existing C5 refusal shape for a master fault. Only the message differs from a schema fault.
   - S1 to S3 faults on a `<file>` come first, as today.
   - Exit 2. Docs: one sentence in `### policy validate` and in `### policy set`.
3. **`instruments set <draft> --dry-run`**:
   - Step 1 of `build`, before `unknowns.yaml`, the policy head and the draft are read.
   - errors = [the error], `data: {}`, exit 2, whether or not the draft names the repeated id. Docs `### instruments set`.
4. **`positions import --dry-run`**:
   - At the master read: after the CSV header stage (COLUMN_* faults refuse first) and after the row validation.
   - errors = [the error], `data: {}`: no `unmapped` and no `retry_command`. Row faults found before the master read are not listed, as for any master fault today. Exit 2.
   - The rows by `instrument` cell, by the second entry's `isin` and by its `symbol` (M6) all give this same outcome, so CAP-017's `AMBIGUOUS_ID` is not reached through the CLI.
   - Docs `### positions import`: the sentence, plus one clause on `AMBIGUOUS_ID` (below).
5. **`prices set`**:
   - It has no dry run. Over such a master the step 2a scan refuses it first (criterion 5), so `masterCurrency` is never reached (UNKNOWN 2: no path reaches it). No change.
   - Docs `### prices set`: "Over an `instruments.yaml` edited out of band, including one that repeats an id, the out-of-band scan refuses the write first (exit 2)."
6. **Every apply** (`policy set --approval`, `instruments set --approval`, `positions import` without `--dry-run`, `prices set`): unchanged. The step 2a scan refuses first with the `FILE_MODIFIED` scan finding (message `the file differs from its ledger entry`), and `warnings[]` ends with `OUT_OF_BAND_PENDING` (criterion 5).
7. **Later readers** (CAP-018 `--map`, CAP-020 `positions add`, renders and status packs through `compute`): they inherit the outcome at the point where they read the master. Any reader that parses `instruments.yaml` other than through `readMaster` must apply the same check (ADR-0006).

## CAP-017's AMBIGUOUS_ID: kept as a guard
The check in `resolveRows`, the `reason` value, its hint and its `null` map condition stay, for three reasons:
- `resolveRows` takes entries as given;
- the check keeps the no-pick rule if the read ever stops refusing;
- removing it would delete a unit case and narrow a published list, for no gain to the owner.

`docs/commands.md` keeps the five values and adds one clause: since CAP-128 the master read refuses such a master first, so `AMBIGUOUS_ID` is not reached through the CLI. CAP-017 criterion 37 is revisited by BA/PM in that light.

## Existing-test edits
Under R1 (owner signs each by name before merge; not a DoR blocker):
- **E-1**, `test/core/positions/import.test.ts` (about line 331): "AMBIGUOUS_ID: map_command null, the fixed hint and an unchanged book". The expected result becomes the one FILE_MODIFIED, with no `unmapped`. The book byte compare stays.
- **E-2**, `test/cli/positions-import-rules.test.ts` (about lines 258 to 281): the `it.each` "by %s: ROW_UNMAPPED AMBIGUOUS_ID, ...". All three rows become exit 2 with the one FILE_MODIFIED, still with `OUT_OF_BAND_PENDING`.
- **E-3**, same file (about lines 283 to 300): "a row on a unique id in the same book still maps; ...". The dry-run half becomes exit 2 with the one error. The apply half is unchanged.
- **Not edited:** the `resolveRows` unit case at about line 106.
- **No other edits** to compute golden files, unique-id cases or heap children are expected (code read). The full gate is the proof, and any other failure is declared the same way.

Under R2, no existing-test edit is expected. CAP-017's cases stay, and no other test pins a repeated-id pick. All of R2's cost is new per-reader rules and cases.

## CAP-023 (Ready for Dev; plan in context `cap-023`)
- No change to its plan is needed under R1. T1's `readHeldInstruments` returns `readMaster`'s single fault unchanged, so it inherits the refusal.
- Its "each dimension takes the last entry" rule, and `compute`'s `sleeveOf` rule, stay in code but never meet a repeated id.
- One condition: CAP-023 must add no test that pins a repeated-id pick. Its T1 list has none.
- Merge order is free. Both edit `src/core/instruments/master.ts`: CAP-023 adds a function, CAP-128 edits the body of `readMaster`. That is a textual merge only.
- Under R2, CAP-023 would have to carry a per-map no-pick rule now.

## NFR impact and owners (no new NFR)
- **FR-02 and FR-04** (invariants 3, 6 and 7): no reader picks. Kept.
- **NFR-01:** M1 and M2 give byte-equal output from every reader, and so do M3 and M4. The error carries no index or id, so the "apart from field indices" carve-out is not needed.
- **NFR-10:** a refused read takes no lock and writes nothing. Writes are unchanged.
- **NFR-14:** the message is fixed text with no book bytes.
- **NFR-15:** one Set of ids, held during the read. The heap cost is `UNKNOWN - verify`, and expected to be small next to the parse. The existing heavy children (instruments, compute, policy, prices and import heap tests) measure it. No new heavy test.
- **Owners:** the Tech Lead for each line (as the ticket says). Security/NFR rates the triggered lane after this ruling.

## Migration
None:
- the core never wrote a master with a repeated id;
- a book whose master has one is already out of band, and its writes are already refused.

## Test strategy
- A unit test in `test/core/instruments/master.test.ts` covering:
  - a repeat gives the one error;
  - three entries sharing one id give the one error;
  - a schema fault plus a repeat gives the schema message;
  - unique ids give the same result as today.
- One CLI case per master, M1 to M5, for `compute`: equal bytes for M1 against M2 and M3 against M4.
- One case per reader in criterion 3. Each snapshots the book before and after.
- Fixtures with `test/helpers/compute-book.ts`, then the hand edit. Synthetic ids only.

## One-way, owner and open items
- **One-way:** none. Rollback is the loop, the message, the docs sentences and E-1 to E-3 back. No stored data depends on it.
- **Owner:** the names for E-1 to E-3 before merge.
- **The tradeoff:** R-128-1 is within Architect authority and consistent with gf-arch25. The owner may still prefer R2 through the Orchestrator. That is not a block.
- **Open:** none for design.
- **Next:** BA/PM folds the per-reader outcomes into criteria 2, 3 and 6 and re-checks the DoR. CAP-128 stays in Backlog until then, and this role makes no board move.
