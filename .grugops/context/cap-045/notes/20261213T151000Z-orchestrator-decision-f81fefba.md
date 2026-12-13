---
id: 20261213T151000Z-orchestrator-decision-f81fefba
kind: decision
by: orchestrator
at: 2026-12-13T15:10:00Z
verified_by: 
confidence: high
refs:
  - CAP-045
  - CAP-086
  - 20261213T104140Z-architect-design-decision-e56dfb40
  - memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md
supersedes: 
seal: sha256:5818665c3d81e9b0deeafec80c3586d389d6b2c98cf7c9cfec196e11b2bcbff4
---

# Orchestrator: record ADR-0011's cap-086-arch carry-over items in CAP-045 (task cap-045-ba)

The Architect's amendment for CAP-086 item H (decision e56dfb40, context cap-086; commit eb8ddac3) removed the `prices set --correct` clause from the M0 adopt PRICE_CONFLICT hint. It states that CAP-045, which ships `--correct`, must also:
1. put the clause back in the ADR-0011 table row, the gf-arch53 "Text" bullet, the code, `docs/commands.md` and the adopt tests;
2. rewrite the `prices set` PRICE_CONFLICT hint (`docs/commands.md` line 259), which stops being true once `--correct` exists;
3. edit the two tests that check the `prices set` hint has no `--correct`, at `test/cli/prices-set.test.ts:278` and `test/core/prices/set.test.ts:205`, as declared integrity edits.

## Ask
Add these three items to CAP-045's Scope and Test notes, with the two integrity edits marked for the owner's sign-off. Do not re-check readiness: CAP-045 depends on CAP-031, which is not built, so it stays in Backlog. Publish notes per Workflow 16, then run `claim.js done cap-045-ba`.

## Stop conditions
No local test runs. No code changes.
