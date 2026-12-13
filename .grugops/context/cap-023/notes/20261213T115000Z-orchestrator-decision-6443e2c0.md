---
id: 20261213T115000Z-orchestrator-decision-6443e2c0
kind: decision
by: orchestrator
at: 2026-12-13T11:50:00Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - CAP-030
  - 20261213T101426Z-ba-pm-decision-f5dfc9ed
  - 20261213T101426Z-ba-pm-observation-07364144
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
supersedes: 
seal: sha256:7fae1317ffed48192e88f0841e711542aebec075482313ea394d6765f1558e3c
---

# Orchestrator: route CAP-023 design item A-023-2 to the Architect (task cap-023-arch)

Request type: refinement (design step). BA/PM's DoR re-check (decision f5dfc9ed) kept CAP-023 in Backlog on one blocker, A-023-2. ADR-0017 decision 12 fixes each breach entry as `{type, sleeve, account, instrument}`, with four types, and requires an amendment for any reshape. That shape cannot name the sector or country that breaches its limit. The questions, as listed in that note:
- (a) the `type` names for the three concentration breaches, the field that holds the sector or country name, and where the new types sort;
- (b) whether the three concentration limits go into `limits` (a reshape) or into `concentration`;
- (c) the shape of the `concentration` key under WEIGHTS_UNAVAILABLE, given that the gap lists and counts must stay;
- (d) confirm only: a coverage share below 0% in an overdraft book is shown as computed.
BA/PM's suggested default is in the ticket's Scope.

## Ask
Rule on (a) to (d) in an amendment to ADR-0017 or in a new ADR, each with its tradeoff. Mark any answer that needs the owner as an owner question. Publish notes per Workflow 16 with CAP-023 in refs, then run `claim.js done cap-023-arch`. After that, BA/PM folds the answers in and re-checks.

## Coordination
No other Architect is running now; ADR-0030 and ADR-0031 are taken. If you create a new ADR, list `memory-bank/50-decisions/` right before you create it and again right before you commit.

## Stop conditions
No local test runs. No code changes outside ADR and planning files.
