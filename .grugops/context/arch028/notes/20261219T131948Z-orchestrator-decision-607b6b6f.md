---
id: 20261219T131948Z-orchestrator-decision-607b6b6f
kind: decision
by: orchestrator
at: 2026-12-19T13:19:48.315Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 1fe0c0a3
supersedes: 
seal: sha256:bc6fba68dfa136826b53331f61fa5e4a3033acd96561431ba40886d060f8b889
---

Routing: Architect looks at the Desk Lead pack's budget and order.

**Finding** (note 1fe0c0a3, context `cap028-review`; plan 7d9f059c, choice 3). With a digest and a profile of 2500 bytes each, the low end of the size ADR-0028 plans, and 10 open unknowns, the whole inbox section goes to `## Omitted`, counts included. With 11 unknowns the counts stay. No criterion of CAP-028 fails.

**Question.** Should the Desk Lead always see the inbox counts? Options: a larger budget (ADR-0008), the inbox before the digest, the counts in a line that is never omitted, or leave it. Say what each costs, which roles and tickets it touches (CAP-173 and CAP-027 reuse the sections), and whether it must be settled before M0.

**Task.** One recommendation with the reason and the rejected options. ADR text only as a draft in your note: an accepted ADR changes only after the owner's yes.

**Limits.** No ADR, ticket, code or test edit; leave the uncommitted ADR-0035 edit alone. The scratchpad is shared: make your own folder in it (`arch028/`), write only there and delete only that. Do not commit.

**Hand-back.** One note in this context (`arch028`), written from the main checkout, with one plain question for the owner if a draft needs it. Then run `claim.js done arch028` there.
