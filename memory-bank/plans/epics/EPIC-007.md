---
id: EPIC-007
kind: epic
title: "Portability"
milestone: M6
column: Backlog
priority: P2
features: [FEAT-033, FEAT-034, FEAT-035, FEAT-040]
requirements: [FR-24, NFR-02]
source: 2026-11-27-capbook-ai-desk-design.md section 17 (M6)
created: 2026-11-27 by BA/PM
---
# EPIC-007 M6 Portability

## Value
The same kit runs on all five harnesses with identical agents, workflows and results; only a thin generated adapter differs (goal G8).

## Features
- FEAT-033 Codex, OpenCode and Pi adapters
- FEAT-034 Installer and uninstaller
- FEAT-035 Conformance suite and agent evaluations
- FEAT-040 Native Windows support (P3, added 2026-11-27 by BA/PM for owner decision 3). Not part of this epic's exit criterion and not in the first release: it starts after EPIC-008 ships, at parity with the coding-agent CLIs' own Windows support (ADR-0016, NFR-13).
- A book under a WSL 2 `/mnt/c` path or another Windows-mounted drive (not supported in the first release; owner-accepted gap 2026-12-09, risk owner Olger Oeselg, decision a8403e92; NFR-13).

## Out of scope
- Public CI runs of conformance (needs vendor credentials; maintainer-run, design section 15).
- Native Windows in the first release. The first release supports Linux, macOS and Windows through WSL 2 (owner decision 3, ADR-0016); FEAT-040 follows it.

## Exit criterion
Taken from design section 17, restated as observable outcomes.

- **Given** the conformance scenario set and the five harnesses (Claude Code, Codex CLI, Antigravity CLI, OpenCode, Pi)
- **When** the suite runs interactively and unattended on each harness, with up to 3 attempts per scenario
- **Then** every scenario passes on every harness on the state of the book, the attempt count is recorded, and the result table is published (a harness that cannot run unattended is listed as interactive only).

## Requirements covered
- Functional: FR-24
- Non-functional: NFR-02

## Dependencies
EPIC-001 to EPIC-006 (the scenarios exercise their workflows).

## Risks
- Harness conventions change and adapters rot (design section 19).
- Pi has no subagents and no web tool; it runs in role-load mode only.
- Reference model for OpenCode and Pi conformance not chosen: `UNKNOWN - verify`.

## Size and priority
Not sized: an epic is split into tickets and sized there (Workflow 03, Workflow 07). Priority P2 (first release, after the MVP).
