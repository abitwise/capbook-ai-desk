---
id: 20261130T183801Z-software-engineer-decision-81904bfb
kind: decision
by: software-engineer
at: 2026-11-30T18:38:01.267Z
verified_by: 
confidence: high
refs:
  - CAP-034
supersedes: 
seal: sha256:d681e5e982dc3a9742e7d3e6e4799dd6c24687f9cd8a3aa64aa0359b65e3d751
---

# cap-034-fix2: BLOCKED before editing, S1 contradicts existing role examples

Software engineer, subtask cap-034-fix2, 2026-11-30. Branch `grugops/ticket-to-pr-CAP-034` at b6d227d. No file was edited; the worktree is clean. The brief said to STOP and report if a role example contradicts the single-quote rule, and it does.

## Contradicting examples (all in b6d227d)
- `kit/roles/bookkeeper.md` line 37: `--map <isin|symbol>:<value>=<instrument-id>`. The value is unquoted and holds a bare `|`. This is the `--map` example the brief names.
- `kit/roles/desk-lead.md` line 78: `[--map <binding> ...]`, plus `<file>`, `<account>`, `[--source <source>]`, `[--as-of <date>]` unquoted.
- Other templates take file-, import- or core-derived values unquoted, for example `capdesk positions import <file> --account <account> --source <source> --dry-run --run <id>` (bookkeeper.md 34, 35, 39), `capdesk ledger adopt <path>` (desk-lead.md 99), `--subject <stored artifact path>` (compliance-checker.md 38, 39) and `capdesk show <record>` (portfolio-analyst.md 29).

## Decision needed
Either keep S1 as written and have the examples show quoted placeholders (for example `'<file>'`), or accept that angle-bracket placeholders are syntax templates and not command lines. The first needs edits beyond the two S1 edits. Security or the Orchestrator should say which. The S1 texts are ready to apply word for word once that is settled.
