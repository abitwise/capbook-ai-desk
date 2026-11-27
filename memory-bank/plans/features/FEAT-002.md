---
id: FEAT-002
kind: feature
epic: EPIC-001
title: "Policy, strategy and setup"
requirements: [FR-01]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.3 Strategist, 8, 9.1
created: 2026-11-27 by BA/PM
---
# FEAT-002 Policy, strategy and setup

Epic: EPIC-001

## Value
The owner starts from a preset or an interview and ends with a confirmed policy, strategy digest and owner profile.

## Scope
- Policy schema v1 per design section 9.1; `policy validate`, `policy show`.
- `strategy.md`, the one-page strategy digest, owner profile draft and confirmation.
- Instrument master with exactly one sleeve per instrument.
- One strategy preset.
- Strategist role; the `setup` workflow (owner confirms policy, profile and positions).

## Out of scope
- Remaining presets (FEAT-037).
- The Challenger question at setup (FEAT-024).
- The interview path (FEAT-041, EPIC-002; moved to M1 by owner decision 15). M0 setup is preset-only.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the shipped preset, **when** the owner completes `setup` and confirms, **then** `policy.yaml` passes `capdesk policy validate` (exit 0), and the strategy digest and owner profile exist with owner-confirmed status.
- **Given** a policy whose sleeve targets do not sum to 1.0, **when** `capdesk policy validate` runs, **then** it exits `2` and the message names the `sleeves` targets.
- **Given** a confirmed policy, **when** the Compliance Checker reviews it, **then** every policy field cites the strategy sentence it comes from (Strategist bar, design section 6.3).

## Requirements
- Functional: FR-01
- Non-functional: none

## Dependencies
FEAT-001.

## Open items
- None known.


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0005, ADR-0006, ADR-0007, ADR-0009, ADR-0011, ADR-0012, ADR-0013, ADR-0014, ADR-0017, ADR-0020, ADR-0021 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. Lines updated 2026-11-27 (context `gf-analysis3`): the confirmed install order (ADR-0005 rule 7), missing prices as derived gaps (ADR-0017 decision 5), and what "book state" means next to run records (ADR-0021). Lines updated 2026-11-27 (context `gf-analysis4`): the mapping proposal and `mapping` approval item at gate 2 and the same-run Compliance subject (ADR-0025), writes under a pending edit (ADR-0024), and the BA/PM answers to SA-Q30, SA-Q31 and SA-Q36 (context `gf-plan3`). SA-Q35 is with the owner._ Lines updated 2026-11-27 (context `gf-analysis6`): the gate 2 evidence rule, under which a breach in recorded holdings is not a Compliance `FAIL` reason (BA/PM decision in context `gf-plan5`, CAP-037 scope), and the example book's one designed breach (CAP-014); `REVISION_LIMIT` per revision scope (ADR-0021 rule 7 gf-arch12; SA-Q42 resolved); one cycle per account confirmed (owner 7A, SA-Q35 closed); the preset accepted (ADR-0027)._

`setup` flow (design 8: Strategist → Bookkeeper → Compliance; owner gates: policy, instruments, strategy, digest and profile at gate 1, then positions at gate 2). Compliance runs before EVERY owner gate (owner decision 10).

Preconditions:
- A book exists and holds the adapter. Install order, confirmed (ADR-0005 rule 7, context `gf-arch4`): `capdesk init` in an empty directory → `capdesk adapter generate --harness <h>` → the `setup` workflow in a harness session. The first two run in a terminal, before any session, and both are exempt from the ADR-0011 scan. `adapter generate` refuses a directory without `.capdesk/config.yaml` (ADR-0005 rule 2), and the `capdesk-setup` skill exists only after it, so `init` is never a step of the setup workflow. Setup's precondition is therefore: config and adapter in place, a clean `doctor`, and no policy head.
- The example inputs are copied in only after `init` and `adapter generate`, into `.capdesk/scratch/inputs/` (git-ignored and ignored by `doctor`), because `init` refuses a non-empty directory (CAP-007, ADR-0005 rule 4). Prices enter the book only through `prices set`; a file copied into `prices/` would be `FILE_UNTRACKED` in a core-managed path and would block every write (ADR-0011).
- The example inputs (owner decision 9): the preset choice, an instruments list, one generic CSV export per account (at least 2 accounts), and manual prices and FX for one as-of. Setup builds the book from them.
- M0 is preset-only (owner decision 15; the interview path is FEAT-041 in EPIC-002). M0 ships one preset, passive core; the owner approved its values (ADR-0027, accepted; CAP-013).

Steps (ADR-0021 sequence, run `R`):
1. The owner starts `setup` (`capdesk-setup` skill, or a plain request the Desk Lead routes). Routing (BA/PM rule; SA-Q36 answered in context `gf-plan3`): a book is **configured** when every setup output is stored: a policy head, `strategy.md`, the digest, the profile and at least one position version. A book that is not configured goes to `setup`; `setup` on a configured book offers `status` or `update` instead. A setup on a book that is partly set up (an earlier setup run abandoned) resumes: the new run reads book state and continues from the first item not yet stored. Stored items are not proposed or approved again; they are immutable and already carry their approval record.
2. The Desk Lead reads the adapter's capability statement and runs `run start --workflow setup --dispatch <mode> --as-of <d>`. This is setup's first core call; no `init` happens inside the workflow (ADR-0005 rule 7). In a directory with no book there is no adapter, so no Desk Lead and no `capdesk-setup` skill are loaded; the README's two terminal install commands come first. It announces `data.dispatch_mode` from the result, never its own guess (ADR-0020). `RUN_OPEN` (a leftover run): the Desk Lead runs `run abandon <id>`, says so in its closing message, and starts again. `OUT_OF_BAND_PENDING`: the Desk Lead asks the owner to adopt or revert first (FEAT-001). With both a pending edit and a leftover run, `OUT_OF_BAND_PENDING` comes first and `RUN_OPEN` only after the findings clear (ADR-0024).
3. The Strategist reads its pack (`context strategist --workflow setup --run R`). The owner picks the preset. The Strategist drafts in `.capdesk/scratch/` (git-ignored, not ledgered): strategy, policy, digest, profile, and instrument entries. The preset writes `cash.excess_must_be_labelled: false` and `monitoring.stale_price_days: 7`, `monitoring.stale_positions_days: 45` explicitly (ADR-0017). No thesis lines in M0 (BA/PM rule, was SA-Q3).
4. Proposals: each gated write is first run as a dry run with `--run R`, which records the exact bytes the apply would store under `runs/R/proposals/` and in the manifest's `proposals[]` (ADR-0021): `instruments set <instr> --dry-run --run R` (warns `SLEEVES_UNCHECKED`); `policy set <policy> --dry-run --instruments <instr> --run R` (every `policy set` check against the master merged with the draft, defaults materialised); `artifact submit <draft> --kind strategy|strategy-digest|profile --role strategist --run R --dry-run` (runs `verify`, stores nothing). A refused dry run records nothing.
5. Compliance before gate 1 (owner decision 10): `context compliance-checker --workflow setup --run R --subject proposal:<id16>` (repeatable; each id must be a proposal of run `R`, else `PROPOSAL_NOT_IN_RUN`, ADR-0025; this `context --run` is a write, ADR-0024), then a `compliance-verdict` with `items` naming the proposals and `gate: setup-1`. On `FAIL`, the Strategist revises in scratch and records new proposals; after three `FAIL` verdicts in one revision scope in the run, another proposal in that scope is refused `REVISION_LIMIT` and the Desk Lead hands back to the owner. `strategy`, `strategy-digest` and `profile` each have their own scope, as do `policy` and `instruments`, so revising the strategy and policy does not use up the digest's or the profile's revisions (ADR-0021 rule 7 gf-arch12, worked example 2; CAP-048). If the proposals do not fit the Compliance pack (`PACK_REQUIRED_OVER_BUDGET`), the kit splits gate 1 into several verdicts.
6. Owner gate 1, item by item: policy, instruments, strategy, digest, profile. Each item is approved only by the owner's own message about that item; an approval of one item does not cover an item that was not shown (gf-analysis decision on M0 confirmation, rule 2). The owner rejecting a draft is not a Compliance `FAIL` and does not count toward the bound.
7. The writes, in this order, each with `--run R` and the owner's words via `--approval-file` (ADR-0012). Each is refused `VERDICT_REQUIRED` unless every item it writes has a latest verdict of `PASS` in the run, matched by content hash (ADR-0021):
   - `instruments set <instr>`: for each instrument without a sleeve, the same change set queues an unknown `instrument:<id>` / `sleeve`. Missing exposure maps are queued as unknowns too (BA/PM rule; their field naming is the Architect's).
   - `policy set <policy>`: checks both directions (`SLEEVE_UNKNOWN`, `SLEEVE_IN_USE`), materialises every default, writes `policy/<NNNN>-<id16>.yaml` and `policy.yaml`.
   - `artifact submit --kind strategy` (writes `strategy.md`), then `--kind strategy-digest`, then `--kind profile` (stored under `reports/<kind>/`). The first policy is a creation, not a `POLICY_CHANGE` (BA/PM rule).
8. The Bookkeeper loads the first positions through the `update` import path (FEAT-003), one account at a time: `positions import <csv> --account <a> --dry-run --run R` (proposal `positions`, `data.head`; plus a `mapping` proposal when the import would add entries to `imports/mappings/<source>.yaml`, returned as `data.mapping_proposal` with `data.mapping_additions[]`, ADR-0025), Compliance verdict with `gate: setup-2` whose `items` name every proposal of that dry run, owner gate 2 (the Bookkeeper quotes the positions diff and the mapping additions with their diff against the saved file, or "no saved mapping yet"), then apply with `--expect-head`, `--run R` and the approval, whose `items` name the version and, when entries are added, the mapping file (`imports/mappings/<source>.yaml@sha256:<hex>`). The first apply passes `--expect-head none`. Because each apply is bound to the head its own dry run saw (ADR-0014), a second account's dry run must run after the first account is applied. One cycle and one owner confirmation per account, confirmed by the owner (second decision set, 7A; SA-Q35 closed). `REVISION_LIMIT` counts per account (`positions`, account) and per mapping source (`mapping`, source from `proposals[].source`), so `FAIL`s on one account never hand back early on the next, except through a shared source scope (ADR-0021 rule 7 gf-arch12, worked examples 1 and 3).
   Gate 2 evidence (BA/PM decision in context `gf-plan5`, CAP-037 scope; confidence medium, reading design 6.3 "no broken rule reaches the owner" as rules a proposal can break, not facts it records): Compliance judges a `positions` or `mapping` proposal against its source (every row of the export accounted for, the account scope, the diff against the head or "no head yet", the mapping additions), not against the policy. A drift or limit breach in the holdings the proposal records is a fact the owner states (invariant 7), so it is NOT a `FAIL` reason: the verdict may note it, the apply goes ahead on a `PASS`, and the status pack reports the breach. Without this rule a breach at setup would loop gate 2 into `REVISION_LIMIT`. Accounts still missing once a position version exists are added through `update` (BA/PM rule, SA-Q36).
9. Prices step (SA-Q30, BA/PM rule in context `gf-plan3`): after the last account's positions apply and before `run finish`, the Bookkeeper transcribes the prices the owner supplies (from the owner's message or a file the owner provided; for the example, `.capdesk/scratch/inputs/`) with one `prices set` per close or FX rate. It never looks up, estimates or derives a price. `prices set` is not gated (FEAT-004). The Bookkeeper then quotes the `compute` valuation coverage and names every holding still unvalued. Until a price exists, a holding is unvalued (`PRICE_NEVER`, or `FX_NEVER`). That is a derived coverage gap, recomputed on every read; no command writes it to `unknowns.yaml`, and it clears when `prices set` adds the price (ADR-0017 decision 5, confirmed in context `gf-arch4`). After setup, `unknowns.yaml` holds only the unknowns a successful write queued, here the `sleeve` and exposure unknowns from `instruments set`.
10. `run finish` (exit 0; `data.status` is `finished` or `failed` with `outcome_reasons`). A stored artifact's verdict is the latest one naming its path or holding an `artifact` item with its content hash, so the gate-1 `PASS` on the strategy, digest and profile proposals covers the stored artifacts with no second review (ADR-0021). Then the Desk Lead's closing message (done / needs a decision / next).

Observable end state: `policy validate` exits 0; `strategy.md`, the digest and the profile are stored; the ledger-replay check finds exactly one approval record per confirmed item (policy, instruments, strategy, digest, profile, and each positions apply), each naming the item's id and quoting an owner message (ADR-0012), and a `mapping` item on every import entry that wrote a mapping file (ADR-0025); `compute` reports the valuation coverage the Bookkeeper quoted (100% on the example inputs, which price every holding: CAP-014, CAP-037); every instrument has exactly one sleeve or an open `sleeve` unknown; position version 1 has `parent: null`; the manifest lists roles, pack ids, `dispatch_mode`, `dispatch_forced`, the proposals and the `setup-1` and `setup-2` verdicts, with `status: finished`; `doctor` exits 0 (exports are kept in `.capdesk/scratch/inputs/` or outside the book, SA-Q31, BA/PM rule in context `gf-plan3`).

Policy validation (ADR-0006, ADR-0009, ADR-0017): sleeve ids unique; targets in [0, 1] summing to 1 within 1e-9; vehicle weights sum to 1 within a sleeve; vehicle instruments exist; no sleeve dropped that an instrument still uses; `monitoring` thresholds are integers ≥ 0; unknown keys refused everywhere, inside `monitoring` too.

| Case | Expected observable result |
|---|---|
| owner rejects or edits a draft at gate 1 | book state unchanged: no policy version, `instruments.yaml`, `strategy.md`, digest or profile is written and `.capdesk/state.yaml` is unchanged. Run records do change (manifest, packs, proposals, verdicts); the rejected proposal stays in the run as a record (ADR-0021). The Strategist revises, records new proposals, and Compliance runs again before the gate is shown again. CAP-037 criterion 2 carries this wording (BA/PM, context `gf-plan3`). A test compares the book-state set listed here, not the whole book: the verdict artifacts land in `reports/compliance-verdict/`, and the ledger and git history gain entries for packs, proposals and verdicts (run records; System Analyst decision in context `gf-analysis3`) |
| Compliance `FAIL` on the proposals before gate 1 | the owner is not asked to confirm a failing item; the Strategist revises. Three `FAIL`s in one revision scope in the run: the next proposal in that scope is refused `REVISION_LIMIT`, naming the item kind and the scope; the Desk Lead hands back to the owner. Other scopes are still recorded (ADR-0021 rule 7 gf-arch12) |
| `FAIL` 1 lists all five gate-1 proposals; `FAIL`s 2 and 3 list only the revised strategy and policy | a new strategy or policy proposal is refused `REVISION_LIMIT`; a revised digest or profile (each at 1) is recorded (ADR-0021 rule 7, worked example 2) |
| an account's export, once recorded, breaches a drift band or a limit of the policy just stored (for example the example book's `equity-em` on the relative band, CAP-014) | not a `FAIL` reason at `setup-2`: Compliance judges the proposal against its source; the verdict may note the breach; with a `PASS` the owner confirms and the apply stores the facts; `compute` and the first status pack report the breach (BA/PM decision in context `gf-plan5`; CAP-037 criterion 1 checks exactly 1 designed breach and both `setup-2` verdicts `PASS`) |
| a `setup-2` proposal that fails an item of the gate 2 evidence checklist (rows accounted for, account scope, diff or "no head yet", mapping additions) | a `FAIL` reason; the owner is not asked; the Bookkeeper re-runs the dry run. Which concrete faults can reach Compliance after the core's own row checks is not listed anywhere: `UNKNOWN - verify` (CAP-037, CAP-034 role file) |
| a gated write in the run with no `PASS` verdict on its item (none, a `FAIL`, or a `PASS` revoked by a later `FAIL`) | exit `2` `VERDICT_REQUIRED`, naming each item and its latest verdict; nothing written |
| a gated write without `--run` while the setup run is open | exit `2` `RUN_FLAG_REQUIRED`, naming the open run. `ledger adopt` is the one exemption (ADR-0024) |
| `--subject proposal:<id16>` naming a proposal recorded in another run (for example an abandoned earlier setup run), an unknown id, or given without `--run` | exit `2` `PROPOSAL_NOT_IN_RUN`, no pack stored; for another run's proposal the error names that run and the hint says to re-run the dry run with `--run R` (ADR-0025) |
| gate-2 apply with a `PASS` on the positions proposal but none on the `mapping` proposal | exit `2` `VERDICT_REQUIRED`, naming the mapping item; nothing written (ADR-0025) |
| `instruments set` between a gate-2 dry run and its apply | the mapping file the apply would write has another hash, so no `PASS` matches: `VERDICT_REQUIRED`; the Bookkeeper re-runs the dry run (ADR-0025) |
| a positions import that adds no mapping entries | one proposal (`positions`); the approval names the version only (ADR-0025) |
| an out-of-band edit (for example to `strategy.md`) during the setup run | every later write in the run is refused `OUT_OF_BAND_PENDING`, `context --run`, `run finish` and `run abandon` included; the Desk Lead asks the owner to revert or adopt, then the same run continues at the refused step (ADR-0024; FEAT-001) |
| `run start` without `--dispatch` while config `dispatch: auto` | exit `2` `DISPATCH_REQUIRED` (ADR-0020) |
| a gated write run without `--approval`/`--approval-file` | exit `2` `APPROVAL_REQUIRED`, nothing written |
| an approval passed to `--dry-run` or to an ungated command | exit `2` `APPROVAL_NOT_APPLICABLE`, nothing written |
| targets do not sum to 1.0 | exit `2`, error `field` names the sleeve targets |
| a typo key in the policy or in `monitoring` | exit `2`, names the key |
| a negative or non-integer stale threshold | exit `2`, names the field (ADR-0017) |
| `excess_must_be_labelled: true` set explicitly in M0 | accepted with warning `EXCESS_LABELS_UNAVAILABLE` (exit 0); every excess then shows as a breach (ADR-0017, owner decision 13) |
| instrument with no sleeve | accepted; unknown `instrument:<id>`/`sleeve` queued in the same change set; `compute` reports a coverage gap; the unknown is removed when a later `instruments set` supplies the sleeve |
| instrument whose `sleeve` is not a policy sleeve, once a policy head exists | exit `2` `SLEEVE_UNKNOWN` |
| policy draft drops a sleeve an instrument still uses | exit `2` `SLEEVE_IN_USE`, naming the instruments |
| `instruments set` with content equal to the master | warning `NO_CHANGE`, exit 0, nothing written |
| duplicate `id`, or duplicate `isin` across the master | exit `2` |
| `config.yaml` `approval_mode` other than `chat` | config validation fails, `APPROVAL_MODE_UNSUPPORTED` (ADR-0012) |
| `setup` asked for on a configured book | the Desk Lead offers `status` or `update`; no run starts (BA/PM rule) |
| a policy field with no strategy sentence behind it | Compliance `FAIL`. The schema carries no citation, so this check is judgement, not mechanical |
| a later Compliance review of a stored `strategy`/`strategy-digest`/`profile` artifact gives `FAIL` | the stored artifact's latest verdict is now `FAIL`, so `run finish` gives `failed`. A revision is a new gated submit with `supersedes` (ADR-0013), which needs a new proposal, a `PASS` and the owner's approval again; at most 3 submissions per chain, then `REVISION_LIMIT` |
| setup session ends before `run finish` | the run stays `open`; the next `run start` gets `RUN_OPEN`; the Desk Lead abandons it and reports it. Items already written stay written; their approval records remain in the ledger. The book is not configured (step 1), so the owner's next request routes to `setup`, which resumes from the first item not yet stored without re-proposing or re-approving stored items. Proposals and verdicts from the abandoned run cannot be reused (`PROPOSAL_NOT_IN_RUN`, `VERDICT_SUBJECT_INVALID`); remaining items are proposed and reviewed again in the new run (BA/PM rule SA-Q36 in context `gf-plan3`; ADR-0025) |
| setup interrupted after a position version exists but with accounts still unimported | the book is configured, so `setup` offers `status` or `update`; the remaining accounts are loaded through `update` with the same import cycle (BA/PM rule SA-Q36) |
