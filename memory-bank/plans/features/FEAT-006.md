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
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0003, ADR-0006, ADR-0007, ADR-0010, ADR-0012, ADR-0013, ADR-0015, ADR-0017, ADR-0019, ADR-0021, ADR-0022 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions._

`render <block> [--as-of <d>]` is a pure read and needs no run. Markers carry the block kind, as-of, the input refs and the body hash (ADR-0003, marker `v=1`).

| Kind (M0) | Refs | Body |
|---|---|---|
| `weights`, `drift`, `caps`, `cash-buckets`, `concentration`, `coverage` | `instruments`, `policy`, `positions`, `prices` | valued holdings only (ADR-0017). Below 100% valuation coverage each of the first five carries "Excludes N unvalued holdings (see coverage)."; `coverage` gains a "Valuation coverage" section listing each unvalued row |
| `unknowns` | `unknowns` | the open unknowns list |
| `changes` | `base`, `positions` | position and cash diff from the base to the head. Default base: the `positions` id of the latest finished `status` run; `--since <id|none>` overrides. `base=none` renders "No earlier status pack; nothing to compare."; base equal to head renders "No change since <id16>." |
| `stale` | `policy`, `positions`, `prices` | per held instrument, each FX rate used, and each account: the date, the age in days at the as-of, and a status `ok`, `stale` (age strictly greater than `monitoring.stale_price_days` for closes and FX, `monitoring.stale_positions_days` for accounts) or `missing` (never priced or no rate at the as-of) |
| `inbox` | `unknowns` | one count per M0 inbox source. The only M0 source is open unknowns (BA/PM rule, was SA-Q15); no `doctor=` ref in M0. Unvalued holdings are not an inbox source; they show in `coverage` and `stale` |

Input refs (ADR-0010): **stored** refs (`policy=`, `positions=`, `base=`) name immutable files; **derived** refs (`prices=`, `instruments=`, `unknowns=`) hash exactly the selection the renderer read from mutable state.

`artifact submit <file> --kind <k> --run <id> --role <r>` runs `verify`. On pass: stores the artifact (`strategy` replaces `strategy.md`; the other kinds go to `reports/<kind>/`), adds 1 ledger entry and 1 commit, records it in the manifest (a `compliance-verdict` appends to `verdicts`), and returns the path. On fail: exit `2`, book unchanged, every reason named. Submits of `strategy`, `strategy-digest` and `profile` are gated and need the owner's approval; inside a run they also need a `PASS` on their proposal (`VERDICT_REQUIRED`, ADR-0021). `status-pack` and `compliance-verdict` are not gated (ADR-0012). `artifact submit … --kind strategy|strategy-digest|profile --run <id> --dry-run` runs `verify`, stores nothing in `reports/` or `strategy.md`, and records the bytes as a run proposal (ADR-0021).

`verify <artifact>` checks, in order:
1. Front matter: `kind`, `run`, `role`, `as_of`, `context_pack`; `supersedes` when present. A `compliance-verdict` also has `verdict` (`PASS|FAIL`), `gate` (`[a-z0-9-]+`, for example `setup-1`, `setup-2`, `update`, `status`) and exactly one of `subject` (a stored artifact path) or `items` (proposals recorded in this run), else `VERDICT_SUBJECT_INVALID` (ADR-0021).
2. Per block: `BLOCK_MALFORMED`; `BLOCK_ALTERED` (body hash); stored refs resolve, else `BLOCK_INPUT_MISSING`; re-render matches, else `BLOCK_STALE`. A derived ref that moved gives `BLOCK_STALE`: refused at submit, a warning on a later verify of a stored artifact (the re-render is then skipped).
3. Artifact level (ADR-0010): a `status-pack` holds at least one block of each of `changes`, `weights`, `drift`, `caps`, `cash-buckets`, `concentration`, `coverage`, `inbox`, `stale`, else `ARTIFACT_BLOCK_MISSING`; every block's as-of equals the front matter `as_of`, which equals the run's, else `AS_OF_MISMATCH`.
4. `supersedes` (ADR-0013): same run and kind, the superseded artifact's latest verdict is `FAIL`, and nothing else supersedes it, else `SUPERSEDES_INVALID`; at most 3 submissions per chain per run, else `REVISION_LIMIT`.
5. Record references (ADR-0022): a mention is a token `capdesk:<kind>/<id>` (bare or as a markdown link target) anywhere in the front matter or body, code spans included, except computed block bodies and marker lines. Every failing mention is reported with its line: `REF_KIND_UNKNOWN` (kind not `signal`, `decision` or `dossier`), `REF_MALFORMED` (empty id), `REF_NOT_FOUND`. M0 has no record stores, so every token fails `REF_NOT_FOUND`. Prose that names a record without the token is not a mention.

| Case | Expected observable result |
|---|---|
| one digit changed inside a block | exit `2`, `BLOCK_ALTERED`, names the block |
| body and body hash both changed | exit `2`, `BLOCK_STALE` at submit (re-render differs) |
| marker malformed, unpaired, or a CRLF file | exit `2` `BLOCK_MALFORMED` |
| harness reflows a table inside a block | `BLOCK_ALTERED`: exact bytes are required. Whether agents copy blocks verbatim (begin lines up to about 430 bytes) is tested by the spike CAP-003 |
| a stored artifact verified later, after a price was added, corrected, or the master changed | passes with a `BLOCK_STALE` warning naming the moved derived ref (ADR-0010, ADR-0015) |
| a stored ref that no longer resolves | `BLOCK_INPUT_MISSING`, a failure at submit and on every later verify |
| a price set or corrected after rendering, before submit | submit refused `BLOCK_STALE` naming `prices`; the agent re-renders |
| a status pack missing the `inbox` block | exit `2` `ARTIFACT_BLOCK_MISSING`, names `inbox`, book unchanged |
| a block rendered at another as-of than the run's | exit `2` `AS_OF_MISMATCH` |
| a revision with `supersedes` whose target last passed, or is in another run or kind | exit `2` `SUPERSEDES_INVALID` |
| the fourth submission in one chain | exit `2` `REVISION_LIMIT`; the Desk Lead hands back to the owner |
| the same bytes submitted twice in one run and kind | refused (BA/PM rule); error code `UNKNOWN - verify` (Architect) |
| different bytes, same run and kind, no `supersedes` | open: a second chain or a refusal, SA-Q32 (Architect) |
| `capdesk:decision/D-0001` outside any block | exit `2` `REF_NOT_FOUND`, names `decision`, `D-0001` and the line; submit refused, book unchanged (ADR-0022) |
| `capdesk:decison/x` (kind misspelt) | exit `2` `REF_KIND_UNKNOWN` |
| the words "decision DEC-1" with no token, or a token inside a block body, or a URL that merely contains the text | not a mention; `verify` passes on this check |
| a `compliance-verdict` with both `subject` and `items`, neither, or an item that is not a recorded proposal of the run | exit `2` `VERDICT_SUBJECT_INVALID` |
| a gated kind (`strategy`, `strategy-digest`, `profile`) submitted without an approval | exit `2` `APPROVAL_REQUIRED` |
| an approval passed with a `status-pack` or `compliance-verdict` submit | exit `2` `APPROVAL_NOT_APPLICABLE` |
| submit without `--run`, or with a run that is not open | exit `2` (required flag, ADR-0007) / `RUN_NOT_OPEN` |
| a number written in prose outside any block | not detected by `verify` in M0. Owner decision 16: M0 agent-evaluation cases check it with `figures_from_core` (ADR-0019), outside `verify`, judged on the stored artifact; Compliance also reviews it |
