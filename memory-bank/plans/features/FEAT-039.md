---
id: FEAT-039
kind: feature
epic: EPIC-008
title: "Continuous integration"
requirements: []
source: 2026-11-27-capbook-ai-desk-design.md sections 15, 17
created: 2026-11-27 by BA/PM
---
# FEAT-039 Continuous integration

Epic: EPIC-008

## Value
Every change runs the core's tests in public, without vendor credentials.

## Scope
- CI running core unit, golden-file, property and profile tests.

## Out of scope
- Harness conformance (maintainer-run, FEAT-035).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a pull request, **when** CI runs, **then** it reports pass or fail for each test group named in design section 15 except harness conformance.

## Requirements
- Functional: none in design section 14
- Non-functional: none

## Dependencies
FEAT-001.

## Open items
- None known.
