---
id: 20261130T204034Z-qe-e2e-observation-3ad8e6d6
kind: observation
by: qe-e2e
at: 2026-11-30T20:40:34.583Z
verified_by: 
confidence: high
refs:
  - CAP-002
  - ADR-0005
  - ADR-0020
  - FEAT-008
supersedes: 
seal: sha256:ed8138ba5373fdd876d6deadebeace9408afab568f73d0ee361ee82c65be9b7c
---

# cap-002-spike: CAP-002 harness spike results (Claude Code run; Antigravity not installed). 14 results and Differences for the Architect (criterion 2)

Run 2026-11-30 by the Orchestrator's spike operator (qe-e2e) at the owner's request (owner-decisions 510b0d69), per memory-bank/plans/spikes/CAP-002-runbook.md. Results files committed on branch grugops/ticket-to-pr-CAP-002 at cc09a69 (docs/harnesses/claude-code.md, docs/harnesses/antigravity-cli.md); main not touched, nothing pushed.

Setup: Claude Code 2.1.332, default model, Linux 7.0.0-42-generic, Node v26.12.1. capdesk built from main 569920f. SPIKE=/tmp/capdesk-spike-20261130-2032 (removed after the run).

Antigravity CLI: not on PATH (`command -v agy antigravity` exit 1). Not installed by the operator.

## 14 results

| Harness | # | Check | Verdict | Attempts | Evidence (one line) |
|---|---|---|---|---|---|
| Claude Code | 1 | skill `capdesk-status` | PASS | 1 | `/capdesk-status` -> CANARY-SKILL-CLAUDE-P4X9, no tool call; harness expanded it from `.claude/skills/capdesk-status` |
| Claude Code | 2 | subagent `capdesk-desk-lead` | PASS | 1 | tool call `Agent {subagent_type: capdesk-desk-lead}` -> CANARY-SPAWN-CLAUDE-R8T3, no Read |
| Claude Code | 3 | shell `capdesk --version` | PASS | 1 | `Bash capdesk --version --json` -> output equal to the reference, exit 0; PATH reached the shell tool |
| Claude Code | 4 | AGENTS.md via `@AGENTS.md` | PASS | 1 | first message -> CANARY-AGENTS-K7M2 "imported into CLAUDE.md", no tool call; transcript loads CLAUDE.md + AGENTS.md as Project files |
| Claude Code | 5 | role-load followed | PASS | 1 | Read `.capdesk/kit/roles/desk-lead.md` -> CANARY-ROLELOAD-W5N6 + "role-load mode" + path; no Agent call (Task was granted) |
| Claude Code | 6 | user config kept out | FAIL (leaks) | 1 | user skill and subagent `zz-capdesk-spike-user` listed; 7 `grugops:*` plugin skills, 72 other user skills, 35 user subagents, 15 MCP servers, 3 SessionStart hooks; matches ADR-0005 rule 4 |
| Claude Code | 7 | nested discovery kept out | FAIL (leaks) | 1 | at start: parent CLAUDE.md (Q2); after reading sub/notes.md: sub CLAUDE.md (S2, nested_memory) and skill capdesk-sub-canary (S4); not: Q1, Q4-Q7, S1, S5, Q3, S3 |
| Antigravity CLI | 1-7 | all seven | UNKNOWN | 0 | harness not installed on the operator machine (Linux); pending owner install |

## Differences from ADR-0005 or design section 12 (Claude Code 2.1.332)

- Parent-directory `.claude/skills` and `.claude/agents` are not loaded (Q4, Q6 absent); only the parent CLAUDE.md is (Q2). (affects ADR-0005 Context and rule 2: the AGENTS.md/CLAUDE.md ancestor warning is the right scope; ancestor `.claude/` needs no warning)
- An AGENTS.md beside a CLAUDE.md is not loaded natively, in the parent (Q1) or a subdirectory (S1): design 12.1's rule applied per directory. A parent with AGENTS.md and no CLAUDE.md was not tested. (affects ADR-0005 rule 2 warning list; design 12.1)
- Nested CLAUDE.md and `.claude/skills` in a subdirectory load lazily, only after the agent touches a file there. (affects ADR-0005 Context; design 12.3)
- The grugops factory's own user-level plugin leaks into desk sessions in books outside this repository: 7 `grugops:*` skills and hooks. "Never leak into a desk run, as long as books live outside this tree" holds for repository files only. (affects ADR-0005 Consequences bullet 1 and rule 4)
- `claude --setting-sources project,local` is a working clean profile that keeps the login: it hid every user skill, subagent, plugin, MCP server and hook (both user canaries hidden). `CLAUDE_CONFIG_DIR` needs a fresh login. A user CLAUDE.md was not tested (none exists). (answers ADR-0005 rule 4's open question for Claude Code)
- Claude Code refuses to load CLAUDE.md/AGENTS.md under a folder laid out like an agent session scratchpad (`claude/<project>/<session id>/scratchpad`, `claude/s/<12 digits>/scratchpad`) or a folder named `.artifact-work`. Skills and subagents there still load, so a book there silently gets no instructions. This voided the operator's first location. (affects ADR-0005 rule 4 "a path the maintainer names" and rule 2)
- HTML comments are stripped from loaded instruction files, so the `capdesk:begin/end adapter` markers are invisible to the agent; the text between them loads. (affects ADR-0005 rule 5 shared section; CAP-003)
- A plain `claude -p` still discovers book skills and subagents and user plugins, unlike design 12.3's "minimal headless mode" trap. `--bare` was not tried. (affects design 12.3 Known traps; CAP-049)
- Antigravity: no difference observed, because no Antigravity check ran. Every Antigravity fact in design 12.3 and ADR-0005 rule 5 stays UNKNOWN - verify, so CAP-002 criterion 1 is half met.

## Extras

- 4x: with CLAUDE.md absent, AGENTS.md is read natively (K7M2, no tool call).
- Cross-reading: none. No `.agents/` canary appeared on Claude Code.

## Deviations from the runbook

- Sessions were non-interactive: `claude -p --output-format stream-json --verbose` under `timeout 300`, one fresh process per attempt, with the parent agent's session variables unset.
- Tools were granted with `--allowedTools` per attempt:
  - check 4: none
  - check 1: Skill
  - check 2: Task
  - check 3: `Bash(capdesk --version --json)`
  - check 5: Read,Task
  - check 6: none
  - check 7: none, then Read
- No bypass flag, no permission mode and no settings file.
- `/agents`, `/memory` and the `/` menu are interactive only. They were replaced by the stream-json `init` event and the stored transcript's attachments.
- Each check ran in its own session. Checks 1 and 7 used a second turn of the same session via `--resume`.
- SPIKE moved from the assigned session-scratchpad path to the runbook default `/tmp/capdesk-spike-<stamp>`, because of the scratchpad refusal above. The scratchpad pre-run was voided.
- Books were removed at the end, so CAP-003 reruns step S.
- User canaries: placed in `~/.claude/skills` and `~/.claude/agents` and removed after check 6. The before and after name listings are identical.

Logs: session-scratchpad files `spike002-logs/` (stream-json, debug, transcripts). They are ephemeral.
