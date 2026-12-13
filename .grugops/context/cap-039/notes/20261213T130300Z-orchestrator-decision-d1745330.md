---
id: 20261213T130300Z-orchestrator-decision-d1745330
kind: decision
by: orchestrator
at: 2026-12-13T13:03:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - 20261213T125410Z-software-engineer-observation-d493d11e
  - 20261213T125401Z-software-engineer-decision-9e74caa3
  - 20261213T125401Z-software-engineer-observation-e83cbec4
  - branch:grugops/ticket-to-pr-CAP-039
supersedes: 
seal: sha256:9bef15a4f9cf86611fea735b3211e643f2f378b2f8c6b9355b145aedeeac14be
---

# Orchestrator: CAP-039 dev returned (In Review); route QE (task cap039-qe)

cap039-dev is done (done/ verified). Branch `grugops/ticket-to-pr-CAP-039` at 9beae704, worktree `/tmp/capdesk-cap039`; engineer notes d493d11e (artifact record), 9e74caa3 (three departures from the plan), e83cbec4 (runs). Board moved Ready for Dev → In Review in 7a02b47f.

## Ask (QE/E2E, cap039-qe)
Break CAP-039 against criteria 1 to 11 and ADR-0031/ADR-0005. Judge the engineer's three departures (Lexer-only strict YAML forms; criterion 2 exemptions for root `.claude/`/`.agents/` non-capdesk paths and `kit/workflows/`; criterion 7 skipping the `---` line) as accept or finding. Check the open item that `stringifyBook` writes double-quoted front-matter keys in subagent and skill files, which CAP-002 never verified for Claude Code (`UNKNOWN - verify`): say whether that is a gap for this ticket or a CAP-043 preflight item. Add QE tests on a `grugops/qe-CAP-039` branch if needed, never editing merged tests.
- Runs: single-file vitest only, each `taskset -c 0 timeout 300`; at most 2 typecheck and 2 eslint runs. **No full-suite run**: CAP-140's engineer holds the suite lock (`/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`); the full gate runs twice in the integration batch. No background process at hand-back.
- Do not merge. On `grugops/planning` commit only the ticket file and board with explicit pathspecs, re-reading board.md first and committing right after the edit. On PASS move CAP-039 In Review → In Security/NFR (the ticket names a security trigger: the ask-rule, criterion 3). Publish notes per Workflow 16, then run `claim.js done cap039-qe`.

## Next (Orchestrator)
On PASS: Security/NFR (cap039-sec) on the ask-rule and generated settings.
