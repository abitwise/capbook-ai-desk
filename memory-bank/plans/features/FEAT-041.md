---
id: FEAT-041
kind: feature
epic: EPIC-002
title: "Setup interview path"
requirements: [FR-01, NFR-11]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.3 Strategist, 8, 9.1 (FR-01 "from a preset or an interview"); owner decision 15 of 2026-11-27 (context `owner-decisions`)
created: 2026-11-27 by BA/PM (context `gf-plan2`)
---
# FEAT-041 Setup interview path

Epic: EPIC-002

## Value
An owner whose strategy fits no preset can still set up a book. FR-01 asks for a book created "from a preset or an interview". M0 ships the preset path only (FEAT-002, CAP-037). Owner decision 15 puts the interview path in M1.

## Scope
- In the `setup` workflow, the owner can decline the preset. The Strategist then interviews the owner and drafts strategy, policy, digest, profile and instrument entries in `.capdesk/scratch/`.
- After the drafts exist, the interview path uses the same steps as the preset path (CAP-037): `policy validate <draft> --instruments <draft>`, Compliance before every owner gate (owner decision 10), owner gate 1 item by item, the approved writes (ADR-0009 order, ADR-0012 approvals), then the first import and owner gate 2.
- Every policy field cites the strategy sentence it comes from, and that sentence is one the owner stated in the interview (Strategist bar, design section 6.3).

## Out of scope
- The remaining presets (FEAT-037).
- The Challenger question at setup (FEAT-024).
- Changing an existing policy through an interview. That is a policy change in the decision journal (FEAT-010).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** an owner who declines the preset, **when** the Strategist interviews them and they confirm every item at owner gate 1, **then** `capdesk policy validate` exits 0, and every policy field cites a strategy sentence that appears in the owner's interview answers.
- **Given** an interview draft, **when** owner gate 1 or owner gate 2 is reached, **then** a Compliance verdict for that draft is recorded in the run before the gate is shown (owner decision 10).
- **Given** the owner rejects a drafted item, **when** setup continues, **then** nothing is written to the book until a revised draft is confirmed (same rule as CAP-037 criterion 2).
- **Given** the interview path completes, **when** the run finishes, **then** the book holds the same kinds of record as after preset setup: 1 approval per confirmed item (policy, instruments, strategy, digest, profile, positions), and `capdesk doctor` exits 0.
- **Given** the example book inputs and an owner following the interview path, **when** setup and the first status pack run, **then** both finish in 1 harness session, timed and recorded (NFR-11).

## Requirements
- Functional: FR-01
- Non-functional: NFR-11

## Tickets
- CAP-044 Setup interview path

## Dependencies
- FEAT-002 (the M0 `setup` workflow, CAP-037), which this path reuses after the drafts exist.
- EPIC-001 exit (M0).

## Open items
- How many interview questions are acceptable, and whether the interview may be paused and resumed across sessions: `UNKNOWN - verify` with the owner when EPIC-002 is cut into tickets. NFR-11 asks for setup to finish in one session.
