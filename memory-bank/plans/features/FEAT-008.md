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
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0005, ADR-0007, ADR-0011, ADR-0012, ADR-0013, ADR-0016, ADR-0019, ADR-0020 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. Install-order paragraph updated 2026-11-27 (context `gf-analysis3`) to the order ADR-0005 rule 7 confirms._

Install order, confirmed (ADR-0005 rule 7, context `gf-arch4`): `capdesk init` in an empty directory (with `--dispatch role-load` for the forced run, ADR-0020) → `capdesk adapter generate --harness <h>` in that book → the owner opens the harness there and starts `setup`. The first two run in a terminal before any harness session; both are exempt from the pending-edit check (ADR-0011), and `adapter generate` writes only install files. `adapter generate` refuses a directory without `.capdesk/config.yaml` (ADR-0005 rule 2), and the `capdesk-setup` skill exists only after it, so `init` is never a step inside `setup`; setup's first core call is `run start --workflow setup`. For acceptance runs the script copies the example inputs into `.capdesk/scratch/inputs/` only after both commands, because `init` refuses a non-empty directory (CAP-007, ADR-0005 rule 4). Prices enter only through `prices set`, never as files copied into `prices/`. A holding with no price is a derived coverage gap recomputed on every read and is never written to `unknowns.yaml` (ADR-0017 decision 5, confirmed in context `gf-arch4`). Whether NFR-11's timed run counts the two terminal commands is for uat-planner.

Force setting (ADR-0020): `.capdesk/config.yaml` key `dispatch`, `auto` (default) or `role-load`. Set at creation with `capdesk init --dispatch auto|role-load`; changed later only by editing the file and running `ledger adopt .capdesk/config.yaml` with the owner's approval. `spawn` cannot be forced. No `config set` command in M0.

Mode selection at run start: the Desk Lead reads the adapter's capability statement (never the harness name, design 6.5) and passes the mode it allows as `--dispatch spawn|role-load`. The core resolves it: with `dispatch: auto` the passed mode is recorded (omitted: `DISPATCH_REQUIRED`); with `dispatch: role-load` the run is role-load whatever was passed (warning `DISPATCH_FORCED` if `spawn` was passed). The manifest records `dispatch_mode` and `dispatch_forced`. The Desk Lead announces `data.dispatch_mode` from the result and keeps that mode for the whole run. The recorded mode is the Desk Lead's declaration; the core cannot observe spawning (accepted, BA/PM rule, was SA-Q21). The same limit holds for approval records (ADR-0012).

Role-load mode: the Desk Lead reads the role file from `.capdesk/kit/` and that role's stored pack, does the role's work, submits the artifact, drops the role, and moves on. The Compliance pack is rebuilt from disk and holds only the subject. The book outputs match spawn mode; only `dispatch_mode` and `dispatch_forced` differ. The core enforces the revision bound (`REVISION_LIMIT`, ADR-0013, ADR-0021), the approval requirement (`APPROVAL_REQUIRED`, ADR-0012) and the pre-gate verdict (`VERDICT_REQUIRED`, ADR-0021) in both modes, so a weaker model in role-load mode cannot loop, skip Compliance, or skip a gate's record.

| Case | Expected observable result |
|---|---|
| book made with `init --dispatch role-load` on Claude Code, then `setup` + `status` | both manifests record `dispatch_mode: role-load` and `dispatch_forced: true`; status pack `verify` exits 0 |
| `init --dispatch spawn`, or any value but `auto`/`role-load` | exit `2` `DISPATCH_SETTING_INVALID`, nothing written |
| `dispatch` hand-edited in config | `run start` refused `OUT_OF_BAND_PENDING` until adopted; adopt refuses an invalid value `DISPATCH_SETTING_INVALID`, book unchanged |
| `run start` with no `--dispatch` under `dispatch: auto` | exit `2` `DISPATCH_REQUIRED` |
| spawning fails partway through a spawn-mode run | out of M0 scope (CAP-042 defers the fallback). In M0 the run stays `open` and the next `run start` gets `RUN_OPEN`; behaviour inside the failing run is `UNKNOWN - verify` (BA/PM) |
| adapters regenerated from unchanged kit sources | byte-identical (golden `test/golden/adapters/<harness>.golden.txt`, ADR-0005) |
| adapter target inside this repository, under any `.grugops/` ancestor, or without `.capdesk/config.yaml` | refused, exit `2` `ADAPTER_TARGET_REFUSED` (ADR-0005) |
| an installed kit or adapter file edited in the book | `doctor` reports `INSTALL_DRIFT`; non-blocking, writes proceed (ADR-0011) |
| owner text in `AGENTS.md` outside the adapter markers | untouched |
| agent-evaluation run (ADR-0019) | `prepare` builds the book in a temp directory outside the repository through core commands only, then generates the adapter there; the maintainer drives the harness; unattended driving is `UNKNOWN - verify` until CAP-002 |
| platform | Linux and macOS; Windows through WSL 2 as Linux; native Windows later (owner decision 3, ADR-0016, FEAT-040) |
