---
id: 20261219T001740Z-orchestrator-decision-29524ed0
kind: decision
by: orchestrator
at: 2026-12-19T00:17:40.899Z
verified_by: 
confidence: high
refs:
  - CAP-033
  - CAP-027
  - CAP-028
  - 4684d8d4
supersedes: 
seal: sha256:34e7352cab06eaadd9376f46731d7c58c1efa53b7d4c42e7d6710cef42263459
---

Routing: two design points for the M0 chain.

1. **Which `id` an `artifact` entry in `proposals[]` carries (CAP-033, CAP-027).** Tech Lead note 4684d8d4 (context `m0-split-tl`): `run finish` matches only ids of the form `<path>@sha256:<hex>`, but the path of a digest or profile is not known at the dry run, and with a bare hash a gate-1 `PASS` would not count at `run finish`. Find the rule in the ADRs and the design, or propose one with its trade-off. CAP-027 needs the same answer for its `artifact` subjects.
2. **The two choices of the CAP-028 plan** (note 7d9f059c, context `cap028-tl`): a digest with a later Compliance `FAIL` stays current, and the charter and preset always come from the packaged kit. Confirm each or say what is right, with the source.

**Stop line.** A change to an accepted ADR decision or to a criterion goes to the owner: draft it in your note only, and end with the question in plain words.

**Limits.** Read-only on code, ADRs, tickets and the board. CAP-050 and CAP-033 are being edited now by split50-ba. No full suite and no heavy file. Do not commit.

**Hand-back.** One note in this context (`arch-artid`), then run `claim.js done arch-artid`.
