---
id: 20261213T230630Z-software-engineer-decision-a1149ec8
kind: decision
by: software-engineer
at: 2026-12-13T23:06:30.449Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - NFR-13
  - ADR-0016
  - ADR-0006
  - cap136-dev
  - 8e8cb5b9
  - e6a29227
  - branch:grugops/ticket-to-pr-CAP-136
supersedes: 
seal: sha256:c447f2dcd4dcd9fa719463ee0a282ad8ff88ef0a0b258788df1d5c6fdae51b8d
---

Engineer decision: CAP-136 implementation (task cap136-dev, junior per Tech Lead plan 8e8cb5b9).

- Level: junior, as the plan names. The plan fixes the files, the name sources and the cases, so no design call was open. The work holds to senior quality.
- The names come three ways. (1) A real initBook run into a fresh temp book, with .git left out. (2) The src exports LOCK_FILE, BREAK_FILE, LEDGER_FILE, pricesFile, and manifestFile over WORKFLOWS with the run directory. (3) The keys of generateClaudeCode over the tracked kit/ files. Each name also adds its ancestor directories. A listed copy holds the names src builds inline (strategy.md, policy.yaml, the policy and positions version names, imports/<16 hex>.csv), and each line cites its src line.
- The writer temp name .<basename>.<pid>.capdesk-tmp is built beside every name in the set. That is a superset of the files the writer makes, and it needs no file list. Pid sample 4242.
- Floor: the set must contain the core's own tree (.capdesk/config.yaml, .capdesk/ledger.jsonl, .capdesk/lock, runs, imports/mappings, policy.yaml, .claude/agents/capdesk-desk-lead.md, .capdesk/kit/roles/desk-lead.md), so an empty set cannot pass.
- No src change, no existing test edited (E-lines 0). Skill folder names .claude/skills/capdesk-<workflow>/ are not in the set: no kit/workflows/ at the base, so R-136-2 stays open for CAP-036 to CAP-038.
- NFR-13 Verified by and Evidence lines were edited on grugops/planning, not on the ticket branch: memory-bank/ is planning state (AGENTS.md). Only those two lines changed. The status word stays partial.
- Board: the row stays in Ready for Dev. In Development is at WIP 3/3 (CAP-112, CAP-083, CAP-133), so the move waits for the Orchestrator.
- Commit: 5b168f35 on grugops/ticket-to-pr-CAP-136 (the test file only).
