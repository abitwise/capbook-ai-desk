---
id: FEAT-033
kind: feature
epic: EPIC-007
title: "Codex, OpenCode and Pi adapters"
requirements: [NFR-02]
source: 2026-11-27-capbook-ai-desk-design.md sections 12
created: 2026-11-27 by BA/PM
---
# FEAT-033 Codex, OpenCode and Pi adapters

Epic: EPIC-007

## Value
The kit reaches the remaining three harnesses through thin generated adapters.

## Scope
- Generated adapters for Codex CLI, OpenCode (V2) and Pi, with headless recipes and the known traps in design section 12.3.
- Pi supported through role-load mode.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the kit sources, **when** the adapters are regenerated, **then** the output is byte-identical to the committed adapters.

## Requirements
- Functional: none in design section 14
- Non-functional: NFR-02

## Dependencies
FEAT-008, FEAT-019.

## Open items
- Harness facts must be re-verified against current vendor documentation.
