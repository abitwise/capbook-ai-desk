---
id: EPIC-003
kind: epic
title: "Monitoring"
milestone: M2
column: Backlog
priority: P2
features: [FEAT-015, FEAT-016, FEAT-017, FEAT-018, FEAT-019]
requirements: [FR-10, FR-11, FR-12, FR-13, FR-14, NFR-04, NFR-05, NFR-06, NFR-08]
source: 2026-11-27-capbook-ai-desk-design.md section 17 (M2)
created: 2026-11-27 by BA/PM
---
# EPIC-003 M2 Monitoring

## Value
Unattended daily monitoring that costs no tokens, stays silent when nothing changed and is specific when something did (goals G3, G4; anti-goal: noise).

## Features
- FEAT-015 Signal rules, queue and rules scan
- FEAT-016 Capability profiles
- FEAT-017 End-of-day price provider
- FEAT-018 Risk Sentinel and monitor triage
- FEAT-019 Scheduler wrapper, headless recipes and notifier

## Out of scope
- `ZONE` and `THESIS` rules (EPIC-004).
- Signal-quality review and threshold tuning (EPIC-006).
- Headless recipes for Codex, OpenCode and Pi (EPIC-007).

## Exit criterion
Taken from design section 17, restated as observable outcomes.

- **Given** the example book and a scripted sequence of 7 simulated days of prices with known expected signals
- **When** `capdesk signals scan` runs once per simulated day, followed by the `monitor` stage only when the scan exits `10`
- **Then** the notifier receives exactly the expected notifications (0 missing, 0 extra), and on days with no new, escalated or expired-deferral signal it receives none.

## Requirements covered
- Functional: FR-10, FR-11, FR-12, FR-13, FR-14
- Non-functional: NFR-04, NFR-05, NFR-06, NFR-08

## Dependencies
EPIC-001; EPIC-002 for `RECONCILE` and `CASH_EXCESS` inputs (decisions, cash labels).

## Risks
- Monitor noise makes the owner stop reading (design section 19).
- Default price provider not chosen: `UNKNOWN - verify` (design section 18, left to the builder).
- Headless agent runs may exit 0 without doing the work (design section 12.4).

## Size and priority
Not sized: an epic is split into tickets and sized there (Workflow 03, Workflow 07). Priority P2 (first release, after the MVP).
