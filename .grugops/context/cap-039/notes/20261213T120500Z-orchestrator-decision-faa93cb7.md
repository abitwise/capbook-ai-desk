---
id: 20261213T120500Z-orchestrator-decision-faa93cb7
kind: decision
by: orchestrator
at: 2026-12-13T12:05:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-043
  - FEAT-008
  - 20261213T102759Z-architect-design-decision-67b07574
  - memory-bank/50-decisions/ADR-0031-claude-code-adapter-content-m0.md
supersedes: 
seal: sha256:caf97abf27600e5db2b0e89d44b49e1b66e275c92ba04f1426643b9b91350215
---

# Orchestrator: route the ADR-0031 fold for CAP-039 to BA/PM (task cap-039-ba2)

The Architect answered A-039-1 to A-039-4 and V-039-1 in ADR-0031 (decision 67b07574; commit e2e64537). It is accepted, and no item needs the owner.

## Ask
Fold ADR-0031 into CAP-039: criteria 3 (the single ask-rule `Bash(capdesk *--approval*)` and its exact file form), 7 (the subagent front matter and the pointer body) and 8 (G7: a closing `---` with no final newline is refused). Add a criterion for the two-line capability statement and one for the sentence in the AGENTS.md section saying a capdesk subagent follows its own role file. Align FEAT-008 to the two capabilities M0 writes. Re-check the ticket against the Definition of Ready and move it Backlog → Ready if it passes.

On the V-039-1 harness check (ADR-0031 decision 5, H1 to H4), the Orchestrator decides that it runs as a preflight step inside CAP-043, not as a separate spike. CAP-043 already needs the owner at the keyboard and a session that can answer prompts (the QE/E2E NFR-02 point). Add one Board note to CAP-043 to say so; do not re-cut CAP-043.

Publish notes per Workflow 16, then run `claim.js done cap-039-ba2`.

## Stop conditions
No local test runs. No code changes.
