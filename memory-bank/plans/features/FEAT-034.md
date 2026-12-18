---
id: FEAT-034
kind: feature
epic: EPIC-007
title: "Installer and uninstaller"
requirements: [FR-24]
source: 2026-11-27-capbook-ai-desk-design.md sections 12.4, 18
created: 2026-11-27 by BA/PM
---
# FEAT-034 Installer and uninstaller

Epic: EPIC-007

## Value
The owner can install, update and remove the kit on any supported harness without losing their own files.

## Scope
- Install, update and uninstall per harness.
- (settled-ba, 2026-12-18; Architect ruling 650d0a12, item 1) When update or uninstall removes the files listed in `.capdesk/install.json`, `AGENTS.md` and `CLAUDE.md` follow the marker-file table in CAP-040's scope: only the adapter section is taken out, and the file is deleted only when nothing else is in it. CAP-040 builds the rule; this feature reuses it.
  - Known limit: if the owner's file had no final line break, the first install added one, and it stays. In that case the file is not byte-identical after an uninstall, as the acceptance outline below asks. BA/PM settles the wording when this feature is cut into tickets.
- Kit version recorded so a book is pinned to the kit version it last ran with.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a book with user-edited files, **when** the kit is installed, updated and uninstalled, **then** every user file is byte-identical afterwards.

## Requirements
- Functional: FR-24
- Non-functional: none

## Dependencies
FEAT-033.

## Open items
- Packaging and distribution per harness: Architect/Design (design section 18).
