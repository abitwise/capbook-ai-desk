---
id: FEAT-035
kind: feature
epic: EPIC-007
title: "Conformance suite and agent evaluations"
requirements: [NFR-02]
source: 2026-11-27-capbook-ai-desk-design.md sections 15
created: 2026-11-27 by BA/PM
---
# FEAT-035 Conformance suite and agent evaluations

Epic: EPIC-007

## Value
A published, repeatable proof that the desk behaves the same on each harness, and that agents follow the charter.

## Scope
- Conformance scenarios, interactive and unattended, judged on the state of the book; up to 3 attempts, count recorded; maintainer-run with owner-funded credentials.
- Published result table, with "interactive only" where unattended fails.
- Rubric-scored agent evaluations per design section 15 (quote blocks unchanged, use the pack, surface unknowns, stop at gates, cite sources, ignore planted instructions).

## Out of scope
- Running conformance in public CI.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a release candidate, **when** the suite runs on all five harnesses, **then** the table lists pass or fail per scenario and harness with attempt counts and the model used for OpenCode and Pi.

## Requirements
- Functional: none in design section 14
- Non-functional: NFR-02

## Dependencies
FEAT-033, FEAT-034.

## Open items
- Scenario and evaluation format, and the OpenCode/Pi reference model: `UNKNOWN - verify`.
- Design section 17 places no milestone on agent evaluations; whether early cases start with EPIC-001: `UNKNOWN - verify`.
