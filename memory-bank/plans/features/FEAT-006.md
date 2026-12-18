---
id: FEAT-006
kind: feature
epic: EPIC-001
title: "Computed blocks and artifact verification"
requirements: [FR-06, NFR-03, NFR-10]
source: 2026-11-27-capbook-ai-desk-design.md sections 10.3
created: 2026-11-27 by BA/PM
---
# FEAT-006 Computed blocks and artifact verification

Epic: EPIC-001

## Value
Agent prose can never carry a number the core did not compute.

## Scope
- `render <block>`: computed markdown blocks wrapped in markers carrying a hash of their inputs.
- `artifact submit` as the only way prose enters the book; it runs `verify` and refuses a failing artifact.
- `verify`: required front matter, intact computed blocks that match their inputs, referenced records exist.
- `drafts/` for agent drafts awaiting promotion.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** an artifact with one digit changed inside a computed block, **when** `capdesk verify` runs, **then** it exits `2` and names the block.
- **Given** a failing artifact, **when** `capdesk artifact submit` runs, **then** it is refused and no file in the book changes.
- **Given** an artifact that mentions a decision that does not exist with the token `capdesk:decision/<id>` outside any computed block, **when** `capdesk verify` runs, **then** it exits `2` with `REF_NOT_FOUND` and names the kind, the id and the line. A mention without the token is not detected (ADR-0022). (Revised 2026-11-27 by BA/PM, context `gf-plan3`.)

## Requirements
- Functional: FR-06
- Non-functional: NFR-03, NFR-10

## Dependencies
FEAT-001, FEAT-004.

## Open items
- None known.


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0003, ADR-0006, ADR-0007, ADR-0010, ADR-0012, ADR-0013, ADR-0015, ADR-0017, ADR-0019, ADR-0021, ADR-0022 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. Lines updated 2026-11-27 (context `gf-analysis4`): one artifact chain per run and kind with `ARTIFACT_DUPLICATE` and `SUPERSEDES_REQUIRED` (ADR-0023, SA-Q32), the head codes on `render` (ADR-0026), submits under a pending edit (ADR-0024), and the BA/PM inbox decision (context `gf-plan3`). Lines updated 2026-11-27 (context `gf-analysis5`): the final `inbox` refs (ADR-0010 and ADR-0017 decision 2 as amended in gf-arch8; SA-Q39 resolved), the confirmed stale reading (ADR-0017 decision 6), and the `--dry-run` code for ungated kinds (ADR-0007 gf-arch8)._ Lines updated 2026-11-27 (context `gf-analysis6`): `FLAG_MISSING` for absent `--kind`, `--role`, and `--run` on the apply (ADR-0007 gf-arch10; SA-Q46 resolved); the proposal bound per revision scope (ADR-0021 rule 7 gf-arch12; SA-Q42 resolved); the order of the two head codes (ADR-0026 gf-arch12)._ Lines updated 2026-11-28 (context `gf-analysis7`): `artifact submit`'s checks in the step 3 group order (ADR-0026 section "One failing check stops the command", gf-arch13), and new question SA-Q50 on the checks inside its group 5._

`render <block> [--as-of <d>]` is a pure read and needs no run. A block whose inputs include `positions` or `policy` is refused exit `2` `POSITIONS_HEAD_NONE` / `POLICY_HEAD_NONE` when that head does not exist, both listed when both are missing, `POLICY_HEAD_NONE` first (ADR-0026 gf-arch12). Markers carry the block kind, as-of, the input refs and the body hash (ADR-0003, marker `v=1`).

| Kind (M0) | Refs | Body |
|---|---|---|
| `weights`, `drift`, `caps`, `cash-buckets`, `concentration`, `coverage` | `instruments`, `policy`, `positions`, `prices` | valued holdings only (ADR-0017). Below 100% valuation coverage each of the first five carries "Excludes N unvalued holdings (see coverage)."; `coverage` gains a "Valuation coverage" section listing each unvalued row |
| `unknowns` | `unknowns` | the open unknowns list |
| `changes` | `base`, `positions` | position and cash diff from the base to the head. Default base: the `positions` id of the latest finished `status` run; `--since <id|none>` overrides. `base=none` renders "No earlier status pack; nothing to compare."; base equal to head renders "No change since <id16>." |
| `stale` | `policy`, `positions`, `prices` | per held instrument, each FX rate used, and each account: the date, the age in days at the as-of, and a status `ok`, `stale` (age strictly greater than `monitoring.stale_price_days` for closes and FX, `monitoring.stale_positions_days` for accounts; confirmed by the owner, ADR-0017 decision 6) or `missing` (never priced or no rate at the as-of). No `instruments=` ref: which FX rates are needed follows from each selected close's own currency, held in the `prices=` selection (ADR-0017 decision 2) |
| `inbox` | `policy`, `positions`, `prices`, `unknowns` | one count per M0 inbox source, two sources (BA/PM decision in context `gf-plan3`, replacing the earlier "open unknowns only" rule): open unknowns, and unvalued holdings (position and cash rows that are `PRICE_NEVER` or `FX_NEVER` at the as-of), derived on read and never written to `unknowns.yaml` (ADR-0017). No `doctor=` ref in M0. Stale but valued rows are not counted; they show in `stale`. The refs are final (ADR-0010 as amended in gf-arch8, matching CAP-046): `unknowns=` for open unknowns; `policy=` (base currency), `positions=` and `prices=` for unvalued holdings. No `instruments=` ref: a close is valued in its own `currency` field, which the `prices=` selection holds, so `PRICE_NEVER` / `FX_NEVER` never read the master (ADR-0017 decision 2; SA-Q39 resolved) |

Input refs (ADR-0010): **stored** refs (`policy=`, `positions=`, `base=`) name immutable files; **derived** refs (`prices=`, `instruments=`, `unknowns=`) hash exactly the selection the renderer read from mutable state.

`artifact submit <file> --kind <k> --run <id> --role <r>` runs `verify`. On pass: stores the artifact (`strategy` replaces `strategy.md`; the other kinds go to `reports/<kind>/`), adds 1 ledger entry and 1 commit, records it in the manifest (a `compliance-verdict` appends to `verdicts`), and returns the path. On fail: exit `2`, book unchanged, every reason named. Submits of `strategy`, `strategy-digest` and `profile` are gated and need the owner's approval; inside a run they also need a `PASS` on their proposal (`VERDICT_REQUIRED`, ADR-0021). `status-pack` and `compliance-verdict` are not gated (ADR-0012). `artifact submit … --kind strategy|strategy-digest|profile --run <id> --dry-run` runs `verify`, stores nothing in `reports/` or `strategy.md`, and records the bytes as a run proposal (ADR-0021). `--dry-run` with an ungated kind (`status-pack`, `compliance-verdict`) is refused exit `2` `FLAG_NOT_APPLICABLE`, `field: dry-run`, hint "this kind is not gated; submit it without `--dry-run`" (ADR-0007 gf-arch8; CAP-033). `artifact submit` is a write: a blocking out-of-band finding refuses it `OUT_OF_BAND_PENDING` (ADR-0011, ADR-0024). Required flags (ADR-0007 gf-arch10, CAP-033): `--kind` and `--role` always, `--run` on the apply only; each absent one gives exit `2` `FLAG_MISSING` with `field` (`kind`, `role`, `run`), one error per missing flag, from argv before the book is opened. The `--dry-run` accepts `--run` but does not require it (ADR-0021 decision 2).

One chain per run and kind (ADR-0023). For every M0 kind except `compliance-verdict`, a run holds at most one chain: the first submission plus the revisions that supersede it. `artifact submit` runs two checks before storing, under the lock in ADR-0004 step 3, against the manifest's `artifacts[]` as it stands at that moment, next to `SUPERSEDES_INVALID` and `REVISION_LIMIT`. Both exit `2`, book unchanged (NFR-10):
1. `ARTIFACT_DUPLICATE`, checked first: the bytes equal those of an artifact of the same kind already stored in the run. Every kind, verdicts included (a duplicated `FAIL` verdict would count twice toward `REVISION_LIMIT`). The error names the stored path.
2. `SUPERSEDES_REQUIRED`: a kind other than `compliance-verdict`, the run already holds an artifact of that kind, and the submission has no `supersedes`. The error names the chain head. The hint depends on the head's latest verdict: on `FAIL`, carry `supersedes: <head path>`; on `PASS` or no verdict yet, a revision needs a `FAIL` first, and a new artifact needs a new run.
Both are submit-time checks only: standalone `verify` of a stored artifact does not run them (it would find the artifact itself and report a false duplicate). Dry-run proposals are not counted by either check: re-recording identical proposal bytes is a no-op, and different proposal bytes are bounded only by `REVISION_LIMIT` (ADR-0021). That bound counts `FAIL` verdicts per revision scope, and a gate-1 artifact proposal's scope is (`artifact`, its front matter `kind`), so `strategy`, `strategy-digest` and `profile` each have their own count (ADR-0021 rule 7 as amended in gf-arch12, worked example 2; owner CAP-048; SA-Q42 resolved). A review after submit (`subject` set, no `items`) never counts toward it; the chain bound in `verify` step 4 covers that.

Where submit's checks sit (ADR-0026 "One failing check stops the command", gf-arch13). A command stops at its first failing check: run state (`RUN_NOT_OPEN`, `RUN_FLAG_REQUIRED`, group 2), then `APPROVAL_REQUIRED` for a gated kind (group 4), then the change set (group 5: `verify`, `ARTIFACT_DUPLICATE`, `SUPERSEDES_REQUIRED`), then `VERDICT_REQUIRED` and, for a dry run with `--run`, the proposal `REVISION_LIMIT` (group 6). So a gated submit with no approval and no `PASS` gives `APPROVAL_REQUIRED` only. Not stated: whether `verify`'s reasons, `ARTIFACT_DUPLICATE` and `SUPERSEDES_REQUIRED` are one check (all listed together) or separate checks in which order (for example a duplicate whose block is also `BLOCK_STALE`); and where the ADR-0013 chain bound sits. ADR-0026 names `REVISION_LIMIT` only in group 6, "checked once, when a dry run with `--run` is about to record its proposal", but the chain bound is `verify` step 4 at submit, which reads as group 5, before `VERDICT_REQUIRED`. Test-visible: a fourth gated submission in a chain whose bytes have no `PASS` gives `REVISION_LIMIT` (group 5 reading) or `VERDICT_REQUIRED` (if the chain bound is group 6). SA-Q50 (Architect, low; then BA/PM for CAP-033 and CAP-048).

`verify <artifact>` checks, in order:
1. Front matter: `kind`, `run`, `role`, `as_of`, `context_pack`; `supersedes` when present. A `compliance-verdict` also has `verdict` (`PASS|FAIL`), `gate` (`[a-z0-9-]+`, for example `setup-1`, `setup-2`, `update`, `status`) and exactly one of `subject` (a stored artifact path) or `items` (proposals recorded in this run), else `VERDICT_SUBJECT_INVALID` (ADR-0021).
2. Per block: `BLOCK_MALFORMED`; `BLOCK_ALTERED` (body hash); stored refs resolve, else `BLOCK_INPUT_MISSING`; re-render matches, else `BLOCK_STALE`. A derived ref that moved gives `BLOCK_STALE`, refused at submit, or `BLOCK_OUTDATED`, a warning on a later verify of a stored artifact (the re-render is then skipped).
3. Artifact level (ADR-0010): a `status-pack` holds at least one block of each of `changes`, `weights`, `drift`, `caps`, `cash-buckets`, `concentration`, `coverage`, `inbox`, `stale`, else `ARTIFACT_BLOCK_MISSING`; every block's as-of equals the front matter `as_of`, which equals the run's, else `AS_OF_MISMATCH`.
4. `supersedes` (ADR-0013): same run and kind, the superseded artifact's latest verdict is `FAIL`, and nothing else supersedes it, else `SUPERSEDES_INVALID`; at most 3 submissions per chain per run, else `REVISION_LIMIT`.
5. Record references (ADR-0022): a mention is a token `capdesk:<kind>/<id>` (bare or as a markdown link target) anywhere in the front matter or body, code spans included, except computed block bodies and marker lines. Every failing mention is reported with its line: `REF_KIND_UNKNOWN` (kind not `signal`, `decision` or `dossier`), `REF_MALFORMED` (empty id), `REF_NOT_FOUND`. M0 has no record stores, so every token fails `REF_NOT_FOUND`. Prose that names a record without the token is not a mention.

| Case | Expected observable result |
|---|---|
| one digit changed inside a block | exit `2`, `BLOCK_ALTERED`, names the block |
| body and body hash both changed | exit `2`, `BLOCK_STALE` at submit (re-render differs) |
| marker malformed, unpaired, or a CRLF file | exit `2` `BLOCK_MALFORMED` |
| harness reflows a table inside a block | `BLOCK_ALTERED`: exact bytes are required. Whether agents copy blocks verbatim (begin lines up to about 430 bytes) is tested by the spike CAP-003 |
| a stored artifact verified later, after a price was added, corrected, or the master changed | passes with a `BLOCK_OUTDATED` warning naming the moved derived ref (ADR-0010, ADR-0015) |
| a stored ref that no longer resolves | `BLOCK_INPUT_MISSING`, a failure at submit and on every later verify |
| a price set or corrected after rendering, before submit | submit refused `BLOCK_STALE` naming `prices`; the agent re-renders |
| a status pack missing the `inbox` block | exit `2` `ARTIFACT_BLOCK_MISSING`, names `inbox`, book unchanged |
| a block rendered at another as-of than the run's | exit `2` `AS_OF_MISMATCH` |
| a revision with `supersedes` whose target last passed, or is in another run or kind | exit `2` `SUPERSEDES_INVALID` |
| the fourth submission in one chain | exit `2` `REVISION_LIMIT`; the Desk Lead hands back to the owner |
| the same bytes submitted twice in one run and kind (a status pack, or a verdict) | exit `2` `ARTIFACT_DUPLICATE`, naming the stored path; book unchanged (BA/PM rule; ADR-0023) |
| different bytes, same run and kind, no `supersedes`, head's latest verdict `FAIL` | exit `2` `SUPERSEDES_REQUIRED`, naming the head; hint: carry `supersedes: <head path>` (ADR-0023; SA-Q32 resolved) |
| different bytes, same run and kind, no `supersedes`, head `PASS` or no verdict yet | exit `2` `SUPERSEDES_REQUIRED`, naming the head; hint: a revision needs a `FAIL` first; for a new artifact, finish this run and start a new one (ADR-0023) |
| a revision with `supersedes` naming the current head (whose latest verdict is `FAIL`) | accepted (ADR-0013) |
| a revision whose `supersedes` names an artifact that is already superseded | exit `2` `SUPERSEDES_INVALID` (ADR-0013, ADR-0023) |
| two `compliance-verdict` artifacts with different bytes in one run | both accepted; verdicts are many per run (ADR-0023) |
| `artifact submit --dry-run` of identical proposal bytes twice | no-op, not `ARTIFACT_DUPLICATE` (ADR-0021, ADR-0023) |
| `artifact submit` while a blocking out-of-band finding is pending mid-run | exit `2` `OUT_OF_BAND_PENDING`; after a revert or adopt the same run continues; a derived ref moved by the adopt gives `BLOCK_STALE` and the agent re-renders (ADR-0024) |
| `render` of a block whose inputs include `positions` or `policy`, with that head missing | exit `2` `POSITIONS_HEAD_NONE` / `POLICY_HEAD_NONE`; with both missing, both listed, `POLICY_HEAD_NONE` first (ADR-0026 gf-arch12) |
| `capdesk:decision/D-0001` outside any block | exit `2` `REF_NOT_FOUND`, names `decision`, `D-0001` and the line; submit refused, book unchanged (ADR-0022) |
| `capdesk:decison/x` (kind misspelt) | exit `2` `REF_KIND_UNKNOWN` |
| the words "decision DEC-1" with no token, or a token inside a block body, or a URL that merely contains the text | not a mention; `verify` passes on this check |
| a `compliance-verdict` with both `subject` and `items`, neither, or an item that is not a recorded proposal of the run | exit `2` `VERDICT_SUBJECT_INVALID` |
| a gated kind (`strategy`, `strategy-digest`, `profile`) submitted without an approval | exit `2` `APPROVAL_REQUIRED` |
| an approval passed with a `status-pack` or `compliance-verdict` submit | exit `2` `APPROVAL_NOT_APPLICABLE` |
| `artifact submit --kind status-pack --dry-run` (or `compliance-verdict`) | exit `2` `FLAG_NOT_APPLICABLE`, `field: dry-run`; nothing recorded (ADR-0007) |
| submit (the apply) without `--run` | exit `2` `FLAG_MISSING`, `field: run`, from argv before the book is opened, so also on a directory that is not a book; nothing written (ADR-0007 gf-arch10, CAP-033 criterion 5; SA-Q46 resolved) |
| submit with a run that is not open | exit `2` `RUN_NOT_OPEN` (ADR-0013) |
| submit without `--kind` or without `--role` | exit `2` `FLAG_MISSING`, one error per absent flag (`field: kind`, `field: role`) (ADR-0007 gf-arch10, CAP-033) |
| `artifact submit --kind profile --dry-run` without `--run` | no `FLAG_MISSING`: the dry run does not require `--run`; it runs `verify` and records no proposal (ADR-0021 decision 2, ADR-0007 gf-arch10) |
| a gate-1 artifact proposal after three `FAIL` verdicts in its scope in the run (for example a fourth strategy proposal) | exit `2` `REVISION_LIMIT`, naming item kind `artifact` and scope `strategy`; nothing recorded. A digest or profile proposal whose own scope is below three is still recorded (ADR-0021 rule 7 gf-arch12, worked example 2) |
| the same proposal bytes re-recorded when their scope is already at three `FAIL`s | the rule 2 no-op, exit `0`, nothing written; the bound applies only when a new proposal would be written (ADR-0021 rule 7 gf-arch12) |
| `instruments set` changes a held instrument's master entry after an `inbox` or `stale` block was rendered | the master change alone moves no ref of those two blocks (no `instruments=` ref); the six valuation blocks give `BLOCK_STALE` (refused at submit) or `BLOCK_OUTDATED` (a warning on a later verify) naming `instruments`. If the same `instruments set` queues or clears an unknown, `unknowns=` moves and the `inbox` block gives `BLOCK_STALE` naming `unknowns` (ADR-0010, ADR-0017 decision 2) |
| `render inbox` or `render stale` with no position or no policy head | exit `2` `POSITIONS_HEAD_NONE` / `POLICY_HEAD_NONE` (both blocks read `policy` and `positions`; ADR-0026) |
| a number written in prose outside any block | not detected by `verify` in M0. Owner decision 16: M0 agent-evaluation cases check it with `figures_from_core` (ADR-0019), outside `verify`, judged on the stored artifact; Compliance also reviews it |
