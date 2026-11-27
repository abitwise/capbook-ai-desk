---
id: FEAT-008
kind: feature
epic: EPIC-001
title: "First adapters and forced role-load mode"
requirements: [NFR-02]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.5, 12
created: 2026-11-27 by BA/PM
---
# FEAT-008 First adapters and forced role-load mode

Epic: EPIC-001

## Value
The desk runs on Claude Code and Antigravity CLI, and role-load mode is tested even though both spawn subagents.

## Scope
- Adapters generated from the kit for Claude Code and Antigravity CLI: entry pointer, workflow skills, subagent definitions, capability statement (design section 12.2 items 1, 2, 3, 6).
- Capability-based detection of spawn mode versus role-load mode; mode announced at run start.
- A setting that forces role-load mode on any harness.

## Out of scope
- Headless launch recipes (FEAT-019).
- Ask-rules on gate commands (FEAT-010).
- Codex, OpenCode and Pi adapters (FEAT-033).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the kit sources, **when** the adapters are regenerated, **then** the output is byte-identical to the committed adapters.
- **Given** the forced role-load setting on Claude Code, **when** `setup` and `status` run, **then** the manifest records role-load mode and the status pack passes `verify`.

## Requirements
- Functional: none in design section 14
- Non-functional: NFR-02

## Dependencies
FEAT-007.

## Open items
- Harness facts were read on 2026-11-27 and must be re-verified against current vendor documentation (design section 12).


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). The design wins on conflict; structure follows ADR-0005 and ADR-0007. `SA-Qn` labels refer to the open-questions note in context `gf-analysis`._

Mode selection at run start: role-load mode if the force setting is on, or if the adapter's capability statement says the harness cannot spawn; otherwise spawn mode. The decision reads the capability, never the harness name (design 6.5). The Desk Lead announces the mode and passes `--dispatch spawn|role-load` to `run start`; the manifest records `dispatch_mode`.

Role-load mode: the Desk Lead reads the role file from `.capdesk/kit/` and that role's stored pack, does the role's work, submits the artifact, drops the role, and moves on. The Compliance pack is rebuilt from disk and holds only the artifact. The book outputs match spawn mode; only `dispatch_mode` differs.

| Case | Expected observable result |
|---|---|
| force setting on Claude Code, then `setup` + `status` | manifest `dispatch_mode: role-load`; status pack `verify` exits 0 |
| where the force setting lives, and its invalid values | `UNKNOWN - verify` (no ADR names it; `.capdesk/config.yaml` holds local settings per design 9) |
| what the recorded mode proves | the core cannot observe spawning; `dispatch_mode` is the Desk Lead's declaration (SA-Q21) |
| spawning fails partway through a spawn-mode run | fall back to role-load or stop: `UNKNOWN - verify` |
| adapters regenerated from unchanged kit sources | byte-identical (golden `test/golden/adapters/<harness>.golden.txt`, ADR-0005) |
| adapter target inside this repository, or under any `.grugops/` ancestor | refused, exit `2` `ADAPTER_TARGET_REFUSED` (ADR-0005) |
| owner text in `AGENTS.md` outside the adapter markers | untouched |
