---
id: FEAT-005
kind: feature
epic: EPIC-001
title: "Context packs and run manifests"
requirements: [FR-05, NFR-01, NFR-03, NFR-07]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.2, 9.5
created: 2026-11-27 by BA/PM
---
# FEAT-005 Context packs and run manifests

Epic: EPIC-001

## Value
Each agent starts from a small, purpose-built pack instead of browsing the book, and every artifact traces to exactly what the agent saw.

## Scope
- `capdesk context <role> --workflow <w> [--subject <id>]`: standing, situation and memory layers.
- Per-role size budget, filled in priority order; omitted items reported.
- `run start`, `run finish`, `run status`; manifest fields per design section 9.5, including each role's pack hash.

## Out of scope
- Roll-ups of older periods (FEAT-031).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the same book contents and policy version, **when** the same pack is built twice, **then** the two packs are byte-identical (equal hash).
- **Given** a role with budget N, **when** its pack is built, **then** the pack size is at most N and every omitted item is listed.
- **Given** a finished run, **when** its manifest is read, **then** it lists the workflow, policy version, position version hash and each role's context-pack hash.

## Requirements
- Functional: FR-05
- Non-functional: NFR-01, NFR-03, NFR-07

## Dependencies
FEAT-001, FEAT-004.

## Open items
- Per-role budget values and their unit: `UNKNOWN - verify` (design section 18, left to the builder).


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0006, ADR-0007, ADR-0008, ADR-0010, ADR-0011, ADR-0013, ADR-0020, ADR-0021 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. Lines updated 2026-11-27 (context `gf-analysis4`): `context --run` as a write and runs blocked by a pending edit (ADR-0024, SA-Q33), the same-run Compliance subject and the `mapping` proposal (ADR-0025, SA-Q38, SA-Q37), one chain per run and kind at `run finish` (ADR-0023, SA-Q32), and the codes from ADR-0026. Lines updated 2026-11-27 (context `gf-analysis5`): the builder head-refusal rule (ADR-0026 as amended in gf-arch8, SA-Q41 resolved), the Compliance budget (ADR-0008, 32 KiB), the second account's mapping proposal (ADR-0025, SA-Q43 confirmed), and the SA-Q42 decider (BA/PM)._ Lines updated 2026-11-27 (context `gf-analysis6`): `REVISION_LIMIT` per revision scope, with the `mapping` scope read from `proposals[].source` (BA/PM decision in context `gf-plan4`, ADR-0021 rule 7, ADR-0025, ADR-0006 and ADR-0013 as amended in gf-arch12; SA-Q42 resolved); both fixed lines, policy first, when both heads are missing (ADR-0026 gf-arch12); `FLAG_MISSING` for an absent `--workflow` and the config check at `run start` and on `context` (ADR-0007 and ADR-0026 gf-arch10; SA-Q44 and SA-Q46 resolved)._ Lines updated 2026-11-28 (context `gf-analysis7`): one failing check stops the command, in the step 3 group order (ADR-0026 section "One failing check stops the command", gf-arch13; SA-Q48 resolved): `RUN_OPEN` before `DISPATCH_REQUIRED`, `HEAD_MOVED` alone for a stale second-account dry run, the row errors before `REVISION_LIMIT`, `APPROVAL_REQUIRED` before `VERDICT_REQUIRED`._

`context <role> --workflow <w> [--subject <id>] [--run <id>]`. M0 roles: Desk Lead, Strategist, Bookkeeper, Portfolio Analyst, Compliance Checker. M0 workflows: `setup`, `update`, `status`. `--workflow` is required: absent, exit `2` `FLAG_MISSING`, `field: workflow`, from argv before the book is opened (ADR-0007 gf-arch10, CAP-026).
- Filled in priority order within the role's `pack_budget_bytes`: required sections, standing, situation, memory. A section that does not fit whole is skipped and listed under `## Omitted` with the `capdesk show` call that fetches it (ADR-0008).
- No timestamps or absolute paths, so the same state gives the same pack id.
- With `--run`, the core stores the pack in ~~`runs/<id>/packs/<role>.md`~~ `runs/<id>/packs/<role>-<id16>.md` (cap026-k, owner-signed 2026-12-15; ADR-0032 decision 4b: every pack is kept) and writes its id, size and omitted list into the manifest. An agent never types a pack hash. Kit rule for FEAT-007: every workflow step calls `context` with `--run`, or NFR-03 is not met.
- `context … --run <id>` is a write (ADR-0024): it passes the guarded writer, so `readonly` refuses it `PROFILE_DENIED`, it takes the book lock, a blocking out-of-band finding refuses it `OUT_OF_BAND_PENDING` with no pack stored, and a run that is not open gives `RUN_NOT_OPEN`. Without `--run`, `context` stays a read: it prints the pack with the blocking findings in `warnings[]` and stores nothing.
- A role and workflow pair with no pack builder (or an unknown role): exit `2` `PACK_UNDEFINED`, naming the role and workflow and listing the workflows that role's builder serves (an empty list for an unknown role) (ADR-0026).
- Refusal vs "Not available" (ADR-0026, section "Which M0 pack builders refuse on a missing head"; SA-Q41 resolved). A builder is refused `POSITIONS_HEAD_NONE` and/or `POLICY_HEAD_NONE` only when one of its **required** sections (ADR-0008 fill step 2) needs the missing head. A non-required section that needs a missing head is neither refused nor omitted: it renders the fixed line "Not available: no position version yet." or "Not available: no policy version yet." and is never listed under `## Omitted` (which keeps its meaning: over budget, fetch with `capdesk show`). In M0 only `portfolio-analyst` / `status` refuses; every other M0 builder answers on a fresh book, so setup can start. The per-role table is in ADR-0026 and is not repeated here. A non-required section that needs BOTH heads while both are missing renders both fixed lines, each on its own line, policy line first ("Not available: no policy version yet." then "Not available: no position version yet."), in place of only the head-dependent part of the section; when a builder refuses on both, `errors[]` lists `POLICY_HEAD_NONE` before `POSITIONS_HEAD_NONE` (ADR-0026 section "Both heads missing", gf-arch12). In M0 this occurs only in the Desk Lead inbox on a book with neither head.
- Desk Lead pack: no holdings detail or dossiers. Bookkeeper pack: the dry-run result, the saved mapping, the head and the instrument master. Compliance pack: only the subject, the verify result, the limits and the checklist; never the conversation. Before an owner gate the subject is one or more run proposals (`--subject proposal:<id16>`, repeatable): each proposal's bytes plus its diff against the current head (or "no head yet"), or its `verify` result for an artifact (ADR-0021). For a `mapping` proposal, the added entries and the diff against the saved mapping file `imports/mappings/<source>.yaml`, whose source the builder reads from the proposal's `proposals[].source`, or "no saved mapping yet" (ADR-0025 gf-arch12). Each `<id16>` resolves only against the `proposals[]` of the run named by `--run`; an unknown id, another run's proposal, or a `proposal:` subject without `--run` gives exit `2` `PROPOSAL_NOT_IN_RUN` and stores nothing. For another run's proposal the error names that run and the hint says to re-run the dry run with `--run <this run>` (ADR-0025). Over budget: `PACK_REQUIRED_OVER_BUDGET`, and the kit splits the gate into several verdicts, keeping the strategy and policy proposals in one verdict. The Compliance budget is 32 KiB (ADR-0008, gf-arch8), a planning estimate that stays `UNKNOWN - verify` until CAP-027 and CAP-043 measure it on the example inputs.

Runs (ADR-0006 as amended by ADR-0013):
- `run start --workflow <w> [--dispatch spawn|role-load] [--harness <h>] [--profile <p>] [--as-of <d>]` resolves the dispatch mode against config `dispatch` (ADR-0020: `auto` takes `--dispatch`, and omitting it gives `DISPATCH_REQUIRED`; `role-load` forces role-load, with warning `DISPATCH_FORCED` if `spawn` was passed), records `dispatch_mode` and `dispatch_forced`, and creates `runs/<NNNN>-<workflow>/manifest.yaml` with `status: open` and the run's single as-of, policy version, position version and price selection id. It is a write, so it passes the guarded writer, step 2a included (ADR-0011). `--workflow` is required (`FLAG_MISSING`, `field: workflow`, ADR-0007 gf-arch10, CAP-024). The config check is the first check of step 3, after the scan (ADR-0026 gf-arch10); then run state (`RUN_OPEN`), then `DISPATCH_REQUIRED`, and the first that fails is the only refusal reported (ADR-0026 gf-arch13).
- One open run per book: `run start` while a run is open gives exit `2` `RUN_OPEN`, naming the open run and its `started_at`, hint `capdesk run abandon <id>`. There is no clock-based expiry.
- Any command given `--run <id>` for a run that is not open gives exit `2` `RUN_NOT_OPEN`. Commands that take no `--run` still work with no run open.
- Packs, proposals (`proposals[] {kind, id, path}`, from dry runs given `--run`, stored under `runs/<id>/proposals/`; `kind` includes `mapping` for an import that adds mapping entries, and only a `mapping` entry also carries `source: <name>`, the import's source, written by the dry run, ADR-0025, ADR-0006 gf-arch12), artifacts (with `supersedes`) and verdicts (`verdicts[] {gate, artifact, items, verdict, reasons, record}`) are added to the manifest as they are stored (ADR-0021). A dry run with `--run` is a write: lock, pending-edit scan, refused under `readonly`. Re-recording a byte-identical proposal is a no-op.
- `run abandon <id> [--reason <text>]`: `status: abandoned`, `finished_at`, `reason`. Not gated, but a write: refused `OUT_OF_BAND_PENDING` while a blocking finding is pending, with no exemption (ADR-0024). Stored artifacts and verdicts stay.
- `run finish <id>`: a run holds at most one chain per artifact kind, verdicts excepted (ADR-0023), so there is at most one chain head per kind. `finished` when every chain-head artifact of a kind that needs a verdict (every M0 kind except `compliance-verdict`) has a latest verdict of `PASS`, found by its path or by an `artifact` item with its content hash, so a pre-gate `PASS` on its proposal counts (ADR-0021); otherwise `failed` with `outcome_reasons[]` naming each such artifact and its last verdict reasons. Exit 0 either way; `data.status` carries the outcome.
- `run status [<id>]` answers "finished, with a passing artifact" for the harness checks (design 12.4) and the M0 exit run, and reports `outcome_reasons`.

| Case | Expected observable result |
|---|---|
| same pack built twice | equal id |
| role/workflow pair the role does not serve, or an unknown role | exit `2` `PACK_UNDEFINED`, naming the pair and listing the workflows the role serves (empty for an unknown role); nothing stored (ADR-0026) |
| `context` without `--run` | pack to stdout only; nothing recorded (ADR-0008); a blocking out-of-band finding is a warning only (ADR-0024) |
| `context --run` with a blocking out-of-band finding pending | exit `2` `OUT_OF_BAND_PENDING`, no pack stored, manifest unchanged (ADR-0024) |
| `context --run` under `--profile readonly` | exit `2` `PROFILE_DENIED` (ADR-0024) |
| `context compliance-checker --subject proposal:<id16>` naming another run's proposal, an unknown id, or with no `--run` | exit `2` `PROPOSAL_NOT_IN_RUN`; another run's proposal is named with that run; no pack stored (ADR-0025) |
| `context portfolio-analyst --workflow status` with no position or no policy head | exit `2` `POSITIONS_HEAD_NONE` / `POLICY_HEAD_NONE`, both listed when both are missing, `POLICY_HEAD_NONE` first; nothing stored (ADR-0026 gf-arch12) |
| any other M0 builder (`strategist`, `compliance-checker`, `bookkeeper`, `desk-lead`) on a book fresh from `init` | not refused; the pack is built (and stored with `--run`); each non-required section that needs a missing head renders its fixed "Not available: …" line (ADR-0026) |
| `context desk-lead` with one head missing | the inbox's unvalued-holdings count renders that head's fixed line; the open-unknowns count still renders (ADR-0026) |
| `context desk-lead` with both heads missing (a fresh book at the start of setup) | in place of the unvalued-holdings count, the two fixed lines, each on its own line, policy line first: "Not available: no policy version yet." then "Not available: no position version yet."; the open-unknowns count still renders; same state, same pack id (ADR-0026 gf-arch12; CAP-028 golden) |
| `context compliance-checker` on a first `positions` proposal | the subject shows "no head yet"; the limits section comes from the policy head, else from a `policy` proposal among the subjects, else the fixed line (ADR-0026, ADR-0021) |
| a non-required section that needs a missing head | rendered as the fixed line, not listed under `## Omitted`; the same state gives the same pack id (ADR-0026) |
| required sections alone exceed the budget | exit `2` `PACK_REQUIRED_OVER_BUDGET`, sizes named |
| `run start` while another run is open (for example left by a crashed session) | exit `2` `RUN_OPEN`; the Desk Lead runs `run abandon <id>`, starts again, and says so in its closing message |
| `run start` with no `--dispatch` under `dispatch: auto` while a run is open | exit `2` `RUN_OPEN` only, no `DISPATCH_REQUIRED`; after `run abandon` (or `run finish`) the same command gives `DISPATCH_REQUIRED` only. A flag cannot fix `RUN_OPEN`, so run state is checked first (ADR-0026 gf-arch13; CAP-025 criterion 8, CAP-024 scope order) |
| `context --run`, `artifact submit` or `run finish` naming a finished, failed or abandoned run | exit `2` `RUN_NOT_OPEN`, nothing written |
| `run start` with a blocking out-of-band edit pending | exit `2` `OUT_OF_BAND_PENDING`; no run is created |
| `run start` with a blocking edit pending AND a run left open | `OUT_OF_BAND_PENDING` first; `RUN_OPEN` only after the findings clear (ADR-0024 refusal order) |
| `run start` with no heads (setup on a fresh book) | not refused; the manifest records `null` for the missing version ids (ADR-0026, ADR-0013) |
| `run start` or `context` without `--workflow` | exit `2` `FLAG_MISSING`, `field: workflow`, before `NOT_A_BOOK` (ADR-0007 gf-arch10; SA-Q46 resolved) |
| `run start` after an unadopted hand edit of `.capdesk/config.yaml` (valid or invalid, for example `dispatch: always`) | exit `2` `OUT_OF_BAND_PENDING` with `FILE_MODIFIED` naming the config; no `DISPATCH_SETTING_INVALID`, no `DISPATCH_REQUIRED`; no run created (ADR-0026 case table, ADR-0020 rule 3; CAP-024 criterion 9) |
| `run start` with an invalid config and nothing pending (a file from a newer capdesk) | exit `2` `CONFIG_INVALID` or the field code (for example `DISPATCH_SETTING_INVALID`), before `DISPATCH_REQUIRED` and `RUN_OPEN`; no run created (ADR-0026) |
| `context` without `--run` (a read) while the config on disk is invalid | refused, exit `2` `CONFIG_INVALID` or the field code; any scan finding kept in `warnings[]`; no pack printed (ADR-0026) |
| an out-of-band edit appears mid-run | every later write in the run is refused `OUT_OF_BAND_PENDING`, `context --run`, dry runs with `--run`, `artifact submit`, `run finish` and `run abandon` included, with no exemption. The run stays `open`. The owner reverts with git or runs `ledger adopt` (allowed with a run open, no `--run`, `run: null`); then the SAME run continues at the refused step. A derived ref moved by the adopt gives `BLOCK_STALE` at the next submit and the agent re-renders (ADR-0024; SA-Q33 resolved) |
| the session ends while the run is blocked | the run stays `open`; the next session sees `OUT_OF_BAND_PENDING`, then `RUN_OPEN`; the Desk Lead reports the abandoned run (ADR-0024, ADR-0013) |
| every artifact `PASS` | `run finish` gives `status: finished` |
| a chain head without `PASS` (FAIL, or no verdict yet) | `run finish` gives `status: failed` with the reasons; exit 0 |
| a failed or abandoned `status` run | never becomes the `changes` block's default base (ADR-0010) |
| config `dispatch: role-load` | every run records `dispatch_mode: role-load`, `dispatch_forced: true`, whatever `--dispatch` said (ADR-0020) |
| a new proposal whose revision scope already has three `FAIL` verdicts in the run | exit `2` `REVISION_LIMIT`, naming the item kind and the scope; nothing recorded; the Desk Lead hands back to the owner. Proposals in other scopes are still recorded. The scope table (positions per account from `origin.account`; a `positions add` batch as its own scope; `mapping` per source from `proposals[].source`; `artifact` per front matter kind; `policy`; `instruments`) and the counting rule (one `FAIL` counts once in each distinct scope its items touch; a review after submit never counts) are in ADR-0021 rule 7 as amended in gf-arch12 (BA/PM decision in context `gf-plan4`; owner CAP-048; SA-Q42 resolved) |
| two accounts in one setup run, three `FAIL`s on ACC-1's `positions` proposals | an ACC-2 dry run with `--run` records its proposal; a fourth ACC-1 dry run is refused `REVISION_LIMIT` naming `positions` and ACC-1, book unchanged (ADR-0021 rule 7, worked example 1) |
| an import dry run that would record a `positions` and a `mapping` proposal, with either scope at three `FAIL`s | refused whole with `REVISION_LIMIT`, nothing recorded (NFR-10). So an ACC-2 dry run from source `broker-x` that adds mapping entries is refused when (`mapping`, `broker-x`) is at three, although (`positions`, ACC-2) is at zero; one that adds no entries, or one from another source, is accepted (ADR-0021 rule 7, worked example 3). Whether Compliance reviews a `mapping` proposal in its own verdict, to keep a positions-only `FAIL` off the source scope, is a kit choice left to BA/PM (ADR-0021 gf-arch12) |
| an import dry run with `--run` whose (`positions`, account) scope has three `FAIL`s, and whose file has an unmapped row | exit `2` with the row errors only: `ROW_UNMAPPED` for that row, every other failing row, and `data.unmapped[]`; no `REVISION_LIMIT`; nothing recorded. Once the rows resolve, the same dry run gives `REVISION_LIMIT` for each full scope: (`positions`, account), and (`mapping`, source) too if that scope is also full. `REVISION_LIMIT` is group 6, checked once for every scope, after the row check in group 5 (ADR-0026 gf-arch13; CAP-048 criterion 13) |
| a gated apply inside the run with no approval and no `PASS` verdict (for example `policy set --run` with an unreviewed proposal) | exit `2` `APPROVAL_REQUIRED` only; with the approval added, `VERDICT_REQUIRED` naming the item and its latest verdict (none). The verdict check reads the items the approval names, so it runs after it (ADR-0026 gf-arch13; CAP-051 criterion 9) |
| a gated write with neither `--run` nor an approval while a run is open | exit `2` `RUN_FLAG_REQUIRED` only, naming the open run (run state, group 2) (ADR-0026 gf-arch13; CAP-051 criterion 10) |
| a manifest `proposals[]` entry of kind `mapping` | carries `source`; the Compliance pack and the `REVISION_LIMIT` check read it, and neither reads the ledger for it (ADR-0025, ADR-0021 gf-arch12) |
| a second account imported from the same source in the same setup run, after the first account's apply | its dry run's `mapping` proposal is the full file as the first apply saved it plus its own additions; the Compliance diff is against that saved file; the first account's applied proposal is untouched (ADR-0025, SA-Q43 confirmed, owner decision 7A) |
| a second account's dry run made before the first account's apply, then applied after it | exit `2` `HEAD_MOVED` only, not also `VERDICT_REQUIRED`: the head check (step 3 group 3) comes before the gate (group 6), and the moved head is the root cause of the stale mapping bytes. The Bookkeeper re-runs the dry run, the same remedy as for either code (ADR-0026 gf-arch13 case table, ADR-0014, ADR-0025) |
| a second artifact of one kind in the run | refused at submit (`ARTIFACT_DUPLICATE` or `SUPERSEDES_REQUIRED`, FEAT-006), so `run finish` never sees two heads of one kind (ADR-0023) |
| the owner wants a fresh status pack after a `PASS` (for example after adding prices) | a new `status` run; the Desk Lead says so (ADR-0023 kit rule) |
| harness and model | recorded as the Desk Lead declares them ("where known") |
| manifest times | audit timestamps from the CLI's injected `now`; not computed output (ADR-0002) |
| `--as-of` omitted on later commands in a run whose session crosses midnight | the default moves to the new date; renders then disagree with the run's as-of and `artifact submit` is refused `AS_OF_MISMATCH` (ADR-0010). Kit rule: pass the run's as-of explicitly on every `context` and `render` call |
