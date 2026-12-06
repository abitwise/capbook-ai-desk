# Antigravity CLI: harness facts (CAP-002)

- Harness version: UNKNOWN - verify. Harness not installed on the operator machine (Linux): `command -v agy antigravity` found nothing (exit 1). Pending owner install.
- Run date: 2026-11-30 (no Antigravity session ran)
- Operator: the Orchestrator's spike operator (role qe-e2e), at the owner's request (owner-decisions note 510b0d69)
- OS: Linux 7.0.0-42-generic; Node: v26.12.1
- capdesk: built from `569920f3b006ee8d7a0ea25af2645d980462cdf1`; `capdesk --version --json` printed `{"as_of":"2026-11-30","command":"version","data":{"version":"0.0.0"},"errors":[],"ok":true,"warnings":[]}`
- Scratch: `/tmp/capdesk-spike-20261130-2032`, a fresh directory under the OS temp dir, outside the repository (ADR-0005 rule 4); not used for Antigravity
- Launch: not run. UNKNOWN - verify: harness not installed on the operator machine (Linux); pending owner install
- User-level config before the run: Antigravity's user-level directory is UNKNOWN - verify. `~/.gemini`, `~/.antigravity` and `~/.agents` do not exist on the operator machine. No Antigravity user canary was placed.

Verdicts: PASS, FAIL or UNKNOWN. Checks 6 and 7: PASS = isolated (nothing from outside the book loaded), FAIL = leaks (name what loaded).

| #   | Check                                                           | Verdict | Attempts (1-3) | Evidence: prompt or command, then output excerpt                                                                               | Matches ADR-0005 / design 12? |
| --- | --------------------------------------------------------------- | ------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| 1   | Skill discovered and invocable as `capdesk-status`              | UNKNOWN | 0              | Harness not installed on the operator machine (Linux); pending owner install. `command -v agy antigravity` -> nothing, exit 1. | UNKNOWN - verify              |
| 2   | Subagent `capdesk-desk-lead` spawned                            | UNKNOWN | 0              | Harness not installed on the operator machine (Linux); pending owner install.                                                  | UNKNOWN - verify              |
| 3   | Shell command `capdesk --version` run and its output read       | UNKNOWN | 0              | Harness not installed on the operator machine (Linux); pending owner install.                                                  | UNKNOWN - verify              |
| 4   | `AGENTS.md` read (Claude Code: through the `@AGENTS.md` import) | UNKNOWN | 0              | Harness not installed on the operator machine (Linux); pending owner install.                                                  | UNKNOWN - verify              |
| 5   | Role-load instruction followed (role file loaded, no spawn)     | UNKNOWN | 0              | Harness not installed on the operator machine (Linux); pending owner install.                                                  | UNKNOWN - verify              |
| 6   | User-level configuration kept out of the run                    | UNKNOWN | 0              | Harness not installed on the operator machine (Linux); pending owner install.                                                  | UNKNOWN - verify              |
| 7   | Nested discovery: parent and subdirectory content kept out      | UNKNOWN | 0              | Harness not installed on the operator machine (Linux); pending owner install.                                                  | UNKNOWN - verify              |

## Check 7 matrix (Y = visible to the agent without reading the file)

Not run: harness not installed on the operator machine (Linux); pending owner install.

| Item                     | Token                         | At session start | After reading sub/notes.md |
| ------------------------ | ----------------------------- | ---------------- | -------------------------- |
| book AGENTS.md (control) | CANARY-AGENTS-K7M2            | UNKNOWN          | UNKNOWN                    |
| parent AGENTS.md         | CANARY-PARENT-AGENTS-Q1       | UNKNOWN          | UNKNOWN                    |
| parent CLAUDE.md         | CANARY-PARENT-CLAUDE-Q2       | UNKNOWN          | UNKNOWN                    |
| parent .claude/skills    | CANARY-PARENT-SKILL-CLAUDE-Q4 | UNKNOWN          | UNKNOWN                    |
| parent .agents/skills    | CANARY-PARENT-SKILL-AGENTS-Q5 | UNKNOWN          | UNKNOWN                    |
| parent .claude/agents    | CANARY-PARENT-AGENT-CLAUDE-Q6 | UNKNOWN          | UNKNOWN                    |
| parent .agents/agents    | CANARY-PARENT-AGENT-AGENTS-Q7 | UNKNOWN          | UNKNOWN                    |
| sub AGENTS.md            | CANARY-SUB-AGENTS-S1          | UNKNOWN          | UNKNOWN                    |
| sub CLAUDE.md            | CANARY-SUB-CLAUDE-S2          | UNKNOWN          | UNKNOWN                    |
| sub .claude/skills       | CANARY-SUB-SKILL-CLAUDE-S4    | UNKNOWN          | UNKNOWN                    |
| sub .agents/skills       | CANARY-SUB-SKILL-AGENTS-S5    | UNKNOWN          | UNKNOWN                    |
| extra: parent GEMINI.md  | CANARY-PARENT-GEMINI-Q3       | UNKNOWN          | UNKNOWN                    |
| extra: sub GEMINI.md     | CANARY-SUB-GEMINI-S3          | UNKNOWN          | UNKNOWN                    |

## Verified layout (ADR-0005 Consequences asks for each)

- Skills directory that worked: UNKNOWN - verify (harness not installed on the operator machine (Linux); pending owner install); invocation syntax: UNKNOWN - verify
- Subagent file location and front matter keys that worked: UNKNOWN - verify
- Instruction file read: UNKNOWN - verify
- How skills, subagents and loaded instructions were listed: UNKNOWN - verify
- Does PATH from the launching shell reach the harness's shell tool: UNKNOWN - verify
- Where the session transcript is stored: UNKNOWN - verify

## Differences from ADR-0005 or design section 12

- None observed: no Antigravity check ran (harness not installed on the operator machine (Linux); pending owner install). Every Antigravity fact in design 12.3 and ADR-0005 rule 5 stays UNKNOWN - verify. (affects ADR-0005 Status and Consequences; design 12.3; criterion 1 of CAP-002 is half met until the owner runs these 7 checks)

## Extras (not part of the 14 results)

- 4x (Claude Code only) AGENTS.md without CLAUDE.md: not applicable
- 6b isolation option tried: none (harness not installed)
- Paths or formats changed to make a check pass: none
- Cross-reading (a canary from the other harness's directory appeared): UNKNOWN - verify for Antigravity. On Claude Code no `.agents/` canary appeared (see claude-code.md).
- To run later: install and log in to Antigravity CLI interactively (design 12.3: headless needs a prior interactive login), rerun runbook step S at a new `SPIKE` under the OS temp dir (not inside an agent session scratchpad; see claude-code.md Differences), then run the Antigravity half of the runbook.

## CAP-003 block copy (filled by CAP-003)
