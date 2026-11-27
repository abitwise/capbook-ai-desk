---
id: 20261127T213735Z-architect-design-decision-ae4a7fba
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.656Z
verified_by: 
confidence: high
refs:
  - ADR-0005
  - memory-bank/50-decisions/ADR-0005-adapter-output-location.md
  - NFR-02
  - NFR-08
supersedes: 20261127T213700Z-architect-design-decision-2e250b64
seal: sha256:97821c5e7e05a2b79db69b943f52a66358c27de598aecf46de34f00442cbdbac
---

Restates 20261127T213700Z-architect-design-decision-2e250b64 with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

ADR-0005 adapter output location (O-14) — accepted. File: memory-bank/50-decisions/ADR-0005-adapter-output-location.md.

Generator is pure (kit -> file set); the writer refuses unless the target has `.capdesk/config.yaml` and refuses if the target or any ancestor has `.grugops/` (so never into this repo or under it); warns when an ancestor has AGENTS.md/CLAUDE.md. `examples/book/` holds no adapter output; adapter golden files are one text file per harness (`test/golden/adapters/<harness>.golden.txt`) so no discoverable SKILL.md/AGENTS.md/agent file exists in this repo outside the factory's own. Acceptance/conformance runs copy the example book to a directory outside the repo. In a book: kit copy at `.capdesk/kit/`; AGENTS.md section between capdesk markers; Claude Code `CLAUDE.md` = `@AGENTS.md`, `.claude/skills/capdesk-<workflow>/`, `.claude/agents/capdesk-<role>.md`, settings ask-rules merged; Antigravity `.agents/skills/…`, `.agents/agents/…`, permission rules printed (user-level only). All generated files hashed in `.capdesk/install.json`; update/uninstall touch only unchanged files (FR-24). Names prefixed `capdesk-` because Claude Code has built-in /status and /init.

Why: Claude Code loads CLAUDE.md from parent directories, so a book under this repo would inherit the factory's "act as the Orchestrator" CLAUDE.md, and nested .claude/ content under examples/ would leak desk roles into factory agents. Per-harness paths are design §12 facts, UNKNOWN - verify in the harness spike (slice 1).
