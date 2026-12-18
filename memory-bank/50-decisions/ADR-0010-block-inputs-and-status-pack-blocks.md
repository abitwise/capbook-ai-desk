# ADR-0010: Block input classes and the M0 status-pack block kinds

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2). Amends ADR-0003 (input refs, verify step 3, block kinds) and ADR-0006 (artifact checks). Answers System Analyst question SA-Q28 (context `gf-analysis`), and settles how old artifacts verify after a price correction (the structural part of SA-Q29; see ADR-0015).

Amended by ADR-0017 (2026-11-27, subtask gf-arch3, owner decisions 11 and 14): the `stale` block gains its judgement column, and the valuation kinds carry valuation coverage. The edited table cells are marked "(gf-arch3)".

Amended 2026-11-27 (Architect/Design, subtask gf-arch8), answering System Analyst SA-Q39 (context `gf-analysis4`). The `inbox` row's refs are now final: `policy`, `positions`, `prices`, `unknowns`. No `instruments=` ref, because the valued/unvalued classification reads a close's own currency, not the master's (ADR-0017 decision 2, gf-arch8). No `doctor=` ref, because BA/PM's M0 inbox has two sources, open unknowns and unvalued holdings (context `gf-plan3`, CAP-046). The `stale` row keeps its refs for the same reason. The edited cell is marked "(gf-arch8)".

Pointer (Architect/Design, subtask arch-030-031, 2026-12-14). ADR-0033 decision 3 says which `verify` is "a later verify of a stored artifact": the CLI's, on a file whose bytes have the `hash` of an `artifacts[]` entry in the manifest of the run its front matter names. Decision 6 makes each moved derived ref of a block one problem, `field` the ref name, and has the book reads run once per as-of and set of stored refs. Owner item D-31-1 (ADR-0033 decision 4, proposed) would name the later warning `BLOCK_OUTDATED` in place of "a `BLOCK_STALE` *warning*". Until the owner answers, the text below stands. It is not edited.

Pointer (Architect/Design, subtask cap030-arch, 2026-12-14). ADR-0034 decision 1a: in the `instruments=` canonical JSON, each exposure share, integer or not, is a JSON string from one function, and every other field of the entry is unchanged. The share's text is owner item D-030-1 (ADR-0034 decision 1b, proposed). The text below is not edited.

Pointer (Architect/Design, subtask cap166-arch, 2026-12-18; CAP-166 criterion 9). ADR-0032 decision 7 reuses `AS_OF_MISMATCH`, the code of "One as-of" below, for `context --run`: when the effective as-of, given or default, is not the run's manifest `as_of`, the command exits 2 with exactly one `AS_OF_MISMATCH`, `field: as-of` and `data: {run, as_of}`, and no pack is built or stored. The message, hint and place in the order are in decision 7. CAP-166 registers the code, and CAP-047 reuses it for this ADR's `verify` check. The text below is not edited.

Pointer (Architect/Design, task arch-046-041, 2026-12-18; CAP-046). ADR-0036 decision 2 says how the `stale` rows come from `compute`'s `data`, account rows included (ADR-0036 decision 1). Decision 4 says how the default `changes` base is read: only `-status` run ids, from the highest down; a finished run decides; a damaged manifest refuses; `--since` reads none. Owner item D-046-1 (ADR-0036 decision 3, proposed) would have the `inbox` row count `FIGURE_OUT_OF_RANGE` rows too, and its draft replacement sentence is there. Until the owner answers, the text below stands. It is not edited.

Amended 2026-12-18, owner-approved (Architect/Design, task arch-batch54; note 20261218T202603Z-orchestrator-decision-d264533f, context `owner-decisions`, items 2 and 7). Both end the "until the owner answers" of the pointers above.
- D-31-1, option A: the warning on a later verify of a stored artifact is now `BLOCK_OUTDATED` (ADR-0033 decision 4). `BLOCK_STALE` stays the error at submit. The sentence is marked "(D-31-1)".
- D-046-1, option A: the inbox counts every unvalued row, `FIGURE_OUT_OF_RANGE` included (ADR-0036 decision 3). The "M0 sources" sentence of the `inbox` row is replaced and marked "(arch-046-041, D-046-1)".

## Context

Design 8.1 says the status pack holds: what changed, weights against targets, breaches, cash buckets, concentration with coverage, the inbox, and stale data. ADR-0003 has block kinds only for weights, drift, cash-buckets, caps, concentration, coverage and unknowns. Any figure under "what changed", "inbox" or "stale data" would therefore be an unchecked prose number, which is the case anti-goal 1 forbids.

ADR-0003 also assumes every input ref resolves to a stored, immutable input (verify step 3, else `BLOCK_INPUT_MISSING`). That holds for the `policy=` and `positions=` refs. It does not hold for `prices=`, a hash of a selection derived from mutable price files. A later price added before the as-of, or a corrected price, makes that selection impossible to rebuild. Step 3 then fails with `INPUT_MISSING`, while ADR-0003 step 4 says a backfilled price should give `STALE`. Sleeve membership and exposures come from `instruments.yaml`, which is also mutable and has no ref at all. The `unknowns` block reads `unknowns.yaml`, mutable, with no ref defined.

## Decision

**Two classes of input ref (amends ADR-0003).**
- **Stored refs** name a content-addressed, immutable file: `policy=`, `positions=` and `base=`. Verify step 3 resolves each by its hash. An unresolvable stored ref is `BLOCK_INPUT_MISSING`, which fails at submit and on any later verify, because it means an immutable input was removed or altered.
- **Derived refs** are the SHA-256 of the canonical JSON (ADR-0002) of exactly the data the renderer read from mutable book state for that block and as-of:
  - `prices=` is the price-and-FX selection (ADR-0006).
  - `instruments=` is the entries, sorted by `id`, for the instruments in the position version plus the policy's vehicles.
  - `unknowns=` is the open unknowns list.
  - `doctor=` is the canonical list of doctor findings, but only if BA/PM puts doctor findings in the M0 inbox (SA-Q15).

  Verify rebuilds each derived ref from the current book. **At submit**, any mismatch is `BLOCK_STALE` naming the moved ref, and the submit is refused: re-render. **On a later verify** of a stored artifact, a mismatch is a `BLOCK_OUTDATED` *warning* naming the moved ref (D-31-1). The re-render comparison (step 4) is skipped for that block, because the original inputs can no longer be rebuilt. The body hash (step 2) still proves the block was not edited, and git plus the ledger hold the earlier state.
- **Every input a renderer reads has a ref.** No block depends on unreferenced book state.

**Block kinds and refs in M0.** Refs are listed alphabetically, as they appear in the begin line.

| Kind | Refs | Body |
|---|---|---|
| `weights`, `drift`, `caps`, `cash-buckets`, `concentration`, `coverage` | `instruments`, `policy`, `positions`, `prices` | as ADR-0003. `instruments=` is added because sleeves and exposures come from the master. (gf-arch3, ADR-0017) Weights cover valued holdings only; below 100% valuation coverage each of `weights`, `drift`, `caps`, `cash-buckets` and `concentration` carries the fixed line `Excludes N unvalued holdings (see coverage).`, and `coverage` gains a "Valuation coverage" section listing each unvalued row |
| `unknowns` | `unknowns` | the open unknowns list |
| `changes` (new) | `base`, `positions` | position and cash diff, per account and instrument, from the base version to the head: added, removed, quantity, cost-basis and cash changes |
| `stale` (new) | `policy`, `positions`, `prices` | per held instrument, the date of the selected close and its age in days at the as-of. The same for each FX rate used, and for each account's positions `as_of` (ADR-0014). Ages are date arithmetic on the as-of, never the clock. (gf-arch3, ADR-0017) Each row has a status: `ok`, `stale` (age strictly greater than `monitoring.stale_price_days` for closes and FX, `monitoring.stale_positions_days` for accounts) or `missing` (never priced at the as-of). The `policy=` ref is there because the base currency fixes which FX rates are needed and the policy version holds the thresholds |
| `inbox` (new) | ~~`unknowns` (plus `doctor` if SA-Q15 includes doctor findings)~~ (gf-arch8) `policy`, `positions`, `prices`, `unknowns` | one count per M0 inbox source. The sources are fixed by BA/PM (SA-Q15). This ADR fixes only that each source is a derived ref and a count. (arch-046-041, D-046-1) M0 sources: open unknowns (`unknowns=`) and unvalued holdings: every position row and cash row that `compute` reports as unvalued at the as-of, with reason `PRICE_NEVER`, `FX_NEVER` or `FIGURE_OUT_OF_RANGE` (ADR-0017 decision 2) (`policy=` for the base currency, `positions=`, `prices=`). The count equals M − N of the valuation coverage. With 4 refs, the inbox begin line is as long as the valuation kinds' |

**`changes` base.** `render changes [--since <position-version-id|none>]`. The default base is the `positions` id in the manifest of the latest **finished** `status` run (ADR-0013), which is the last state the owner was shown. With no such run, the base is `none`. `base=none` renders the fixed body "No earlier status pack; nothing to compare." A base equal to the head renders "No change since <id16>." The default rule is a pure read of the book. Verify never applies the default: it uses the `base=` written in the marker.

**Artifact-level checks (amends ADR-0006 artifact rules; enforced by `verify`).**
- **Required blocks per kind.** `status-pack` needs at least one block of each of `changes`, `weights`, `drift`, `caps`, `cash-buckets`, `concentration`, `coverage`, `inbox` and `stale`. A missing one is `ARTIFACT_BLOCK_MISSING` naming the kind, exit 2. `unknowns` is optional. Other M0 kinds require no blocks. The table lives in `src/core/artifacts`, and the kit's `status` workflow must match it (golden test).
- **One as-of.** Every block's `as-of` equals the front matter `as_of`, which equals the run's `as_of` in the manifest. Otherwise `AS_OF_MISMATCH`, exit 2.

## Alternatives

- **Rule those sections figure-free** (prose only, no numbers). Rejected: the owner wants counts and dates there, and an agent would write them anyway.
- **Version `unknowns.yaml` and the price files** so every ref is a stored ref. Rejected: it writes a new immutable file on every unknown or price change for little gain. Derived refs plus git give integrity now and recomputation at submit.
- **Keep `INPUT_MISSING` for moved derived refs.** Rejected: every correction or backfill would turn old, honest artifacts into failures. That would make "edit + adopt" or "correct" both look like breakage (the SA-Q29 concern).
- **Hash the whole `instruments.yaml` or prices tree.** Rejected: unrelated additions would mark every old block stale. Selection hashes change only when the block's own inputs change.
- **Make the `changes` base the parent of the head.** Rejected: after two updates the owner would see only the last one. "Since the last status pack" matches the Portfolio Analyst bar (do not repeat unchanged facts).

## Consequences

- Every figure in the M0 status pack is inside a block whose numbers the core recomputes at submit. The 8.1 sections are enforced by `verify`, not only by the kit.
- A later verify after a price correction, a price added before the as-of, or an instrument change gives a `STALE` warning naming the moved input, never a failure. This holds under either SA-Q29 option.
- Old blocks with moved derived refs can be shown intact, but not recomputed from the book alone. Recomputing them needs git history. This is weaker than for stored refs, and accepted.
- Begin lines grow by one ref (`instruments=`), up to about 430 bytes. The round-trip slice (ADR-0003, `UNKNOWN - verify`) must use the longest kind.
- Golden files are needed for the three new kinds, including `base=none` and base equal to head, and for each derived-ref STALE path, both at submit and later.

## Rollback

Marker `v` stays `1`, because the grammar is unchanged and only kinds and refs are added. To undo before M7, drop the kinds, regenerate the golden files, and supersede this ADR. A later change to ref semantics bumps `v`, and verify keeps reading `v=1` (ADR-0003).
