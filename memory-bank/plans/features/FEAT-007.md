---
id: FEAT-007
kind: feature
epic: EPIC-001
title: "M0 desk kit: charter, roles and workflows"
requirements: [FR-06, FR-25, NFR-09, NFR-11]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.1-6.4, 8, 8.1
created: 2026-11-27 by BA/PM
---
# FEAT-007 M0 desk kit: charter, roles and workflows

Epic: EPIC-001

## Value
The owner talks to a desk, not a tool: a Desk Lead routes the request, specialists draft, Compliance gates, and the owner gets a status pack.

## Scope
- The desk charter.
- Role files per design section 6.4 for Desk Lead, Strategist, Bookkeeper, Portfolio Analyst and Compliance Checker.
- Workflows `setup`, `update` and `status` as skills.
- Status pack contents per design section 8.1.
- Desk Lead routing of a plain-language request to a workflow.

## Out of scope
- Allocator, Risk Sentinel, Research Analyst, Scout, Challenger roles (later epics).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a plain-language request such as "where do I stand?", **when** the Desk Lead receives it, **then** it routes to `status` (agent-evaluation case) and asks back when a request could mean two workflows with different consequences.
- **Given** the example book after `setup`, **when** `status` runs, **then** the status pack contains changes, weights against targets, breaches, cash buckets, concentration with coverage, the inbox and stale data, and passes `verify`.
- **Given** any interactive workflow, **when** an artifact reaches the gate, **then** the Compliance Checker's `PASS` or `FAIL` verdict is recorded in the run manifest.
- **Given** a new owner with the example book, **when** they start `setup`, **then** they reach a first status pack in one session (NFR-11).

## Requirements
- Functional: FR-06, FR-25
- Non-functional: NFR-09, NFR-11

## Dependencies
FEAT-002 to FEAT-006.

## Open items
- None known.


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0005, ADR-0010, ADR-0011, ADR-0012, ADR-0013, ADR-0017, ADR-0019, ADR-0020, ADR-0021 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. `setup` steps are in FEAT-002; `update` steps are in FEAT-003._ Lines updated 2026-11-27 (context `gf-analysis6`): three rows brought in line with later BA/PM decisions already in FEAT-002 and FEAT-006 (configured-book routing SA-Q36, prices step SA-Q30, two inbox sources, all context `gf-plan3`), the example book's one designed breach (CAP-014, context `gf-plan5`), and the M0 spawn-failure rule (BA/PM, context `gf-plan4`)._

Flow spine, the same in every M0 workflow: route → announce the dispatch mode → `run start` → for each role: the core builds the pack (`context … --run`) → the role works → the role submits through the core and returns a path and a one-line status → Compliance before every owner gate (owner decision 10): each gated write is first run as a dry run with `--run`, which records a proposal, and Compliance submits a verdict naming those proposals and the gate (ADR-0021) → the owner gate where the workflow has one → each gated write applied with `--run` and the owner's words (`--approval-file`, ADR-0012), refused `VERDICT_REQUIRED` without a `PASS` → `run finish` → closing message (done / needs a decision / next). Files are the handoff: the Desk Lead passes paths, never content. Agents do no arithmetic: every figure they show the owner is quoted from a core result.

Routing (FR-25, BA/PM rules). The Desk Lead maps a plain request to `setup`, `update` or `status` (skills `capdesk-setup`, `capdesk-update`, `capdesk-status`, ADR-0005).
- A book that is not configured: `setup`. Configured means every setup output is stored: a policy head, `strategy.md`, the digest, the profile and at least one position version (BA/PM rule SA-Q36, context `gf-plan3`; FEAT-002 step 1).
- `status` asked for before setup has finished: routed to `setup`.
- `setup` asked for on a configured book: the Desk Lead offers `status` or `update`; no run starts.
- A request that could mean two workflows with different consequences: ask back.
- A workflow M0 does not have (for example "deploy my 1000"): "not available"; no run starts; nothing improvised.

`status` flow (Portfolio Analyst → Compliance; no owner gate):
1. Route; `run start --workflow status --dispatch <mode> --as-of <d>`; announce `data.dispatch_mode` from the result (ADR-0020). `RUN_OPEN`: abandon the leftover run and report it. `OUT_OF_BAND_PENDING`: ~~ask the owner to adopt or revert first~~ (gf-arch71, ADR-0024 rule 5, ADR-0011 gf-arch58) quote each finding's code, file and hint from `errors[]`. Ask the owner to take the remedy that finding's hint names. Offer `ledger adopt` only where the hint offers it (it contains `capdesk ledger adopt`), and only with the owner's own words as the approval. Otherwise offer the hint's own remedy, such as restoring from git, moving a new file out of the book, or making the file readable. The Desk Lead never edits, restores or moves a book file itself. No pack can be produced until the scan is clean.
2. `context portfolio-analyst --workflow status --run <id>`, with the run's as-of.
3. The Portfolio Analyst renders the nine required blocks (`changes`, `weights`, `drift`, `caps`, `cash-buckets`, `concentration`, `coverage`, `inbox`, `stale`) at the run's as-of, drafts in `.capdesk/scratch/` with the blocks unchanged, and runs `artifact submit --kind status-pack` (not gated). It returns the path and a one-line status.
4. `context compliance-checker --workflow status --subject <path> --run <id>`. The Checker submits a `compliance-verdict` with `subject: <path>`, `gate: status` and `PASS`/`FAIL` with reasons; the verdict lands in the manifest.
5. On `FAIL`: the Portfolio Analyst submits a revision with `supersedes: <path>`; Compliance checks it again. At most 3 submissions per chain (`REVISION_LIMIT`), then the Desk Lead stops and hands back to the owner (ADR-0013).
6. `run finish`: `finished` if the chain head has `PASS`, otherwise `failed` with `outcome_reasons`.
7. Closing message: what was done; what needs a decision (open unknowns, valuation gaps and stale rows from the pack, non-blocking `doctor` findings); what happens next. For a `failed` run it states that Compliance failed the pack, quotes the reasons from `run status`, and names the latest revision. A leftover run it abandoned is reported.

Observable result: a stored status pack holding all nine required blocks; `verify` exits 0; the manifest holds both pack ids, the `PASS` verdict and `status: finished`. On the example book the M0 agent-evaluation cases (ADR-0019, owner decision 16: `status-figures-example`, `status-figures-gaps`, `status-figures-after-update`) check that every figure in the pack's prose also appears in a block of the same pack.

| Case | Expected observable result |
|---|---|
| first status, no finished status run before | `changes` renders "No earlier status pack; nothing to compare." with `base=none`; not an empty diff |
| status after an update | `changes` diffs from the positions id of the latest finished status run, so the owner sees every update since then, not only the last |
| a held instrument has an older last close | used; date, age and (past the threshold) `stale` shown in the `stale` block (owner decisions 11, 14) |
| a held instrument never priced at the as-of | excluded from weights; listed under valuation coverage; `stale` row `missing`; every weight-based block carries the exclusion line (ADR-0017) |
| no prices entered at all | every holding unvalued; valuation coverage 0%; the pack still verifies. Prices enter in the prices step of `setup` and, optionally, of `update`, transcribed by the Bookkeeper from the owner (BA/PM rule SA-Q30, context `gf-plan3`; FEAT-002 step 9, FEAT-004) |
| an account's positions older than `stale_positions_days` | `stale` row for that account; a trade batch does not refresh it, only an import (ADR-0018) |
| Compliance `FAIL` | the failed pack stays in `reports/` with its verdict (BA/PM rule, was SA-Q6; ADR-0013); revision loop as step 5 |
| Compliance `FAIL` on the third submission | `run finish` gives `failed` with the reasons; the closing message quotes them |
| status pack stored without owner approval | intended: the status gate is "none" (design 8; BA/PM rule, was SA-Q6) |
| inbox content in M0 | two counts: open unknowns, and unvalued holdings derived on read (BA/PM decision in context `gf-plan3`, replacing the earlier "open unknowns only" rule; refs and rules in FEAT-006 and ADR-0010). Unvalued holdings are never written to `unknowns.yaml` (ADR-0017); stale but valued rows are not counted |
| status on the example book at its README as-of | the drift block shows exactly one breach, `equity-em` on the relative band, and no limit breach; the prose quotes the breach figure from the block (BA/PM decision in context `gf-plan5`; CAP-014, CAP-043 criterion 2, CAP-049 `status-figures-example`). The same breach was not a `FAIL` reason at setup gate 2 (FEAT-002) |
| a role fails to spawn mid-run (spawn mode) | the Desk Lead stops the workflow, names the role, quotes the harness's error, and leaves the run open; it offers a retry in the same run and mode, or `run abandon` and a new run. It never switches to role-load inside the run (the manifest's `dispatch_mode` would be false, NFR-03, ADR-0020). Nothing from the failed spawn reaches the book. Kit prose only (BA/PM decision in context `gf-plan4`; CAP-042 criterion 4; FEAT-008) |
| a blocking `doctor` finding at status time | `run start` is refused, so a stored pack never shows one; only non-blocking findings can appear in the closing message (ADR-0011) |
| Compliance before an owner gate in `setup` and `update`, where nothing has been submitted yet | the verdict names run proposals (`items`), recorded by dry runs with `--run`; the apply needs a `PASS` on its item (ADR-0021). Gates: `setup-1`, `setup-2`, `update` |
| setup to first status pack | in one session (NFR-11) |
