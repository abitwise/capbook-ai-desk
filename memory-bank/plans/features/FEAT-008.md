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
  - (cap-039-ba2, ADR-0031 decision 1) In M0 the capability statement writes two of the four item-6 capabilities: `Can spawn subagents` and `Can run headless`. Those are the two with a value verified on the harness. It sits as plain text in the `AGENTS.md` adapter section.
- Capability-based detection of spawn mode versus role-load mode; mode announced at run start.
- A setting that forces role-load mode on any harness.

## Out of scope
- Headless launch recipes (FEAT-019).
- Ask-rules on gate commands (FEAT-010). (cap-039-ba) This means the gate commands that come after M0: decisions, lessons and profile entries. Ask-rules on the M0 gated commands (ADR-0012) are in M0, in CAP-039 criterion 3, per ADR-0005 rule 5 and CAP-097 Security R-S1 (a).
- Codex, OpenCode and Pi adapters (FEAT-033).
- (cap-039-ba2, ADR-0031 decisions 1 and 2) The capability lines `Can limit tools per role` and `Has a web tool`, per-role tool limits, and model tiers in subagent files. No M0 role reads them, and none is verified on Claude Code. A later ticket adds each one after a harness check.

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
- Harness facts were read on 2026-11-27 and must be re-verified against current vendor documentation (design section 12). (gf-plan77, gf-arch74) Claude Code: verified 2026-11-30 on Claude Code 2.1.332, Linux (CAP-002 note 3ad8e6d6; ADR-0005 amended), with no layout change. Antigravity CLI: pending; not installed, so none of its checks ran, and every Antigravity fact stays `UNKNOWN - verify`. (gf-plan78) CAP-110 (Harness spike on Antigravity CLI) verifies them, replacing CAP-002's Antigravity half (owner decision 31db8be3).


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0005, ADR-0007, ADR-0011, ADR-0012, ADR-0013, ADR-0016, ADR-0019, ADR-0020 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. Install-order paragraph updated 2026-11-27 (context `gf-analysis3`) to the order ADR-0005 rule 7 confirms._ Lines updated 2026-11-27 (context `gf-analysis6`): the M0 spawn-failure rule (BA/PM decision in context `gf-plan4`), the config check on a hand-edited `dispatch` and on `adapter generate` (ADR-0026, ADR-0020 gf-arch10; SA-Q44 resolved), `FLAG_MISSING` for an absent `--harness` (ADR-0007 gf-arch10), and new question SA-Q47 on the adapter target refusal._ Lines updated 2026-11-28 (context `gf-analysis7`): the adapter target refusal in the shared refusal order, with the narrowed marker and the ADR-0005 outcome table (ADR-0005 rule 2 and rule 7, ADR-0026 and ADR-0007 as amended in gf-arch13; SA-Q47 resolved); `RUN_OPEN` before `DISPATCH_REQUIRED` (ADR-0026 gf-arch13, "One failing check stops the command")._

Install order, confirmed (ADR-0005 rule 7, context `gf-arch4`): `capdesk init` in an empty directory (with `--dispatch role-load` for the forced run, ADR-0020) → `capdesk adapter generate --harness <h>` in that book → the owner opens the harness there and starts `setup`. The first two run in a terminal before any harness session; both are exempt from the pending-edit check (ADR-0011), but `adapter generate` still refuses on a broken ledger chain, `CHAIN_BROKEN` (owner decision D-041-1, note 923afe36). `adapter generate` writes only install files. `adapter generate` refuses a directory that `init` has not made a book with `NOT_A_BOOK`, and a book with no valid config with `CONFIG_INVALID` (ADR-0005 rule 2 and rule 7, gf-arch13), and the `capdesk-setup` skill exists only after it, so `init` is never a step inside `setup`; setup's first core call is `run start --workflow setup`. For acceptance runs the script copies the example inputs into `.capdesk/scratch/inputs/` only after both commands, because `init` refuses a non-empty directory (CAP-007, ADR-0005 rule 4). Prices enter only through `prices set`, never as files copied into `prices/`. A holding with no price is a derived coverage gap recomputed on every read and is never written to `unknowns.yaml` (ADR-0017 decision 5, confirmed in context `gf-arch4`). Whether NFR-11's timed run counts the two terminal commands is for uat-planner.

Force setting (ADR-0020): `.capdesk/config.yaml` key `dispatch`, `auto` (default) or `role-load`. Set at creation with `capdesk init --dispatch auto|role-load`; changed later only by editing the file and running `ledger adopt .capdesk/config.yaml` with the owner's approval. `spawn` cannot be forced. No `config set` command in M0.

Mode selection at run start: the Desk Lead reads the adapter's capability statement (never the harness name, design 6.5) and passes the mode it allows as `--dispatch spawn|role-load`. The core resolves it: with `dispatch: auto` the passed mode is recorded (omitted: `DISPATCH_REQUIRED`); with `dispatch: role-load` the run is role-load whatever was passed (warning `DISPATCH_FORCED` if `spawn` was passed). The manifest records `dispatch_mode` and `dispatch_forced`. The Desk Lead announces `data.dispatch_mode` from the result and keeps that mode for the whole run. The recorded mode is the Desk Lead's declaration; the core cannot observe spawning (accepted, BA/PM rule, was SA-Q21). The same limit holds for approval records (ADR-0012).

Role-load mode: the Desk Lead reads the role file from `.capdesk/kit/` and that role's stored pack, does the role's work, submits the artifact, drops the role, and moves on. The Compliance pack is rebuilt from disk and holds only the subject. The book outputs match spawn mode; only `dispatch_mode` and `dispatch_forced` differ. The core enforces the revision bound (`REVISION_LIMIT`, ADR-0013, ADR-0021), the approval requirement (`APPROVAL_REQUIRED`, ADR-0012) and the pre-gate verdict (`VERDICT_REQUIRED`, ADR-0021) in both modes, so a weaker model in role-load mode cannot loop, skip Compliance, or skip a gate's record.

| Case | Expected observable result |
|---|---|
| book made with `init --dispatch role-load` on Claude Code, then `setup` + `status` | both manifests record `dispatch_mode: role-load` and `dispatch_forced: true`; status pack `verify` exits 0 |
| `init --dispatch spawn`, or any value but `auto`/`role-load` | exit `2` `DISPATCH_SETTING_INVALID`, nothing written |
| `dispatch` hand-edited in config | `run start` refused `OUT_OF_BAND_PENDING` (`FILE_MODIFIED`) until adopted or reverted, whether the value is valid or not; adopt refuses an invalid value `DISPATCH_SETTING_INVALID`, book unchanged, and while the invalid value is on disk every other adopt and every read is refused too. The Desk Lead runs `doctor` first to see whether the edit is valid; the owner reverts or corrects it, then adopts (ADR-0020 rule 3, ADR-0026 gf-arch10; CAP-024 criterion 9, CAP-042) |
| `run start` with no `--dispatch` under `dispatch: auto`, no run open | exit `2` `DISPATCH_REQUIRED` |
| the same, while a run is open | exit `2` `RUN_OPEN` only; `DISPATCH_REQUIRED` comes once the run is finished or abandoned (run state is step 3 group 2, the flags the config makes required group 4; ADR-0026 gf-arch13; CAP-025 criterion 8) |
| spawning fails partway through a spawn-mode run | stop and ask, no automatic fallback, no mid-run switch (BA/PM decision in context `gf-plan4`; CAP-042 criterion 4). The Desk Lead stops the workflow, names the role, quotes the harness's error and leaves the run `open`; it offers a retry in the same run and mode, or `run abandon` and a new run. It never switches to role-load inside the run, because `dispatch_mode` would then be false (NFR-03, ADR-0020). Nothing from the failed spawn reaches the book, since every stored record goes through the core. If spawning keeps failing, the owner forces role-load for later runs by the config edit plus `ledger adopt`. In the CAP-043 acceptance run a restart forced by a spawn failure counts as an attempt (NFR-02, at most 3). Automatic fallback stays out of M0 |
| adapters regenerated from unchanged kit sources | byte-identical (golden `test/golden/adapters/<harness>.golden.txt`, ADR-0005) |
| `adapter generate` target: where its refusals sit | the shared write order, no exemption (ADR-0026 gf-arch13): usage checks, `NOT_A_BOOK`, the profile check and the lock, no step 2a scan except that a broken chain refuses with `CHAIN_BROKEN` (D-041-1, note 923afe36), the config check, then the target check as the first command check of step 3, under the lock and before anything is written. Each refusal below is exit `2` with nothing written; the full table is in ADR-0005 Consequences (gf-arch13) and is not repeated here (SA-Q47 resolved) |
| target is this repository's root, or any non-book directory in it | `NOT_A_BOOK`, naming the directory; the target check never runs, so no ancestor warnings (ADR-0005 rule 2; CAP-041 criterion 1a) |
| target is any other non-book directory, or a missing one | `NOT_A_BOOK` |
| target is a book whose `.capdesk/config.yaml` is missing (or invalid) | `CONFIG_INVALID`, `file: .capdesk/config.yaml`, no `field` for a missing or unparseable file (the field's code for a bad value); not `OUT_OF_BAND_PENDING` first, because `adapter generate` skips step 2a; the target check does not run (ADR-0005 rule 2; CAP-041 criterion 7) |
| target is a book with a valid config, and the target or any ancestor up to the filesystem root holds BOTH a `.grugops/` directory and `.git` (a directory, or a file as in a git worktree) | `ADAPTER_TARGET_REFUSED`, `file` naming that directory, plus an `AGENTS.md`/`CLAUDE.md` warning in `warnings[]` for each ancestor holding one (ADR-0005 rule 2 gf-arch13; CAP-041 criterion 1b). A book made inside this repository or one of its worktrees gets this |
| the same book with an invalid config | `CONFIG_INVALID` (or the field's code) only; no `ADAPTER_TARGET_REFUSED` and no ancestor warning (ADR-0005; CAP-041 criterion 7) |
| a book with a valid config under a directory holding `.grugops/` but no `.git` (for example the home directory holding the grugops kit's `~/.grugops/`) | not refused by rule 2; the adapter is generated, exit `0`; ancestor `AGENTS.md`/`CLAUDE.md` warnings still reported (ADR-0005 rule 2; CAP-041 criterion 6) |
| a book under a home directory that is itself a git repository and holds the kit's `.grugops/` | `ADAPTER_TARGET_REFUSED` naming the home directory; accepted by the Architect: the refusal is loud and the owner moves the book (ADR-0005 Consequences) |
| ancestor `AGENTS.md`/`CLAUDE.md` warnings | reported whenever the target walk runs: with a success and with `ADAPTER_TARGET_REFUSED`; never after an earlier refusal (`NOT_A_BOOK`, the config check, a usage error), because the walk did not run (ADR-0005 rule 2) |
| `adapter generate` without `--harness` | exit `2` `FLAG_MISSING`, `field: harness`; another value is `FLAG_VALUE_INVALID` (ADR-0007 gf-arch10, CAP-041) |
| `adapter generate` on a book whose config holds an unknown key | exit `2` `CONFIG_INVALID` naming the field; no install file and no `.capdesk/install.json` written. It skips the step 2a scan, apart from the `CHAIN_BROKEN` refusal that comes first (D-041-1), and runs the config check at the head of step 3 (ADR-0026 gf-arch10; CAP-041 criterion 5) |
| an installed kit or adapter file edited in the book | `doctor` reports `INSTALL_DRIFT`; non-blocking, writes proceed (ADR-0011) |
| owner text in `AGENTS.md` outside the adapter markers | untouched |
| agent-evaluation run (ADR-0019) | `prepare` builds the book in a temp directory outside the repository through core commands only, then generates the adapter there; the maintainer drives the harness; unattended driving is not required in M0. (gf-plan77, gf-arch74) Answered for Claude Code only: on 2.1.332 `claude -p --output-format stream-json --allowedTools <list>` drives it non-interactively, and a narrow allowlist denies a compound command (CAP-002 note 3ad8e6d6). Antigravity stays `UNKNOWN - verify` |
| platform | Linux and macOS; Windows through WSL 2 as Linux; native Windows later (owner decision 3, ADR-0016, FEAT-040) |
