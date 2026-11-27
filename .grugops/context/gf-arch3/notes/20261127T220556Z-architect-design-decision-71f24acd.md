---
id: 20261127T220556Z-architect-design-decision-71f24acd
kind: decision
by: architect-design
at: 2026-11-27T22:05:56.945Z
verified_by: 
confidence: high
refs:
  - ADR-0019
  - memory-bank/50-decisions/ADR-0019-m0-agent-evaluation-cases.md
  - ADR-0003
  - ADR-0005
  - ADR-0017
  - EPIC-001
  - FEAT-006
  - FEAT-035
  - CAP-002
  - CAP-003
supersedes: 
seal: sha256:be6814bcf1b336d648f0d157ea0d4437dfce68dc99d8099e87949816050677bf
---

ADR-0019 M0 agent-evaluation cases: accepted. Records the structural side of owner decision 16, which answers System Analyst SA-Q23, for M0 only. File: memory-bank/50-decisions/ADR-0019-m0-agent-evaluation-cases.md. The full format stays with M6 (FEAT-035). This narrows the gf-arch deferral that pushed the whole scenario format to M6.

- Location: evals/agent/cases/<slug>.yaml, evals/agent/results/, and scripts/evals/. All are dev tooling, left out of the npm package and never imported by src/.
- Case schema 1: id, title, workflow, as_of, fixture (capdesk argument arrays run by execFile, which build the book state without an agent), owner_messages (verbatim), checks, and max_attempts 3 (design 15). Unknown keys are refused.
- Two M0 check kinds, judged on the book afterwards. artifact_verifies: one chain-head artifact of the kind exists, and `capdesk verify` exits 0. figures_from_core: every figure in prose, outside front matter and blocks, must appear in a computed block body of the same artifact, compared by normalised value and unit. Identifier digits and dates already shown are not figures. The exact tokeniser is set in the ticket.
- Runner: `node scripts/evals/agent-eval.mjs prepare|check <case> --harness <h>`. prepare builds the book in a temp dir outside the repo (ADR-0005) and generates the adapter. The maintainer drives the session; unattended driving is UNKNOWN - verify until CAP-002. check prints a JSON result, which the maintainer commits per run.
- CI runs no agent. It runs only the unit tests of the check logic on canned artifacts.
- The figure check is not in verify in M0, because a heuristic false positive would refuse a correct submit. A later ADR may promote it to a verify warning.
- Proposed cases, for BA/PM to ticket: status-figures-example, status-figures-gaps (a never-priced holding plus a stale price, ADR-0017), and status-figures-after-update (the changes block). They depend on CAP-003 and the example inputs (owner decision 9).
