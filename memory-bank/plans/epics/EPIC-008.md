---
id: EPIC-008
kind: epic
title: "Public release"
milestone: M7
column: Backlog
priority: P2
features: [FEAT-036, FEAT-037, FEAT-038, FEAT-039]
requirements: [FR-01, NFR-08, NFR-09, NFR-11]
source: 2026-11-27-capbook-ai-desk-design.md section 17 (M7)
created: 2026-11-27 by BA/PM
---
# EPIC-008 M7 Public release

## Value
A stranger can install the kit and reach a first status pack from the README alone, under a clear licence and disclaimer.

## Features
- FEAT-036 Documentation and example-book walkthrough
- FEAT-037 Remaining strategy presets
- FEAT-038 Licence, contributor agreement, security policy and disclaimer
- FEAT-039 Continuous integration

## Out of scope
- A hosted service (non-goal, design section 3).

## Exit criterion
Taken from design section 17, restated as observable outcomes.

- **Given** a new user who has not seen the project, and only the published README
- **When** they install the kit and follow the README
- **Then** they reach a first status pack that passes `verify` without asking for help.

## Requirements covered
- Functional: FR-01
- Non-functional: NFR-08, NFR-09, NFR-11

## Dependencies
EPIC-001 to EPIC-007.

## Risks
- Users read output as advice (design section 19).
- Licence text and contributor agreement need qualified review before release (design section 16): human-owned.

## Size and priority
Not sized: an epic is split into tickets and sized there (Workflow 03, Workflow 07). Priority P2 (first release, after the MVP).
