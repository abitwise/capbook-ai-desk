---
id: FEAT-019
kind: feature
epic: EPIC-003
title: "Scheduler wrapper, headless recipes and notifier"
requirements: [FR-11, NFR-06, NFR-08]
source: 2026-11-27-capbook-ai-desk-design.md sections 12.4, 13
created: 2026-11-27 by BA/PM
---
# FEAT-019 Scheduler wrapper, headless recipes and notifier

Epic: EPIC-003

## Value
Monitoring runs unattended on the owner's machine and reaches them where they read, without trusting a headless agent's exit code.

## Scope
- Wrapper script and one example schedule per OS (cron, launchd, systemd timer): stage 1 daily, stage 2 only on exit `10`, weekly `brief`.
- Headless launch recipes for Claude Code and Antigravity CLI under the `monitor` profile with the tightest permissions.
- Post-run check through the core; fallback plain computed digest.
- Notifier: a user-configured command fed the digest on standard input; default is a file in `reports/`; one or two example scripts.
- Weekly cap on unattended agent runs.

## Out of scope
- Headless recipes for Codex, OpenCode and Pi (FEAT-033).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a headless run that ends without a verified artifact, **when** the wrapper checks through the core, **then** it sends the stage-1 plain digest and reports the failure.
- **Given** the weekly cap reached, **when** stage 1 exits `10` again, **then** no further agent run is launched and the plain digest is sent.

## Requirements
- Functional: FR-11
- Non-functional: NFR-06, NFR-08

## Dependencies
FEAT-016, FEAT-018.

## Open items
- Default weekly cap value: `UNKNOWN - verify`.
