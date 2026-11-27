---
id: FEAT-012
kind: feature
epic: EPIC-002
title: "Owner-stated holding dossiers"
requirements: [FR-14]
source: 2026-11-27-capbook-ai-desk-design.md sections 7.2
created: 2026-11-27 by BA/PM
---
# FEAT-012 Owner-stated holding dossiers

Epic: EPIC-002

## Value
Each holding carries its thesis in the owner's words, so later signals arrive with reasons attached.

## Scope
- One dossier per holding: current view (what it is, sleeve, thesis, what must stay true, pre-committed rules, next review date).
- At setup the Desk Lead asks one question per holding, "why do you own this?", and the answer becomes the thesis.
- The lighter fund dossier.
- `capdesk dossier`.

## Out of scope
- Dated event log and research updates (FEAT-021).
- The `NO_THESIS` signal (FEAT-015).
- Valuation lines (FEAT-020).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the example book after `setup`, **when** the dossiers are listed, **then** every holding has exactly 1 dossier.
- **Given** a holding for which the owner gave no answer, **when** its dossier is read, **then** the thesis is recorded as absent, not filled in by an agent.
- **Given** owner-written thesis text, **when** an agent submits a dossier update, **then** the owner's text is byte-identical afterwards.

## Requirements
- Functional: FR-14
- Non-functional: none

## Dependencies
FEAT-002, FEAT-007.

## Open items
- None known.
