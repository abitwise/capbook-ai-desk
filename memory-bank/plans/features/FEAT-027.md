---
id: FEAT-027
kind: feature
epic: EPIC-005
title: "Scout role and explore workflow"
requirements: [FR-21, FR-22]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.3 Scout, 8.4
created: 2026-11-27 by BA/PM
---
# FEAT-027 Scout role and explore workflow

Epic: EPIC-005

## Value
When money needs a use, it meets a prepared, small, sourced shortlist.

## Scope
- Scout role.
- `explore` light scan (steps 1-3, may run unattended) and deep scan (all 7 steps), with the Research Analyst's first look.
- Exploration report: focus areas, long list, ranked shortlist, what to verify next, risks, data gaps.
- `shortlist_max` and `promote_max_per_run` caps.
- Owner promotes, parks or passes; Scout proposes a pass reason.
- Without web or dataset, owner leads only, stated.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a deep scan, **when** it completes, **then** the shortlist has at most `shortlist_max` names and every figure has a source and date.
- **Given** a light scan under the `monitor` profile, **when** it completes, **then** only leads and a draft were written.

## Requirements
- Functional: FR-21, FR-22
- Non-functional: none

## Dependencies
FEAT-021, FEAT-025, FEAT-026.

## Open items
- None known.
