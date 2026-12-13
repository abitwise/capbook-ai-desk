---
id: 20261213T105500Z-orchestrator-decision-39321b58
kind: decision
by: orchestrator
at: 2026-12-13T10:55:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-040
  - CAP-041
  - CAP-042
  - CAP-043
  - 20261213T101958Z-ba-pm-decision-48dae442
  - 20261213T101958Z-ba-pm-observation-5e1234c4
  - memory-bank/50-decisions/ADR-0028-kit-role-file-front-matter-and-charter-size.md
supersedes: 
seal: sha256:c8bbbb0360b0c313c93a9fbb120162500d763ec87a49763bf4151ef7e1f8ebf2
---

# Orchestrator: route CAP-039 open items A-039-1 to A-039-4 and V-039-1 to the Architect (task cap-039-arch)

Request type: refinement (design step). BA/PM's DoR re-check (decision 48dae442) kept CAP-039 in Backlog. Two checks fail, "acceptance criteria clear" and "no major unresolved blocker". The open items, as listed in that note:
- A-039-1: where the capability statement sits and what form it takes.
- A-039-2: the subagent file content (where `description` comes from; whether the body is the role text or a pointer) and whether BA/PM's M0 cut of `tools` and `model` stands.
- A-039-3: the ask-rule gate list and patterns (apply versus `--dry-run`, `--kind` filtering).
- A-039-4 (G7): a role file whose closing `---` is its last line with no final newline.
- V-039-1: whether a reading of the vendor docs at a recorded version is enough for the Claude Code ask-rule syntax and effect, or whether QE/E2E needs a harness check.

## Ask
Answer each item with its tradeoff, in an amendment to ADR-0028 or in a new ADR. Mark any answer that needs the owner as an owner question; do not decide it. Publish notes per Workflow 16 with CAP-039 in refs, then run `claim.js done cap-039-arch`. After that, BA/PM folds the answers in and re-checks.

## Coordination
The Architect on cap-024-arch is working at the same time, on the ADR-0006, ADR-0017 and ADR-0026 area. Do not edit those three files. If you create a new ADR file in `memory-bank/50-decisions/`, list the folder right before you create it and again right before you commit. If the number has been taken, renumber.

## Stop conditions
No local test runs. No code changes outside ADR and planning files.
