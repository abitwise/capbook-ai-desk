---
id: 20261219T002400Z-orchestrator-decision-97dd6e96
kind: decision
by: orchestrator
at: 2026-12-19T00:24:00.202Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - CAP-033
  - 3f34ebd0
  - 0277a432
supersedes: 
seal: sha256:d71639d6e93a3a5e928cc0285894e32df7d390e700fae586ef90b5ef0fc16bcd
---

Routing: three ticket edits that follow from answered design points.

1. **CAP-168.** Move QE gap 3 (the empty lock after a kill) out: it needs its own ticket, because 11 existing test cases in 7 files change and criterion 6 forbids that (Architect note 3f34ebd0, context `arch-prev168`, section 2). Cut that ticket in Backlog with the build spec's note id and the open owner question OQ-168-2. The reworded criterion stays a draft in it, marked as not approved. Say in your note what CAP-168 then still waits for.
2. **CAP-033 and CAP-027.** Close OI-033-3 with the `id` rule of Architect note 0277a432 (context `arch-artid`), section 1. Put the edge it names (two import sources with identical mapping bytes) as an open point in CAP-018 and CAP-027.
3. **`memory-bank/plans/roadmap.md` line 60** still shows the old serial M0 path. Correct it to the split (notes 4684d8d4 and cd8534e8).

**Stop line.** No criterion added, loosened or removed. Open owner questions stay open.

**Limits.** These tickets, the board's Backlog and the roadmap line only. Do not touch CAP-173 or CAP-050: they are being planned. No code, **no tests**. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`ba-lock`), then run `claim.js done ba-lock`.
