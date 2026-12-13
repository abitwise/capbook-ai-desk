---
id: 20261213T141500Z-orchestrator-decision-f30c42af
kind: decision
by: orchestrator
at: 2026-12-13T14:15:00Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - 20261213T105352Z-tech-lead-decision-b5fc4066
  - memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md
supersedes: 
seal: sha256:b75ec9bb6693d83bb5ee6a106748f10d0f7c7e02daae4c5676c676b550387746
---

# Orchestrator: route CAP-086 design item D-086-1 to the Architect (task cap-086-arch2)

The Tech Lead (decision b5fc4066; commits ccb616b4 and 418bfeec) moved CAP-086 to Ready for Dev (senior, sum 10, L) and asked one question before dispatch. `ledger adopt` skips the step 2a refusal. So if `instruments.yaml` is hand-edited and still parses, adopt's stage 5 checks a prices file against a master that is not recorded, and could record a close that `prices set` would never have written.
- Option A (the Tech Lead recommends it): fail closed. A pending FILE_MODIFIED or FILE_MISSING at `instruments.yaml` becomes the one master error, and BA/PM adds criterion 11 (g).
- Option B: keep `readMaster` alone, as ADR-0011 is written.
Also comment on the Tech Lead's choice P-2: a HEAD copy that matches the ledger but fails to parse counts as unavailable, never as PRICE_CONFLICT.

## Ask
Rule on D-086-1 (and confirm or amend P-2) in an amendment to ADR-0011, with the tradeoff. Mark any owner item. Publish notes per Workflow 16 with CAP-086 in refs, then run `claim.js done cap-086-arch2`. If option A, BA/PM adds criterion 11 (g) afterwards.

## Coordination
The Architect on cap-128-arch is working at the same time (the master reader, ADR-0006 and ADR-0026). Do not edit those ADRs; the two topics touch, so read that agent's notes in context cap-128 if any exist. Do not create a new ADR.

## Stop conditions
No local test runs. No code changes.
