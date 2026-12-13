# ADR-0014: Import source name, position version as-of, and the head check

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2). Amends ADR-0006 (position version shape, mapping order, mapping file) and ADR-0007 (`positions import|add` flags). Answers System Analyst question SA-Q14. It also fixes the "head moved between dry run and apply" mechanism, which FEAT-003's behaviour table left to the Architect (context `gf-analysis`).

Amended 2026-11-27 (subtask gf-arch6).
- ADR-0025: the dry run also returns `data.mapping_additions[]` and `data.mapping`. With `--run` it records the mapping file as a `mapping` proposal, and the apply's approval names it.
- ADR-0026 names the codes for the two calls this ADR's Consequences left open. Both are refused: `ROW_DUPLICATE`, and `CURRENCY_MISMATCH` for a row currency that differs from the master.
- ADR-0018 (gf-arch6): a trade batch's `AS_OF_BEFORE_HEAD` compares with each touched account's `accounts[].as_of`.

Pointer (Architect/Design, subtask gf-arch22, 2026-11-28). ADR-0026 (gf-arch22), item 4, places `NO_CHANGE` last in group 5. Inside a run, a `NO_CHANGE` apply gives no `VERDICT_REQUIRED`. A `NO_CHANGE` dry run with `--run` records no proposal, and `data.proposal` and `data.mapping_proposal` are `null`. "Rows equal" means field by field as stored strings (ADR-0007, gf-arch22). The text below is not edited.

Pointer (Architect/Design, subtask gf-arch86, 2026-12-01). The `--map` grammar stays `isin|symbol`; there is no `instrument:` kind. A refused-import row whose only identifier is the `instrument` cell gets `map_command: null` (ADR-0007, gf-arch86). The text below is not edited.

Amended 2026-12-06 (Architect/Design, subtask cap-017-arch, context `cap-017`). Answers the System Analyst's open items A1, A4 and A5 for CAP-017 (note 20261206T075149Z-system-analyst-observation-42969241).
- A1: what the mapping order does when a row carries more than one identifier. The order does not change. A new Decision paragraph, "(cap-017-arch) A row with more than one identifier", says when a later identifier is tried, what happens when two identifiers name different instruments, and which `reason` a refused row reports. One new `reason` value, `IDENTIFIERS_DISAGREE`, under the existing code `ROW_UNMAPPED`. ADR-0007 (cap-017-arch) carries the output side.
- A4: no clock check on `--as-of`. A future as-of is an accepted residual, pending the owner (Consequences).
- A5: the apply is not bound to the dry run's file. An accepted residual (Consequences).
The edits are marked "(cap-017-arch)". No code exists for any of them at main 43bc461 (CAP-017 is unbuilt), so no published output changes.

Amended 2026-12-06 (Architect/Design, subtask cap-017-arch2, context `cap-017`). Rules QE gap G-2 on the CAP-017 candidate 182f3d4 (note 20261206T115325Z-qe-e2e-observation-1c71e88b). An unledgered edit of `instruments.yaml` can repeat an `id`. On a dry run the import then mapped rows to such an id without saying so, against FR-02. A row now never maps to an instrument whose `id` another master entry also holds. The new `reason` value is `AMBIGUOUS_ID`, under the existing code `ROW_UNMAPPED`. ADR-0007 (cap-017-arch2) carries the output side. The edits are marked "(cap-017-arch2)". CAP-017 is unmerged, so no published output changes.

Amended 2026-12-13 (Architect/Design, subtask cap-128-arch, context `cap-128`). CAP-128 option R1 (ADR-0006 cap-128-arch): `readMaster` refuses a master that repeats an `id`, before any row is resolved. So no `positions import` run reaches "A unique id" in step 2. The check stays in the resolution step as a guard. Step 2, Alternatives, Consequences and Rollback gain lines marked "(cap-128-arch)". CAP-017 is merged, so three existing test cases change, each signed by the owner by name before CAP-128 merges (Consequences).

## Context

ADR-0006 saves mappings in `imports/mappings/<source>.yaml`, but nothing says how `<source>` is chosen per import. A position version has one `as_of`, but nothing says whether it is the export date or the import date. The generic CSV has no date column.

An import is scoped to one account (§9.2). Accounts are therefore updated at different times, and a single version-wide `as_of` misstates the accounts carried forward. The "stale data" block (ADR-0010) needs per-account dates.

The owner confirms a dry-run diff and the apply happens afterwards. If the head moved in between, the owner would have confirmed a diff against a different version.

## Decision

**Source name.** `positions import <file> --account <id> [--source <name>]`.
- `<name>` matches `[a-z0-9][a-z0-9-]{0,63}`. The default is `generic`.
- The saved mapping is `imports/mappings/<source>.yaml`: `{schema: 1, entries: [{kind: isin|symbol, value, instrument}]}`, sorted by `kind` then `value`.
- One source per broker is the intended use. The default shares one mapping across accounts. That is safe while identifiers mean the same instrument everywhere. Where two brokers use one symbol for different instruments, the owner passes `--source`.
- The version's `origin` becomes `{kind: import, account, file: sha256:<64hex>, format: csv, source: <name>}`. This replaces ADR-0006's `mapping:` key.

**Binding a broker identifier.** `--map <isin|symbol>:<value>=<instrument-id>`, repeatable, on `positions import`.
- It binds an identifier to an existing master instrument for this import. An unknown instrument id is refused with `INSTRUMENT_UNKNOWN`.
- A `--map` that contradicts a saved entry is refused with `MAPPING_CONFLICT`, never silently overridden.
- The mapping order (amends ADR-0006) is: `instrument` column, then the saved mapping of this source plus `--map`, then a unique ISIN in the master, then a unique symbol in the master.
- **On apply**, the mapping file gains an entry for every identifier this import resolved through `--map`, ISIN or symbol. It is written in the same change set. A second import from the same source therefore needs no `--map` and no questions (FR-02).
- A dry run writes no mapping.

**(cap-017-arch) A row with more than one identifier.** The mapping order above stays. These rules say how a position row that carries several of `instrument`, `isin` and `symbol` resolves. The core never picks between identifiers that disagree (FR-02, invariant 6). Cash rows carry no identifier and are not affected.
1. **Lookups.** Cells are compared exactly, never trimmed or case-folded. Each identifier the row carries has a set of candidates in the master:
   - the `instrument` cell: the entry with that `id`, so 0 or 1; (cap-017-arch2) or 2 or more, because `instruments set` refuses a repeated id (ADR-0009) but an unledgered master edit can repeat one. That case arises only on a dry run, as for `isin`;
   - `isin`: the entries with that `isin`. That is 0 or 1, because `instruments set` refuses a repeated ISIN (ADR-0009). 2 or more arises only over an unledgered master edit, on a dry run;
   - `symbol`: the entries with that `symbol`, so 0, 1 or more.
   - Once CAP-018 lands, a saved or `--map` entry for an identifier replaces that identifier's master lookup and gives exactly 1 candidate. Identifiers that have such an entry are tried after the `instrument` cell and before the master lookups of `isin` and `symbol`, `isin` first, as the order above says. Step 3 then applies unchanged. Whether a `--map` may bind an ISIN that the master gives to another instrument is CAP-018's to rule.
2. **The deciding identifier.** The first identifier that decides gives the row's instrument I.
   - The `instrument` cell, when present, decides alone. With 1 candidate, I is that entry. With 0, the row is unmapped, `reason: NOT_IN_MASTER`, and no other identifier is tried. The cell is the owner's explicit master id, so a weaker identifier never overrides it.
   - Otherwise `isin`, when present. With 1 candidate, it decides. With 2 or more, the row is unmapped, `AMBIGUOUS_ISIN`. With 0, the core goes on to `symbol`.
   - Then `symbol`, when present. With 1 candidate, it decides. With 2 or more, the row is unmapped, `AMBIGUOUS_SYMBOL`. With 0, the row is unmapped, `NOT_IN_MASTER`.
   - So an ISIN that is not in the master falls through to the symbol. This is the ADR-0009 route: an instrument added without an ISIN maps by its symbol. An ambiguous identifier stops resolution.
   - (cap-017-arch2) **A unique id.** I must be the only master entry with I's `id`. Otherwise the row is unmapped, `reason: AMBIGUOUS_ID`, and step 3 does not run. This covers two cases:
     - an `instrument` cell with 2 or more candidates, where no other identifier is tried;
     - an `isin` or `symbol` (or, once CAP-018 lands, a mapping) that decides an entry whose `id` another entry also holds.
     The second case matters because the stored row keeps only the id (ADR-0006). A row that resolved through the second entry's ISIN would be stored under an id that also names the first entry, so a later reader could take that other entry, with another currency. The check counts the entries that hold I's `id`, compared exactly. A symbol whose 2 or more candidates share one repeated id is still `AMBIGUOUS_SYMBOL`, because the candidate count comes first. Either way the row is refused, so nothing is picked.
     (cap-128-arch) Since CAP-128 the master read refuses such a master first (ADR-0006 cap-128-arch), so an import over it is the one `FILE_MODIFIED` with `data: {}` and never reaches this check. The check, the `reason` value, its hint and its `null` map condition stay. `resolveRows` takes entries as given, and the check keeps the no-pick rule if the read ever stops refusing.
3. **Agreement.** When an identifier decides I, every other identifier the row carries must agree with I. Otherwise the row is unmapped, `reason: IDENTIFIERS_DISAGREE`. An identifier disagrees when:
   - its lookup gives 1 or more candidates, and I is not one of them. A symbol whose 2 or more candidates include I agrees; or
   - it is an `isin`, and I's master entry holds a different `isin`. An ISIN names one security everywhere, so a row whose ISIN is not I's is a different security. A symbol differs between venues, so a symbol that matches no master entry agrees, even when I's own `symbol` is another one (ADR-0009, "a broker symbol that differs from the master's").
   An identifier with 0 candidates agrees otherwise, because the master entry may lack that identifier.
4. **One reason per row.** `reason` is where resolution stopped in step 2 (with (cap-017-arch2) `AMBIGUOUS_ID` among them), or `IDENTIFIERS_DISAGREE` from step 3. The row gets one `ROW_UNMAPPED` error and one `data.unmapped[]` entry, as any unmapped row does (ADR-0007). Its `map_command` kind and its hint are in ADR-0007 (cap-017-arch).
5. **Order in the row check.** These rules are the identifier-resolution step of the rows stage (ADR-0026, gf-arch13). `CURRENCY_MISMATCH` and `ROW_DUPLICATE` still run only on rows that resolved.

**As-of.**
- A version's top-level `as_of` is the command's `--as-of`: the date the owner says these holdings are true. It is resolved in `src/cli` (default: today) and echoed (ADR-0002, ADR-0007). It is not the date of the import run, and not a date read from the file.
- New field `accounts: [{account, as_of}]`, sorted by `account`. The scoped account takes the command's as-of. The others carry forward their `as_of` unchanged.
- An as-of earlier than the scoped account's current `as_of` is refused with exit 2 `AS_OF_BEFORE_HEAD`.

**No-change rule.**
- The scoped account's rows equal the head's and its `as_of` is unchanged: report `NO_CHANGE` as a warning, exit 0, write nothing.
- The rows are equal but the as-of is later: write a new version. It records that the owner confirmed the account as of that date, which is what the stale-data block reads.

**Head check.**
- `--dry-run` returns `data.head`: the current head version id, or `none`.
- Applying requires `--expect-head <id|none>`. A mismatch with the current head is refused with exit 2 `HEAD_MOVED`, and the owner re-runs the dry run.
- The same applies to `positions add`.
- The guarded writer checks the head under the book lock, so no write can slip in between.

## Alternatives

- **Key mappings by account.** Rejected: a second account at the same broker would re-ask every question. A source names the thing that actually decides the identifiers, which is the broker.
- **Make `--source` required.** Rejected: the common case is one broker, and a forgotten flag would only cause one extra round of questions.
- **Use the import date as `as_of`.** Rejected: an export downloaded yesterday and imported today would be dated wrongly. The owner states the date, and the default covers the usual same-day case.
- **Add a date column to the CSV.** Not M0. Broker exports differ, and the generic format stays minimal. It can be added later as an optional column that must agree with `--as-of`.
- **Keep one version-wide `as_of`.** Rejected: an account untouched for months would look fresh after another account's import.
- **Compare content at apply time instead of the head id.** Rejected: the head id is exact, cheap, and already returned by the dry run.
- (cap-017-arch) **First identifier that resolves wins, the others are ignored.** Rejected. A row whose ISIN is one instrument's and whose symbol is another's would map silently to whichever comes first. That is a guess (FR-02, invariant 6), and it changes stored data.
- (cap-017-arch) **Every identifier the row carries must resolve to I.** Rejected. A broker symbol that differs from the master's would refuse a row whose ISIN already names I, every time, until CAP-018's saved mappings exist. A symbol not in the master contradicts nothing.
- (cap-017-arch) **Let an `instrument` cell that is not in the master fall through to `isin` and `symbol`.** Rejected. The cell is the owner's explicit id. When a later identifier resolves to I, the cell names something else, so the row disagrees anyway. Stopping at the cell gives one reason and one remedy (the gf-arch86 hint).
- (cap-017-arch) **A new error code for disagreeing identifiers.** Rejected. The row is unmapped, and the owner's loop is the same: the `data.unmapped[]` entry, the fix, the retry. A `reason` value keeps one code and one entry shape.
- (cap-017-arch) **Refuse an `--as-of` after today (A4).** Rejected for M0. The result would depend on the clock for the same book and as-of, against NFR-01 and ADR-0002 rule 1. A warning has the same fault, since its bytes differ by clock.
- (cap-017-arch) **Bind the apply to the dry run's built id or file hash with a new flag (A5).** Rejected for M0. Outside a run the owner runs both steps at a terminal on a file the owner holds. `policy set` and `instruments set` have the same gap outside a run. Inside a run, `VERDICT_REQUIRED` already binds the apply to the reviewed bytes by content hash (ADR-0021). A flag such as `--expect-file sha256:<hex>` can be added later without breaking a caller.
- (cap-017-arch2) **A repeated id: accept it as a residual.** Not chosen. The case is reached only on a dry run, and the dry run shows `OUT_OF_BAND_PENDING`. The apply is refused by the scan, and the master cannot be adopted, so no version can be stored this way. But the dry run is what the owner reads before approving. A diff that maps a row to one of two entries without saying so is the silent pick FR-02 forbids, and the fix is one count in the resolution step.
- (cap-017-arch2) **A repeated id: refuse the whole master in `readMaster`** (one `FILE_MODIFIED`, as for a master that does not fit the schema). Rejected here. `readMaster` is shared by `instruments set`, the policy check and `prices set`. `compute` on the unmerged CAP-022 branch 641a23b also uses it, through `readInstruments`. So the change would alter four other commands. That is not CAP-017's to change. Whether those readers also pick the first entry for a repeated id is `UNKNOWN - verify`, left for a later Architect pass. The import's rule is per row, as `AMBIGUOUS_ISIN` is. (cap-128-arch) Adopted by CAP-128 as the rule for every reader (ADR-0006 cap-128-arch); the per-row check stays as a guard.
- (cap-128-arch) **Remove `AMBIGUOUS_ID` once the read refuses first.** Rejected. It would delete the `resolveRows` unit case and narrow a published `reason` list, for no gain to the owner. The check is one count.
- (cap-017-arch2) **A repeated id: refuse only an `instrument` cell with 2 or more candidates.** Rejected. A row that resolved by ISIN or symbol would still be stored under an id that names two entries.

## Consequences

- The Bookkeeper's dry run, the owner's confirmation and the apply are bound by the head id. Kit steps pass `data.head` through.
- The position-version schema gains `accounts[]`, and `origin` changes its key. Golden files for versions change. The format is still free to change before M7 (ADR-0006).
- ~~Duplicate rows for one instrument and account, and a row currency that differs from the master, remain `UNKNOWN - verify` behaviour calls in FEAT-003. Each needs a merge-or-refuse decision, which is not made here.~~ (gf-arch6) BA/PM decided to refuse both. The codes are `ROW_DUPLICATE` and `CURRENCY_MISMATCH` (ADR-0026).
- Tests needed: default and named source, saved-mapping hit on a second import, `--map` saved on apply, `MAPPING_CONFLICT`, `INSTRUMENT_UNKNOWN`, `AS_OF_BEFORE_HEAD`, `NO_CHANGE` vs a later as-of, `HEAD_MOVED`, and `--expect-head none` on the first import.
- (cap-017-arch) Tests for "A row with more than one identifier", each a dry run with the NFR-10 byte compare. BA/PM adds the criteria to CAP-017; this ADR edits no ticket.
  - An `instrument` cell not in the master, with an `isin` that is in the master: `NOT_IN_MASTER`, `map_command: null`, the gf-arch86 hint.
  - An `isin` not in the master and a `symbol` with 1 candidate that has no `isin`: maps.
  - The same, but the candidate holds another `isin`: `IDENTIFIERS_DISAGREE`.
  - An `isin` of instrument I and a `symbol` with 1 candidate J: `IDENTIFIERS_DISAGREE`.
  - An `isin` of I and a `symbol` with 2 candidates, one of them I: maps to I.
  - An `isin` of I and a `symbol` in no master entry: maps to I.
  - An `isin` not in the master and a `symbol` with 2 candidates: `AMBIGUOUS_SYMBOL`, with a `symbol` map command.
  - An `instrument` cell for I and an `isin` of J: `IDENTIFIERS_DISAGREE`.
  - Criterion 8's row must carry no `isin` that resolves, or it maps by the ISIN.
- (cap-017-arch) **Residual A4: a future `--as-of`.** An apply with a mistyped future date (for example 2062 for 2026) sets the account's `as_of`. Every later import or `positions add` for that account with a true date is then `AS_OF_BEFORE_HEAD`. M0 has no way back: stored versions cannot be adopted (ADR-0011) and no command lowers an account's `as_of`. What lowers the chance: the as-of is echoed in every result, and the dry-run diff shows the account's new `as_of` before the owner approves. Accepted by the Architect on NFR-01 grounds. Needs the owner: accept the residual for M0, or ask BA/PM for a correction ticket.
- (cap-017-arch) **Residual A5: the file changes between the dry run and the apply, outside a run.** The apply stores the bytes it reads, and only the head binds the two steps. `origin.file` names those bytes, so the change is visible afterwards in the stored version, the diff and the ledger. Inside a run the gap is closed by `VERDICT_REQUIRED` (ADR-0021). Accepted as for `policy set` and `instruments set`.
- (cap-017-arch2) Tests for "A unique id". Each is a core case and a CLI dry run over a master that an out-of-band edit gave a second entry with an existing `id`, in another currency and with its own `isin` and `symbol`. Each dry run shows the `OUT_OF_BAND_PENDING` warning and passes the NFR-10 byte compare. BA/PM adds the criterion to CAP-017, and this ADR edits no ticket.
  - An `instrument` cell naming that id: `ROW_UNMAPPED`, `reason: AMBIGUOUS_ID`, `map_command: null`, and the ADR-0007 (cap-017-arch2) hint, not the gf-arch86 hint.
  - An `isin` of the second entry, with no other identifier: `AMBIGUOUS_ID`, `map_command: null`.
  - A `symbol` held only by the second entry: `AMBIGUOUS_ID`, `map_command: null`.
  - A row that resolves to another instrument with a unique id still maps. The repeat affects only the rows that land on that id.
  - The apply over the same book is refused by the writer's out-of-band scan before the row check (as criterion 35 shows for a master that cannot be read).
  - Measured 2026-12-06 (cap-017-arch2) at candidate 182f3d4, before the fix: the cell case maps to the first entry (EUR), and the ISIN and symbol cases each map to the repeated id with USD. Each exits 0 with only `OUT_OF_BAND_PENDING`.
- (cap-128-arch) **Existing-test edits for CAP-128 (CAP-017 test files on main).** Each needs the owner's name before merge. File, line, old text and new text go in the engineer note. Found by code read at c40002d3; the full gate is the proof, and any other existing test it fails is declared the same way.
  - E-1, `test/core/positions/import.test.ts`, the case "AMBIGUOUS_ID: map_command null, the fixed hint and an unchanged book" (about line 331). The dry run gives the one `FILE_MODIFIED`, `file: instruments.yaml`, message `the instrument master holds an instrument id more than once`, and no `data.unmapped`. The byte compare of the book stays.
  - E-2, `test/cli/positions-import-rules.test.ts`, the `it.each` "by %s: ROW_UNMAPPED AMBIGUOUS_ID, ..." in "G-2: a repeated master id" (about lines 258 to 281). Each of the three rows (cell, isin, symbol) refuses with exit 2 and that one error, with no `unmapped`. `OUT_OF_BAND_PENDING` is still in `warnings`.
  - E-3, the same file, "a row on a unique id in the same book still maps; the apply is refused by the scan before the row check" (about lines 283 to 300). The dry-run half becomes exit 2 with that one error: over such a master no row maps. The apply half does not change.
  - Not edited: the `resolveRows` unit case "a repeated id (an out-of-band master) gives AMBIGUOUS_ID ..." (about line 106). It passes entries directly.

## Rollback

Before M7: change the flags or the version fields, regenerate the golden files, and supersede this ADR. Stored versions are immutable. A changed schema reads old versions by their `schema` value.

(cap-017-arch) The multi-identifier rules live in one function of CAP-017's resolution step. Loosening them later (for example letting a symbol that disagrees be ignored) maps more rows and refuses fewer. A refused import writes nothing, so no stored data depends on the strict form. Tightening them later could refuse an import that maps today. Versions already stored stay valid, because the rule is only applied to new imports. A clock check (A4) or an apply binding flag (A5) can be added by an amendment here. The binding flag is additive. The clock check needs NFR-01 amended first.

(cap-017-arch2) The unique-id check is one count in the same function, plus one `reason` value, its hint and its `null` map condition (ADR-0007). Removing it would bring back the silent pick. It refuses only on a dry run over an unledgered master, and a refused import writes nothing, so no stored data depends on it.

(cap-128-arch) If ADR-0006's unique-id read check is rolled back, the three cases E-1 to E-3 return to their CAP-017 form and `AMBIGUOUS_ID` is reached again. The per-row check needs no change either way.
