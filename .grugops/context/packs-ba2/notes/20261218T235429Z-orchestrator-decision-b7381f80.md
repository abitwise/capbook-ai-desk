---
id: 20261218T235429Z-orchestrator-decision-b7381f80
kind: decision
by: orchestrator
at: 2026-12-18T23:54:29.984Z
verified_by: 
confidence: high
refs:
  - CAP-027
  - CAP-168
  - 50d4e73f
  - d264533f
supersedes: 
seal: sha256:cff5e6532c20399172b484d7d02f3ddbe2c26e6ae02f7c7e039d1d44885949da
---

Routing: four ticket jobs that follow from your note 50d4e73f (context `packs-ba`). The Orchestrator agrees with jobs 1 to 3 as you proposed them.

1. **Cut the XS ticket for S166-3** (owner approval: d264533f, context `owner-decisions`). The Architect edits ADR-0032 decision 6; an engineer changes the character class in `pack.ts` and the sentence in `docs/commands.md`; the four cases in `cap166-section-qe.test.ts` become E-lines for QE/E2E. It merges before the first pack builder. Use the approved rule as d264533f words it, and nothing wider. Check the Definition of Ready.
2. **Split CAP-027:** the Portfolio Analyst builder into its own ticket, the Compliance Checker builder stays in CAP-027. Divide the existing criteria between them word for word. A criterion that covers both is copied to both, narrowed to its role. Keep CAP-043's exit list and the dependency lines right. Check the Definition of Ready of the new ticket.
3. **`strategist.md` never mentions `context_pack`.** Put this in the ticket where it fits without a criterion change, or name in your note the criterion it would need.
4. **CAP-168:** add QE gap 3 of note 95c772ac (context `cap041-qe`): a kill while `.capdesk/lock` is being created leaves an empty lock, and every later write is refused until someone deletes it. Gaps 1 and 2, two sentences in `docs/commands.md`, go there too unless the note in context `cap041-review2` asks for them before landing.

**Stop line.** No new, changed or removed criterion beyond the split above. If job 4 needs a criterion, write the exact text in your note for the owner.

**Limits.** Edit only these tickets, CAP-043's list and the board. No code, no tests. Do not touch CAP-029, CAP-031, CAP-033 or CAP-171: their questions are open. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`packs-ba2`), then run `claim.js done packs-ba2`.
