---
id: EPIC-001
kind: epic
title: "Walking skeleton"
milestone: M0
column: Backlog
priority: P1
features: [FEAT-001, FEAT-002, FEAT-003, FEAT-004, FEAT-005, FEAT-006, FEAT-007, FEAT-008]
requirements: [FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, FR-25, NFR-01, NFR-02, NFR-03, NFR-04, NFR-07, NFR-08, NFR-09, NFR-10, NFR-11]
source: 2026-11-27-capbook-ai-desk-design.md section 17 (M0)
created: 2026-11-27 by BA/PM
---
# EPIC-001 M0 Walking skeleton

## Value
Proves the core bet of the design: an agent desk whose every number comes from a deterministic core, on two harnesses, from setup to a verified status pack (goals G1, G4, G8).

## Features
- FEAT-001 Book store, ledger and health check
- FEAT-002 Policy, strategy and setup
- FEAT-003 Positions: versions and imports
- FEAT-004 Prices and portfolio compute
- FEAT-005 Context packs and run manifests
- FEAT-006 Computed blocks and artifact verification
- FEAT-007 M0 desk kit: charter, roles and workflows
- FEAT-008 First adapters and forced role-load mode

## Out of scope
- Solvers, journal, signals, valuation, exploration, learning loop (EPIC-002 to EPIC-006).
- Codex, OpenCode and Pi adapters and the installer (EPIC-007).
- JSON import is required by FR-02 but not named in M0; see FEAT-003 open items.

## Exit criterion
Taken from design section 17, restated as observable outcomes.

- **Given** the synthetic example book and a fresh kit on Claude Code and on Antigravity CLI
- **When** the owner runs `setup` and then `status` on each harness, and once more on Claude Code with forced role-load mode
- **Then** each of the 3 runs ends with a status pack for which `capdesk verify` exits 0, and each run manifest records the dispatch mode used (3 of 3 pass).

## Requirements covered
- Functional: FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, FR-25
- Non-functional: NFR-01, NFR-02, NFR-03, NFR-04, NFR-07, NFR-08, NFR-09, NFR-10, NFR-11

## Dependencies
None. First epic.

## Risks
- Both first harnesses spawn subagents, hiding role-load problems (design section 19); mitigated by FEAT-008.
- The book and ledger format chosen here constrains every later epic; an early ADR from Architect/Design is needed.

## Size and priority
Not sized: an epic is split into tickets and sized there (Workflow 03, Workflow 07). Priority P1 (MVP slice).
