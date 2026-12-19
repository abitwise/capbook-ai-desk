---
id: 20261219T004058Z-orchestrator-decision-d3c21b9a
kind: decision
by: orchestrator
at: 2026-12-19T00:40:58.423Z
verified_by: 
confidence: high
refs:
  - CAP-029
  - CAP-027
  - CAP-037
  - 5201fff9
supersedes: 
seal: sha256:997d1bdb954800282ff270e218f39993cdcf2e85cea94feb31125b4225cff63c
---

Routing: ticket edits after Architect note 5201fff9 (context `arch-m0gaps`), only those that need no owner answer.

1. **CAP-029 and CAP-018:** scope and dependency lines for "saved mappings are not in the M0 pack; one fixed line stands there". The criteria that name mappings (CAP-029 4, 7, 9; CAP-027 13, 18) stay as they are: the owner is asked. Put the exact before and after for each, and the new CAP-018 criterion, in your note, ready to apply after a yes.
2. **CAP-037:** the kit line for a split gate 1; step 2 of `kit/roles/compliance-checker.md` (read literally, "every figure from the core" fails every setup gate 1); `--map` and `--correct` in `kit/roles/bookkeeper.md`, which M0 does not have. Scope lines only. Check that CAP-173 does not edit the same kit lines (its plan is 498cf99f).
3. **CAP-027:** an open owner item for the reference text (stored strategy or policy, marked as not under review), with the draft criterion in your note.

**Stop line.** No criterion added, loosened or removed. Open owner questions stay open.

**Limits.** Tickets only. No code, **no tests**. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`m0gaps-ba`), then run `claim.js done m0gaps-ba`.
