# ADR-0005: Where generated harness adapter output goes (O-14)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). Every per-harness path below is a design §12 fact dated 2026-11-27 and stays `UNKNOWN - verify` until the harness spike (greenfield plan §7 slice 1) checks it against the vendor docs and `--help`.

## Context

This repository is built by a grugops factory whose own instruction files sit at the repo root: `AGENTS.md`, `CLAUDE.md`, `.claude/agents/`, `.claude/skills/`, `.claude/settings.json`, `.agents/agents/`, `.agents/skills/`. The product generates the same kind of files for a user's book (§12.2). Harnesses load instructions by walking directories: Claude Code reads `CLAUDE.md` from the working directory and its parents and picks up nested `CLAUDE.md` and `.claude/` content in subdirectories it works in. So product adapter output anywhere under this repo would be mixed with the factory's instructions (the factory's `CLAUDE.md` tells an agent to act as the grugops Orchestrator), and factory agents working on `examples/book/` would load the desk's roles. Separately, Claude Code has built-in slash commands named `/status` and `/init`, which collide with the design's workflow names `status` and (conceptually) `setup`.

## Decision

1. **Generator is pure.** `src/adapters/<harness>.ts` maps the kit to a file set (`path → bytes`) with no I/O. One writer in `src/core/book` applies it.
2. **Output only into a book, never into this repository.** The writer refuses (exit 2, `ADAPTER_TARGET_REFUSED`) unless the target directory contains `.capdesk/config.yaml`, and refuses if the target **or any ancestor up to the filesystem root** contains `.grugops/`. It warns (not refuses) when an ancestor contains `AGENTS.md` or `CLAUDE.md`, because those would also be loaded.
3. **The committed example book carries no adapter output.** `examples/book/` holds book data only. Golden tests of adapter output are stored as one text file per harness, `test/golden/adapters/<harness>.golden.txt` (records of `=== <path> ===` followed by the bytes), so no `SKILL.md`, `AGENTS.md` or agent file with a discoverable name exists anywhere in this repo outside the factory's own.
4. **Acceptance and conformance runs use a copy outside the repo.** A script copies `examples/book/` to a new directory under the OS temp dir (or a path the maintainer names, checked by rule 2), runs `git init`, `capdesk init`-level checks and the adapter generator there, and launches the harness with that directory as its working directory. User-level harness configuration (for example `~/.claude/`) still applies; the run records it, and whether a clean profile is needed per harness is `UNKNOWN - verify` in the spike.
5. **Layout inside a book (M0).** Command: `capdesk adapter generate --harness claude-code|antigravity [--book <dir>]` (packaging per harness is O-7, M6).
   - Kit copy: `.capdesk/kit/` (charter, roles, workflows, templates, presets), read-only by convention; role-load mode reads role files from here (§12.4 "install the kit into the book").
   - Shared: an `AGENTS.md` section between `<!-- capdesk:begin adapter -->` and `<!-- capdesk:end adapter -->`; text outside the markers is the owner's and is never touched (FR-24).
   - Claude Code: `CLAUDE.md` containing only `@AGENTS.md` when absent (an existing one gets the same line appended inside markers); `.claude/skills/capdesk-<workflow>/SKILL.md`; `.claude/agents/capdesk-<role>.md`; ask-rules merged into `.claude/settings.json` for the gate commands (§11).
   - Antigravity CLI: `.agents/skills/capdesk-<workflow>/SKILL.md`; `.agents/agents/capdesk-<role>.md`; permission rules are user-level only (§12.3), so the generator prints them instead of writing them.
   - Every generated file and its SHA-256 is recorded in `.capdesk/install.json` (kit version, core version, harness, files). `update` and uninstall touch only files whose current hash matches the record; a changed file is reported, not overwritten. `doctor` reports drift as `INSTALL_DRIFT` (ADR-0004).
6. **Names are prefixed `capdesk-`.** Workflow skills are `capdesk-setup`, `capdesk-update`, `capdesk-status`, …; subagents are `capdesk-desk-lead`, … This avoids Claude Code's built-in `/status` and `/init` and any skill a user already has.

## Alternatives

- Generate into a `dist-adapters/` folder in this repo: still discoverable by nested-directory loading. Rejected.
- Store golden adapter output as a real file tree with renamed dot-dirs (`_claude/`): `SKILL.md` and `AGENTS.md` names stay discoverable. Rejected.
- Unprefixed skill names (`/status`): shorter, but collides with a built-in on the first harness. Rejected.
- Move the factory's files out of the repo root: not ours to change; the factory owns them.

## Consequences

- During development, the product's desk can never steer the factory's agents, and the factory's Orchestrator instructions never leak into a desk run, as long as books live outside this tree.
- Users type `/capdesk-status` rather than `/status`. The Desk Lead still routes plain-language requests (FR-25), so the long name is rarely typed.
- The spike must confirm per harness: skills directory, subagent file format and location, `@AGENTS.md` import in `CLAUDE.md`, nested discovery behaviour, and whether user-level configuration interferes.

## Rollback

The generator is pure and its output is recorded in `.capdesk/install.json`, so changing a path or name means regenerating and letting `update` remove recorded files whose hashes still match. Supersede this ADR.
