---
id: 20261127T213735Z-architect-design-decision-c52ccb27
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.813Z
verified_by: 
confidence: high
refs:
  - ADR-0008
  - memory-bank/50-decisions/ADR-0008-context-pack-budgets.md
  - NFR-07
supersedes: 20261127T213701Z-architect-design-decision-57c61cae
seal: sha256:864811aa399cd146d06c6bbb87b13ff41c43ae7c8c71a80e071dacf7b4591d1b
---

Restates 20261127T213701Z-architect-design-decision-57c61cae with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

ADR-0008 context-pack budgets and fill order for M0 roles (O-2) — accepted. File: memory-bank/50-decisions/ADR-0008-context-pack-budgets.md.

Unit = UTF-8 bytes (tokens are model-specific). Budget in each kit role's front matter `pack_budget_bytes`. Initial M0 budgets (UNKNOWN - verify until measured in slice 8): Desk Lead 12 KiB, Strategist 48 KiB, Bookkeeper 32 KiB, Portfolio Analyst 32 KiB, Compliance Checker 24 KiB. Fill order: front matter + 1 KiB Omitted reserve -> required (charter, task inputs; never dropped; over budget = exit 2 PACK_REQUIRED_OVER_BUDGET, so a partial artifact is never reviewed) -> standing (digest, profile) -> situation (role order) -> memory newest first -> skipped sections listed under `## Omitted` with size and the `capdesk show` call; never cut mid-section. One builder per role in src/core/context/roles/. With --run the pack is stored in runs/<id>/packs/ and its id/size/omitted go into the manifest.
