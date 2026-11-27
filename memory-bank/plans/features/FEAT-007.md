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
_Added 2026-11-27 by System Analyst (context `gf-analysis`). The design wins on conflict. `SA-Qn` labels refer to the open-questions note in context `gf-analysis`. `setup` steps are in FEAT-002; `update` steps are in FEAT-003._

Routing (FR-25). The Desk Lead maps a plain request to `setup`, `update` or `status` (skills `capdesk-setup`, `capdesk-update`, `capdesk-status`, ADR-0005).
- No book yet: `setup`.
- A request that could mean two workflows with different consequences: ask back.
- A workflow M0 does not have (for example "deploy my 1000"): say it is not available. Proposed: do not improvise, because that would produce numbers outside the core; `UNKNOWN - verify` (BA/PM).
- `status` before `setup` has finished: proposed route to `setup`; `UNKNOWN - verify`.

`status` flow (Portfolio Analyst → Compliance; no owner gate):
1. Route; announce dispatch mode; `run start --workflow status` with one as-of for the run.
2. `context portfolio-analyst --workflow status --run <id>`.
3. The Portfolio Analyst renders blocks, drafts in `.capdesk/scratch/` with the blocks unchanged, and runs `artifact submit --kind status-pack`. It returns the path and a one-line status.
4. `context compliance-checker --workflow status --subject <path> --run <id>`. The Checker submits a `compliance-verdict` (`PASS`/`FAIL` with reasons); the verdict lands in the manifest.
5. `run finish`. The closing message says what was done, what needs a decision (open unknowns, pending `doctor` findings) and what happens next.

Observable result: a status pack with the design 8.1 contents (changes, weights against targets, breaches, cash buckets, concentration with coverage, inbox, stale data); `verify` exits 0; the manifest holds both pack ids and the verdict.

| Case | Expected observable result |
|---|---|
| first status, no earlier version or report | the changes section says there is no earlier state; it does not show an empty diff |
| missing price at as-of | gap shown, nothing guessed; SA-Q7 |
| Compliance `FAIL` | the status pack is already stored in `reports/`. What the owner sees, and the revision loop and its bound: SA-Q18 |
| inbox content in M0 (the inbox is FEAT-011, M1) | SA-Q15 |
| changes, inbox and stale-data figures have no block kind | SA-Q28 |
| status pack stored in `reports/` without owner approval vs invariant 5 | SA-Q6 |
