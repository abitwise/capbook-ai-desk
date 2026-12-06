---
id: 20261206T075926Z-architect-design-decision-1688c5bb
kind: decision
by: architect-design
at: 2026-12-06T07:59:26.916Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - FR-02
  - NFR-01
  - NFR-10
  - ADR-0007
  - ADR-0014
  - ADR-0026
  - 20261206T075149Z-system-analyst-observation-42969241
  - 20261206T075234Z-orchestrator-decision-02909523
supersedes: 
seal: sha256:cb6b3f19ef9998793771bb2431f65af77cdf46b71ccb902337f386784c478300
---

Architect/Design, task cap-017-arch, 2026-12-06. Rulings on System Analyst items A1-A5 for CAP-017 (`positions import`). Basis: SA note 20261206T075149Z-system-analyst-observation-42969241, Orchestrator routing 20261206T075234Z-orchestrator-decision-02909523, the ticket, Tech Lead plan d56b6a9f, ADR-0006/0007/0009/0014/0018/0026, code read at main 43bc461 (git grep, no suite run). Edits are marked "(cap-017-arch)" in ADR-0014, ADR-0007 and ADR-0026.

## A1 (blocked development): a row with more than one identifier. RULED in ADR-0014 (cap-017-arch)
The mapping order (instrument cell, mapping, unique ISIN, unique symbol) is unchanged. New rules:
- Lookups: each carried identifier's master candidates; cells exact, never trimmed or folded. Verified at 43bc461: master `isin` and `symbol` are optional (master.ts:48-49); ISIN unique per ADR-0009; symbols may repeat.
- (a) Fall-through: the `instrument` cell, when present, decides alone. Not in the master means `NOT_IN_MASTER`, with no fall-through. An `isin` with 0 candidates falls through to `symbol` (the ADR-0009 route). An ambiguous identifier stops.
- (b) Disagreement: after an identifier decides instrument I, every other carried identifier must agree. Otherwise the row is `ROW_UNMAPPED` with the new `reason: IDENTIFIERS_DISAGREE`. An identifier disagrees when its candidates are 1 or more and exclude I, or when it is an `isin` and I's master entry holds a different `isin`. A symbol not in the master agrees, because symbols differ by venue. No new code.
- (c) Reason: where step 2 stopped (`NOT_IN_MASTER`, `AMBIGUOUS_ISIN`, `AMBIGUOUS_SYMBOL`), or `IDENTIFIERS_DISAGREE`. One reason per row. Example: an ISIN not in the master plus a symbol with 2 candidates gives `AMBIGUOUS_SYMBOL`.
- Output side (ADR-0007 cap-017-arch). `map_command` is `null` exactly when the row carries an `instrument` cell, or `reason` is `IDENTIFIERS_DISAGREE`. This supersedes the gf-arch86 condition's last sub-bullet: a `--map` is tried after the cell, so it cannot repair a failed cell. Otherwise the kind is `isin` for AMBIGUOUS_ISIN, `symbol` for AMBIGUOUS_SYMBOL, and for NOT_IN_MASTER `isin` if present, else `symbol`. Fixed hints: the gf-arch86 hint for any failed `instrument` cell, and a new fixed hint for IDENTIFIERS_DISAGREE. `add_command` stays a string on every entry (owner decision 8).
- The mapping tier (CAP-018) slots in as a per-identifier lookup replacing the master lookup. Whether `--map` may bind an ISIN that the master gives to another instrument is CAP-018's: UNKNOWN - verify there.

## A2 (blocked development): book and cell text in messages. RULED in ADR-0007 Output (cap-017-arch)
Two narrow kinds of value are allowed in `message` (never `hint`):
1. A currency code the core has checked against `^[A-Z]{3}$`: the rows stage (rows.ts:42) or the master schema (master.ts:45). It is three ASCII capitals and counts as a code. Any command may use it.
2. On `positions import` only, the caller's own `--account` argv value, never the cell bytes. It is like `file`, with the value escape in text mode, ADR-0002 rule 4 in JSON, and no cut.
Criteria 6 and 15 stand as written. No `data` slot is added to the problem shape. Instrument ids, cells, identifiers and paths stay in `field`/`data`. This matches the Tech Lead plan's "Messages" bullets. Security/NFR should confirm at CAP-017 review, because it narrows L3.

## A3: NO_CHANGE dry-run data. RULED in ADR-0026 gf-arch22 item 4 (cap-017-arch)
The plan is confirmed. Keys are `{head, id, positions, cash, diff}`; `head`, `positions` and `cash` hold values; `id: null` and `diff: null`. Why: the apply writes no version, and built bytes can differ from the head in `origin.file` and top-level `as_of`, so any diff would mislead.

## A4: future `--as-of`. RULED, no clock check; residual pending the owner
A clock check, or a clock-dependent warning, would make output depend on the clock for the same book and as-of. That is against NFR-01 and ADR-0002 rule 1. The residual is recorded in ADR-0014 Consequences: M0 has no way to lower an account's `as_of`, since versions cannot be adopted (ADR-0011). What lowers the chance: the as-of is echoed, and the dry-run diff shows it before approval. Needs-human (owner): accept for M0, or ask BA/PM for a correction ticket. This does not block development.

## A5: file changed between the dry run and the apply, outside a run. RULED, accepted residual
No binding flag in M0. It is the same gap as `policy set` and `instruments set` outside a run. Inside a run, VERDICT_REQUIRED binds by content hash (ADR-0021). `origin.file` makes the change visible afterwards. A later `--expect-file` is additive. Recorded in ADR-0014 Consequences.

## NFR impact
No new NFR.
- FR-02 and invariant 6 are strengthened: no silent pick between identifiers.
- NFR-10 is unchanged: IDENTIFIERS_DISAGREE is a refusal that writes nothing.
- NFR-01 decides A4.
- NFR owners are unchanged. The CAP-017 Tech Lead and engineer hold NFR-01/NFR-10 evidence at the gate. Security/NFR holds L3 at review.

## Migration and tests
No stored data changes: a refused import writes nothing, and the rules apply only to new imports. The test cases are listed in ADR-0014 Consequences (cap-017-arch) and ADR-0026 Consequences (cap-017-arch).

## Exit
A1 and A2 are ruled. A3 and A5 are ruled. A4 is ruled, with an owner acceptance pending that does not block development. Next: BA/PM folds the rulings and B1-B7 into the criteria. After that the ticket can go In Design -> Ready for Dev. Board columns are not moved by this task, per the dispatch.
