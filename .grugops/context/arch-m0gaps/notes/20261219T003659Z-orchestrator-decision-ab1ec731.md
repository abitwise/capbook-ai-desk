---
id: 20261219T003659Z-orchestrator-decision-ab1ec731
kind: decision
by: orchestrator
at: 2026-12-19T00:36:59.445Z
verified_by: 
confidence: high
refs:
  - CAP-027
  - CAP-029
  - b71eb550
supersedes: 
seal: sha256:ff6583a735c4c62a89d4db22ec2265291a0f546393fe0792b9bcc47c0a46da92
---

Routing: two gaps on the M0 path that BA/PM found (note b71eb550, context `cap027-ba`).

1. **An interrupted setup.** If setup stops after the strategy is stored and before the digest is, the next run's pack cannot hold the strategy, so the digest cannot be checked against it. Say what should happen, from the design and the ADRs, and which ticket carries it (CAP-027, CAP-037 or another). `strategy.md` is not a subject (a0765b04).
2. **CAP-029 reads saved mappings.** ADR-0011 lets an M0 release go without the mapping adopt class only while no command reads them. Say whether that part of CAP-029 waits for CAP-018 and CAP-089, can be left out of the M0 pack, or is allowed as it is. CAP-029 criteria 1 to 3 have new wording that is with the owner (note 50d4e73f): say whether it still fits.

**Stop line.** A change to an accepted ADR decision or to a criterion goes to the owner: draft it in your note only, and end with the question in plain words.

**Limits.** Read-only. **Run no tests:** the batch 54 gate runs on core 0. Do not commit.

**Hand-back.** One note in this context (`arch-m0gaps`), then run `claim.js done arch-m0gaps`.
