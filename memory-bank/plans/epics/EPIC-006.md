---
id: EPIC-006
kind: epic
title: "Learning loop"
milestone: M5
column: Backlog
priority: P2
features: [FEAT-029, FEAT-030, FEAT-031, FEAT-032]
requirements: [FR-06, FR-18, FR-19, NFR-07]
source: 2026-11-27-capbook-ai-desk-design.md section 17 (M5)
created: 2026-11-27 by BA/PM
---
# EPIC-006 M5 Learning loop

## Value
The desk gets better with time: outcome reviews, owner-confirmed lessons that reach the agents, and roll-ups that keep a multi-year book loadable (goals G5; anti-goals on starting from scratch and unbounded growth).

## Features
- FEAT-029 Decision outcome reviews
- FEAT-030 Lessons, threshold and profile proposals
- FEAT-031 Periodic reviews, roll-ups and the learn workflow
- FEAT-032 Simulated-time evaluation

## Out of scope
- Agents rewriting their own rules: every lesson and threshold change is owner-gated (invariant 8).

## Exit criterion
Taken from design section 17, restated as observable outcomes.

- **Given** the example book and a scripted simulated year (12 monthly cycles, a price shock, a drift breach, a reconciliation mismatch)
- **When** the year plays out and the owner confirms one proposed lesson tagged for allocation
- **Then** the book holds every record listed in design section 7.4 up to Year 1, the confirmed lesson appears in the Allocator's next context pack, and every context pack is within its budget.

## Requirements covered
- Functional: FR-06, FR-18, FR-19
- Non-functional: NFR-07

## Dependencies
EPIC-002 to EPIC-005 (all record types the loop reviews).

## Risks
- Memory goes wrong and the error compounds (design section 19).
- Per-role pack budgets are not set: `UNKNOWN - verify` (design section 18, left to the builder).

## Size and priority
Not sized: an epic is split into tickets and sized there (Workflow 03, Workflow 07). Priority P2 (first release, after the MVP).
