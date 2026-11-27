---
id: 20261127T213701Z-architect-design-decision-57c61cae
kind: decision
by: architect-design
at: 2026-11-27T21:37:01.073Z
verified_by: 
confidence: high
refs:
  - ADR-0008
  - O-2
  - WF-00
  - memory-bank/50-decisions/ADR-0008-context-pack-budgets.md
  - NFR-07
supersedes: 
seal: sha256:31542434832b0fd1657a6cbcf009bf8ef8310a3952db6d87d5405213e55a9679
---

ADR-0008 context-pack budgets and fill order for M0 roles (O-2) — accepted. File: memory-bank/50-decisions/ADR-0008-context-pack-budgets.md.

Unit = UTF-8 bytes (tokens are model-specific). Budget in each kit role's front matter `pack_budget_bytes`. Initial M0 budgets (UNKNOWN - verify until measured in slice 8): Desk Lead 12 KiB, Strategist 48 KiB, Bookkeeper 32 KiB, Portfolio Analyst 32 KiB, Compliance Checker 24 KiB. Fill order: front matter + 1 KiB Omitted reserve -> required (charter, task inputs; never dropped; over budget = exit 2 PACK_REQUIRED_OVER_BUDGET, so a partial artifact is never reviewed) -> standing (digest, profile) -> situation (role order) -> memory newest first -> skipped sections listed under `## Omitted` with size and the `capdesk show` call; never cut mid-section. One builder per role in src/core/context/roles/. With --run the pack is stored in runs/<id>/packs/ and its id/size/omitted go into the manifest.
