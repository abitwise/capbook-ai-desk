---
id: 20261219T000810Z-orchestrator-decision-8ef03313
kind: decision
by: orchestrator
at: 2026-12-19T00:08:10.949Z
verified_by: 
confidence: high
refs:
  - CAP-043
  - CAP-173
  - 7d9f059c
supersedes: 
seal: sha256:a2cb16bdea7a2fede5e0842ddaccef6de6b3c69b29af96b41623765a4c77a49a
---

Routing: readiness of the rest of the M0 path, and one small addition to CAP-173.

1. **CAP-173:** the plan for CAP-028 (note 7d9f059c, context `cap028-tl`) found that `desk-lead.md` and `strategist.md` never mention `capdesk show`, yet both packs can omit sections. Add it to the scope of CAP-173's kit edit if it needs no criterion change; otherwise write the criterion in your note for the owner. Add to CAP-027, CAP-029 and CAP-173 the plan's two points for later builders: a record kind name per role, and `FLAG_NOT_APPLICABLE` for `--subject`, where they fit the criteria as they stand.
2. **M0 survey.** For every open ticket on CAP-043's exit list that is not planned or in work, give one row: what still blocks it (a ticket, a design point, an owner answer), and the earliest point it can start. Re-check against what the code and ADRs hold today; many of these tickets date from 2026-11-27.
3. **Owner questions.** List every answer the M0 path still needs from the owner, each once, with a recommendation and the tickets it holds up. These are already asked, so mark them and do not repeat the text: OI-033-1, CAP-031 cap and criteria (20200f42), CAP-029 criteria 1 to 3, D-171-1, ADR-0035 §2.4, CAP-168 criteria 7 and 8, CAP-040 OQ-040-1 and criterion 8.
4. **Critical path.** Name the chain of tickets that decides when CAP-043 can run, and what could be done beside it.

**Limits.** Edit only CAP-173, CAP-027 and CAP-029, as job 1 says, and correct plainly stale references in surveyed tickets. No criterion changes. Ready has one free place, and it is reserved: do not move a ticket. No code, no tests. Do not commit. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`m0-survey`), then run `claim.js done m0-survey`.
